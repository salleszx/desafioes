import type { Dificuldade, Exercicio, Nivel } from './tipos'

/** Pontos de um exercício feito por completo, conforme a dificuldade. */
export const VALOR_COMPLETO: Record<Dificuldade, number> = {
  facil: 80,
  medio: 120,
  dificil: 160,
}

/** Quem para no meio de um exercício (ou sai do site e não volta) perde 1 ponto. */
export const PENALIDADE_DESISTENCIA = 1

/** Tempo para voltar ao exercício depois de sair do site, antes de contar como desistência. */
export const TOLERANCIA_SAIDA_MS = 2 * 60 * 1000

/**
 * Completar vale muito mais do que fazer pela metade:
 * pontos = valor × (fração feita)². Ex.: médio (120), 5 de 10 → 30; 8 de 10 → 77.
 */
export function calcularPontos(dificuldade: Dificuldade, alvo: number, feitas: number, desistiu: boolean): number {
  const fracao = alvo > 0 ? Math.min(Math.max(feitas / alvo, 0), 1) : 0
  const pontos = Math.round(VALOR_COMPLETO[dificuldade] * fracao * fracao)
  return desistiu ? pontos - PENALIDADE_DESISTENCIA : pontos
}

const MULTIPLICADOR_NIVEL: Record<Nivel, number> = {
  iniciante: 0.6,
  intermediario: 1,
  avancado: 1.4,
}

/** Mesmo exercício para todos, com repetições (ou segundos) ajustados ao nível do aluno. */
export function alvoParaNivel(exercicio: Exercicio, nivel: Nivel): number {
  const bruto = exercicio.alvoBase * MULTIPLICADOR_NIVEL[nivel]
  if (exercicio.medida === 'segundos') return Math.max(10, Math.round(bruto / 5) * 5)
  return Math.max(3, Math.round(bruto))
}
