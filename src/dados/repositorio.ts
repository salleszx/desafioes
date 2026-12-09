/**
 * Acesso aos dados do Desafio ES.
 *
 * Por enquanto tudo fica no navegador (localStorage), em modo demonstração.
 * A interface já é assíncrona para trocar por Firebase (Auth + Firestore) sem mexer nas telas.
 */
import type { Desafio, Dificuldade, Resultado, Usuario } from '../dominio/tipos'

export interface Configuracao {
  /** Níveis de dificuldade alterados pelo Eder no painel. */
  dificuldades: Record<string, Dificuldade>
  /** Aviso de prêmios do ranking (em aberto até o Eder decidir). */
  premios: string
  /** Recado do Eder para a semana; só aparece na semana em que foi escrito. */
  recado?: { texto: string; semana: string }
}

export interface Repositorio {
  listarUsuarios(): Promise<Usuario[]>
  salvarUsuario(u: Usuario): Promise<void>
  removerUsuario(id: string): Promise<void>
  listarResultados(): Promise<Resultado[]>
  salvarResultado(r: Resultado): Promise<void>
  listarDesafios(): Promise<Desafio[]>
  obterDesafio(data: string): Promise<Desafio | null>
  salvarDesafio(d: Desafio): Promise<void>
  obterConfiguracao(): Promise<Configuracao>
  salvarConfiguracao(c: Configuracao): Promise<void>
}

interface Banco {
  versao: 1
  usuarios: Usuario[]
  resultados: Resultado[]
  desafios: Desafio[]
  configuracao: Configuracao
}

const CHAVE = 'desafio-es:banco:v1'

export function bancoVazio(): Banco {
  return { versao: 1, usuarios: [], resultados: [], desafios: [], configuracao: { dificuldades: {}, premios: '' } }
}

export class RepositorioLocal implements Repositorio {
  private banco: Banco
  private armazenamento: Pick<Storage, 'getItem' | 'setItem'> | null

  constructor(armazenamento: Pick<Storage, 'getItem' | 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage) {
    this.armazenamento = armazenamento
    this.banco = this.carregar()
  }

  get vazio() {
    return this.banco.usuarios.length === 0
  }

  private carregar(): Banco {
    try {
      const texto = this.armazenamento?.getItem(CHAVE)
      if (texto) {
        const salvo = JSON.parse(texto)
        return { ...bancoVazio(), ...salvo, configuracao: { ...bancoVazio().configuracao, ...salvo.configuracao } }
      }
    } catch {
      // armazenamento indisponível ou corrompido: começa vazio
    }
    return bancoVazio()
  }

  private gravar() {
    try {
      this.armazenamento?.setItem(CHAVE, JSON.stringify(this.banco))
    } catch {
      // sem espaço ou modo privado: os dados ficam só nesta aba
    }
  }

  private upsert<T>(lista: T[], item: T, mesmo: (a: T) => boolean) {
    const i = lista.findIndex(mesmo)
    if (i >= 0) lista[i] = item
    else lista.push(item)
    this.gravar()
  }

  async listarUsuarios() { return structuredClone(this.banco.usuarios) }
  async salvarUsuario(u: Usuario) { this.upsert(this.banco.usuarios, structuredClone(u), (x) => x.id === u.id) }
  async removerUsuario(id: string) {
    this.banco.usuarios = this.banco.usuarios.filter((u) => u.id !== id)
    this.gravar()
  }

  async listarResultados() { return structuredClone(this.banco.resultados) }
  async salvarResultado(r: Resultado) { this.upsert(this.banco.resultados, structuredClone(r), (x) => x.id === r.id) }

  async listarDesafios() { return structuredClone(this.banco.desafios) }
  async obterDesafio(data: string) {
    const d = this.banco.desafios.find((x) => x.data === data)
    return d ? structuredClone(d) : null
  }
  async salvarDesafio(d: Desafio) { this.upsert(this.banco.desafios, structuredClone(d), (x) => x.data === d.data) }

  async obterConfiguracao() { return structuredClone(this.banco.configuracao) }
  async salvarConfiguracao(c: Configuracao) {
    this.banco.configuracao = structuredClone(c)
    this.gravar()
  }

  apagarTudo() {
    this.banco = bancoVazio()
    this.gravar()
  }
}
