/** Acompanhamento dos alunos: chama da sequência e avisos de quem parou de treinar. */
import { paraDate, somarDias } from './datas'
import { desafioCompleto } from './ranking'
import type { Desafio, Resultado } from './tipos'

/** Dias inteiros sem treinar que disparam o aviso, para o Eder e para o aluno. */
export const DIAS_PARA_AVISO = 2

function diferencaEmDias(de: string, ate: string): number {
  return Math.round((paraDate(ate).getTime() - paraDate(de).getTime()) / 86_400_000)
}

/** Último dia em que o aluno fez pelo menos um exercício (até `hoje`), ou null se nunca treinou. */
export function ultimoTreino(resultados: Resultado[], usuarioId: string, hoje: string): string | null {
  let ultima: string | null = null
  for (const r of resultados) {
    if (r.usuarioId === usuarioId && r.data <= hoje && (ultima === null || r.data > ultima)) ultima = r.data
  }
  return ultima
}

/**
 * Dias inteiros sem treinar, sem contar hoje (que ainda pode ser treinado).
 * Treinou ontem → 0. Treinou anteontem → 1. Último treino há 3 dias → 2.
 */
export function diasSemTreinar(resultados: Resultado[], usuarioId: string, hoje: string): number | null {
  const ultima = ultimoTreino(resultados, usuarioId, hoje)
  if (ultima === null) return null
  if (ultima === hoje) return 0
  return Math.max(0, diferencaEmDias(ultima, hoje) - 1)
}

export function precisaDeAviso(resultados: Resultado[], usuarioId: string, hoje: string): boolean {
  const dias = diasSemTreinar(resultados, usuarioId, hoje)
  return dias !== null && dias >= DIAS_PARA_AVISO
}

/** Maior sequência de dias seguidos com o desafio completo. */
export function melhorSequencia(desafios: Desafio[], resultados: Resultado[], usuarioId: string, hoje: string): number {
  const completos = new Set(
    desafios.filter((d) => d.data <= hoje && desafioCompleto(d, resultados, usuarioId)).map((d) => d.data),
  )
  let melhor = 0
  for (const data of completos) {
    if (completos.has(somarDias(data, -1))) continue // não é o começo de uma sequência
    let tamanho = 1
    while (completos.has(somarDias(data, tamanho))) tamanho++
    melhor = Math.max(melhor, tamanho)
  }
  return melhor
}

/** Tamanho da chama conforme a sequência de dias. */
export type NivelChama = 'apagada' | 'faisca' | 'chama' | 'fogueira' | 'incendio'

export function nivelDaChama(dias: number): NivelChama {
  if (dias <= 0) return 'apagada'
  if (dias < 3) return 'faisca'
  if (dias < 7) return 'chama'
  if (dias < 30) return 'fogueira'
  return 'incendio'
}

/** Próxima marca da chama, para mostrar ao aluno quanto falta. */
export function proximaMarca(dias: number): number {
  return [3, 7, 30, 60, 100].find((m) => m > dias) ?? Math.ceil((dias + 1) / 50) * 50
}
