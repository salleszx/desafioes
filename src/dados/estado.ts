import { ref } from 'vue'
import { hoje } from '../dominio/datas'
import { TOLERANCIA_SAIDA_MS } from '../dominio/pontuacao'
import type { Usuario } from '../dominio/tipos'
import { semearDemonstracao, USUARIOS_AUTORIZADOS } from './demonstracao'
import { RepositorioLocal } from './repositorio'
import { Servicos } from './servicos'

const repo = new RepositorioLocal()
export const servicos = new Servicos(repo)

export const usuarioAtual = ref<Usuario | null>(null)
const CHAVE_USUARIO = 'desafio-es:usuario'
const CHAVE_SESSAO = 'desafio-es:exercicio-em-andamento'

function ler(chave: string): string | null {
  try { return localStorage.getItem(chave) } catch { return null }
}
function escrever(chave: string, valor: string | null) {
  try {
    if (valor === null) localStorage.removeItem(chave)
    else localStorage.setItem(chave, valor)
  } catch { /* sem armazenamento */ }
}

/** Prepara os dados (exemplo na primeira visita), restaura o login e fecha exercícios abandonados. */
export async function iniciar() {
  if (repo.vazio) await semearDemonstracao(servicos)
  const existentes = await repo.listarUsuarios()
  for (const u of USUARIOS_AUTORIZADOS) {
    if (!existentes.some((x) => x.email.toLowerCase() === u.email.toLowerCase())) await repo.salvarUsuario(u)
  }
  const id = ler(CHAVE_USUARIO)
  if (id) usuarioAtual.value = (await repo.listarUsuarios()).find((u) => u.id === id) ?? null
  await encerrarExercicioAbandonado()
}

export async function entrar(usuario: Usuario) {
  if (usuario.pendente) {
    usuario = { ...usuario, pendente: false }
    await repo.salvarUsuario(usuario)
  }
  usuarioAtual.value = usuario
  escrever(CHAVE_USUARIO, usuario.id)
}

export function sair() {
  usuarioAtual.value = null
  escrever(CHAVE_USUARIO, null)
}

export async function recomecarDemonstracao() {
  repo.apagarTudo()
  escrever(CHAVE_SESSAO, null)
  await semearDemonstracao(servicos)
  if (usuarioAtual.value) usuarioAtual.value = (await repo.listarUsuarios()).find((u) => u.id === usuarioAtual.value!.id) ?? null
}

/** Exercício em andamento, guardado para sobreviver a uma saída rápida do site. */
export interface ExercicioEmAndamento {
  usuarioId: string
  data: string
  exercicioId: string
  corretas: number
  rejeitadas: number
  segundos: number
  /** Última vez que a tela do exercício estava aberta e visível. */
  ultimoSinal: number
}

export function lerEmAndamento(): ExercicioEmAndamento | null {
  try {
    const texto = ler(CHAVE_SESSAO)
    return texto ? JSON.parse(texto) : null
  } catch { return null }
}

export function gravarEmAndamento(s: ExercicioEmAndamento | null) {
  escrever(CHAVE_SESSAO, s ? JSON.stringify(s) : null)
}

/**
 * Quem saiu do site no meio de um exercício tem 2 minutos para voltar.
 * Passado esse tempo, conta como desistência (com o que já tinha feito, menos 1 ponto).
 */
export async function encerrarExercicioAbandonado(agora = Date.now()) {
  const s = lerEmAndamento()
  if (!s || agora - s.ultimoSinal <= TOLERANCIA_SAIDA_MS) return
  const usuario = (await repo.listarUsuarios()).find((u) => u.id === s.usuarioId)
  if (usuario) {
    const exercicio = await servicos.exercicio(s.exercicioId)
    const feitas = exercicio.medida === 'segundos' ? s.segundos : s.corretas
    await servicos.registrarResultado(usuario, s.data, s.exercicioId, feitas, s.rejeitadas, true)
  }
  gravarEmAndamento(null)
}

export { hoje }
