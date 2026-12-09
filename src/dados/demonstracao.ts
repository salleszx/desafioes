/**
 * Dados de exemplo para o modo demonstração: o Eder, seis alunos fictícios
 * e uma semana de resultados inventados, para o ranking e o painel não abrirem vazios.
 */
import { hoje, somarDias } from '../dominio/datas'
import { alvoParaNivel } from '../dominio/pontuacao'
import type { Usuario } from '../dominio/tipos'
import type { Servicos } from './servicos'

export const USUARIOS_DEMONSTRACAO: Usuario[] = [
  { id: 'eder', nome: 'Eder Salles', email: 'eder@desafioes.com.br', papel: 'admin', nivel: 'avancado' },
  { id: 'ana', nome: 'Ana Souza', apelido: 'Aninha', email: 'ana@exemplo.com', papel: 'aluno', nivel: 'intermediario' },
  { id: 'bruno', nome: 'Bruno Lima', email: 'bruno@exemplo.com', papel: 'aluno', nivel: 'avancado' },
  { id: 'carla', nome: 'Carla Mendes', email: 'carla@exemplo.com', papel: 'aluno', nivel: 'iniciante' },
  { id: 'diego', nome: 'Diego Rocha', apelido: 'Rochinha', email: 'diego@exemplo.com', papel: 'aluno', nivel: 'intermediario' },
  { id: 'fernanda', nome: 'Fernanda Alves', email: 'fernanda@exemplo.com', papel: 'aluno', nivel: 'iniciante' },
  { id: 'gustavo', nome: 'Gustavo Pires', email: 'gustavo@exemplo.com', papel: 'aluno', nivel: 'intermediario' },
]

/**
 * Pessoas que sempre podem entrar, mesmo em navegadores que já tinham os dados de exemplo.
 * Felipe é o responsável pelo site e entra como administrador, igual ao Eder.
 */
export const USUARIOS_AUTORIZADOS: Usuario[] = [
  { id: 'felipe', nome: 'Felipe Costa Sales', email: 'felipecostasales7@gmail.com', papel: 'admin', nivel: 'intermediario' },
]

/** Quanto cada aluno de exemplo costuma completar (1 = sempre tudo). */
const DEDICACAO: Record<string, number> = { ana: 0.95, bruno: 0.85, carla: 0.7, diego: 0.6, fernanda: 0.8, gustavo: 0.45 }

function aleatorio(semente: number) {
  let s = semente
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

export async function semearDemonstracao(servicos: Servicos) {
  for (const u of [...USUARIOS_DEMONSTRACAO, ...USUARIOS_AUTORIZADOS]) await servicos.repo.salvarUsuario(u)
  const sorte = aleatorio(42)
  const dataHoje = hoje()
  for (let d = 6; d >= 1; d--) {
    const data = somarDias(dataHoje, -d)
    const desafio = await servicos.desafioDoDia(data)
    for (const aluno of USUARIOS_DEMONSTRACAO.filter((u) => u.papel === 'aluno')) {
      if (sorte() > DEDICACAO[aluno.id] + 0.1) continue // não treinou nesse dia
      if (aluno.id === 'diego' && d <= 3) continue // exemplo de aluno parado, para o aviso aparecer
      for (const item of desafio.itens) {
        const exercicio = await servicos.exercicio(item.exercicioId)
        const alvo = alvoParaNivel(exercicio, aluno.nivel)
        const completo = sorte() < DEDICACAO[aluno.id]
        const feitas = completo ? alvo : Math.floor(alvo * (0.3 + sorte() * 0.5))
        await servicos.registrarResultado(aluno, data, item.exercicioId, feitas, Math.floor(sorte() * 3), !completo)
      }
    }
  }
  await servicos.desafioDoDia(dataHoje)
}
