/**
 * Pontos do corpo do MediaPipe Pose (33 pontos).
 * As coordenadas chegam aqui já na mesma escala nos dois eixos
 * (x multiplicado pela proporção largura/altura do vídeo), para os ângulos saírem certos.
 */
export interface Ponto {
  x: number
  y: number
  visibility?: number
}

export const P = {
  nariz: 0,
  ombroE: 11, ombroD: 12,
  cotoveloE: 13, cotoveloD: 14,
  punhoE: 15, punhoD: 16,
  quadrilE: 23, quadrilD: 24,
  joelhoE: 25, joelhoD: 26,
  tornozeloE: 27, tornozeloD: 28,
} as const

export type Lado = 'E' | 'D'

/** Índices de um lado do corpo. */
export function lado(l: Lado) {
  return l === 'E'
    ? { ombro: P.ombroE, cotovelo: P.cotoveloE, punho: P.punhoE, quadril: P.quadrilE, joelho: P.joelhoE, tornozelo: P.tornozeloE }
    : { ombro: P.ombroD, cotovelo: P.cotoveloD, punho: P.punhoD, quadril: P.quadrilD, joelho: P.joelhoD, tornozelo: P.tornozeloD }
}

/** Ângulo em graus no vértice `b`, entre os segmentos b→a e b→c (0 a 180). */
export function angulo(a: Ponto, b: Ponto, c: Ponto): number {
  const v1x = a.x - b.x, v1y = a.y - b.y
  const v2x = c.x - b.x, v2y = c.y - b.y
  const n = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)
  if (n === 0) return 180
  const cos = Math.min(1, Math.max(-1, (v1x * v2x + v1y * v2y) / n))
  return (Math.acos(cos) * 180) / Math.PI
}

/** Inclinação do segmento a→b em relação à vertical, em graus (0 = em pé, 90 = deitado). */
export function inclinacaoDaVertical(a: Ponto, b: Ponto): number {
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y)
  return (Math.atan2(dx, dy) * 180) / Math.PI
}

export function distancia(a: Ponto, b: Ponto): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function visivel(p: Ponto | undefined, minimo = 0.5): boolean {
  return !!p && (p.visibility ?? 1) >= minimo
}

export function visibilidade(pontos: Ponto[], indices: number[]): number {
  return indices.reduce((s, i) => s + (pontos[i]?.visibility ?? 1), 0) / indices.length
}
