import { describe, expect, it } from 'vitest'
import { AVISO_CORPO_CORTADO, AVISO_RAPIDO, AVISO_SEM_CORPO, Contador } from './contador'
import { P, type Ponto } from './geometria'
import { REGRAS } from './regras'

const rad = (g: number) => (g * Math.PI) / 180

function corpo(partes: Partial<Record<number, Ponto>>): Ponto[] {
  const base = partes[P.quadrilE] ?? { x: 0.5, y: 0.5 }
  return Array.from({ length: 33 }, (_, i) => ({ visibility: 1, ...(partes[i] ?? base) }))
}

/** Agachamento visto de lado (lado esquerdo), com ângulo do joelho e inclinação do tronco. */
function agachamento(anguloJoelho: number, inclinacaoTronco = 20): Ponto[] {
  const a = rad((180 - anguloJoelho) / 2)
  const tornozelo = { x: 0.5, y: 0.9 }
  const joelho = { x: tornozelo.x + 0.2 * Math.sin(a), y: tornozelo.y - 0.2 * Math.cos(a) }
  const quadril = { x: joelho.x - 0.2 * Math.sin(a), y: joelho.y - 0.2 * Math.cos(a) }
  const b = rad(inclinacaoTronco)
  const ombro = { x: quadril.x + 0.3 * Math.sin(b), y: quadril.y - 0.3 * Math.cos(b) }
  return corpo({ [P.tornozeloE]: tornozelo, [P.joelhoE]: joelho, [P.quadrilE]: quadril, [P.ombroE]: ombro })
}

/** Flexão vista de lado, com ângulo do cotovelo e quadril deslocado da linha (positivo = caído). */
function flexao(anguloCotovelo: number, desvioQuadril = 0, deitado = true): Ponto[] {
  const L = 0.12
  const punho = { x: 0.7, y: 0.9 }
  const dist = 2 * L * Math.sin(rad(anguloCotovelo / 2))
  const ombro = { x: 0.7, y: punho.y - dist }
  const cotovelo = { x: 0.7 - L * Math.cos(rad(anguloCotovelo / 2)), y: punho.y - dist / 2 }
  const tornozelo = deitado ? { x: 0.1, y: 0.9 } : { x: 0.7, y: 1.5 }
  const quadril = { x: (ombro.x + tornozelo.x) / 2, y: (ombro.y + tornozelo.y) / 2 + desvioQuadril }
  return corpo({
    [P.ombroE]: ombro, [P.cotoveloE]: cotovelo, [P.punhoE]: punho,
    [P.quadrilE]: quadril, [P.joelhoE]: { x: (quadril.x + tornozelo.x) / 2, y: (quadril.y + tornozelo.y) / 2 },
    [P.tornozeloE]: tornozelo,
  })
}

/** Polichinelo de frente: aberto/fechado para braços e pernas separadamente. */
function polichinelo(bracosAcima: boolean, pernasAbertas: boolean): Ponto[] {
  const punhoY = bracosAcima ? 0.1 : 0.55
  const pe = pernasAbertas ? 0.12 : 0.04
  return corpo({
    [P.nariz]: { x: 0.5, y: 0.2 },
    [P.ombroE]: { x: 0.45, y: 0.3 }, [P.ombroD]: { x: 0.55, y: 0.3 },
    [P.punhoE]: { x: 0.4, y: punhoY }, [P.punhoD]: { x: 0.6, y: punhoY },
    [P.tornozeloE]: { x: 0.5 - pe, y: 0.9 }, [P.tornozeloD]: { x: 0.5 + pe, y: 0.9 },
  })
}

/** Roda uma sequência de valores (ex.: ângulos) a 30 quadros por segundo. */
function rodar(c: Contador, valores: number[], montar: (v: number) => Ponto[], t0 = 0) {
  let t = t0
  for (const v of valores) {
    c.processar(montar(v), t)
    t += 1000 / 30
  }
  return t
}

/** Ida e volta suave entre `de` e `ate` em `duracaoMs`. */
function movimento(de: number, ate: number, duracaoMs: number): number[] {
  const n = Math.round((duracaoMs / 1000) * 30)
  return Array.from({ length: n + 1 }, (_, i) => de + (ate - de) * Math.sin((Math.PI * i) / n))
}

const parado = (v: number, quadros = 10) => Array(quadros).fill(v)

describe('agachamento', () => {
  it('conta repetições completas e com controle', () => {
    const c = new Contador(REGRAS.agachamento)
    const valores = [...parado(170), ...movimento(170, 85, 1500), ...movimento(170, 85, 1500), ...movimento(170, 85, 1500), ...parado(170)]
    rodar(c, valores, (v) => agachamento(v))
    expect(c.atual.corretas).toBe(3)
    expect(c.atual.rejeitadas).toBe(0)
  })

  it('rejeita quem não desce até a coxa paralela', () => {
    const c = new Contador(REGRAS.agachamento)
    rodar(c, [...parado(170), ...movimento(170, 125, 1500), ...parado(170)], (v) => agachamento(v))
    expect(c.atual.corretas).toBe(0)
    expect(c.atual.ultimoEvento?.motivo).toMatch(/Desça mais/)
  })

  it('ignora pequenos ajustes de postura', () => {
    const c = new Contador(REGRAS.agachamento)
    rodar(c, [...parado(170), ...movimento(170, 150, 800), ...parado(170)], (v) => agachamento(v))
    expect(c.atual.rejeitadas).toBe(0)
    expect(c.atual.corretas).toBe(0)
  })

  it('rejeita repetição rápida demais', () => {
    const c = new Contador(REGRAS.agachamento)
    rodar(c, [...parado(170), ...movimento(170, 85, 400), ...parado(170)], (v) => agachamento(v))
    expect(c.atual.ultimoEvento?.motivo).toBe(AVISO_RAPIDO)
  })

  it('rejeita tronco muito inclinado', () => {
    const c = new Contador(REGRAS.agachamento)
    rodar(c, [...parado(170), ...movimento(170, 85, 1500), ...parado(170)], (v) => agachamento(v, v < 120 ? 70 : 20))
    expect(c.atual.corretas).toBe(0)
    expect(c.atual.ultimoEvento?.motivo).toMatch(/Tronco/)
  })

  it('avisa quando o corpo não aparece inteiro ou não aparece', () => {
    const c = new Contador(REGRAS.agachamento)
    const cortado = agachamento(170).map((p, i) => (i === P.tornozeloE || i === P.tornozeloD ? { ...p, visibility: 0.1 } : p))
    expect(c.processar(cortado, 0).aviso).toBe(AVISO_CORPO_CORTADO)
    expect(c.processar(null, 33).aviso).toBe(AVISO_SEM_CORPO)
  })
})

describe('flexão', () => {
  it('conta flexões com o corpo alinhado', () => {
    const c = new Contador(REGRAS.flexao)
    rodar(c, [...parado(170), ...movimento(170, 80, 1600), ...movimento(170, 80, 1600), ...parado(170)], (v) => flexao(v))
    expect(c.atual.corretas).toBe(2)
  })

  it('rejeita flexão com quadril caído', () => {
    const c = new Contador(REGRAS.flexao)
    rodar(c, [...parado(170), ...movimento(170, 80, 1600), ...parado(170)], (v) => flexao(v, 0.08))
    expect(c.atual.corretas).toBe(0)
    expect(c.atual.ultimoEvento?.motivo).toMatch(/quadril/)
  })

  it('não conta nada se a pessoa não está deitada', () => {
    const c = new Contador(REGRAS.flexao)
    rodar(c, [...parado(170), ...movimento(170, 80, 1600), ...parado(170)], (v) => flexao(v, 0, false))
    expect(c.atual.corretas + c.atual.rejeitadas).toBe(0)
    expect(c.atual.aviso).toMatch(/posição de flexão/)
  })
})

describe('prancha', () => {
  it('soma o tempo só enquanto o corpo está alinhado', () => {
    const c = new Contador(REGRAS.prancha)
    const t = rodar(c, parado(0, 150), () => flexao(170)) // 5 s alinhado
    expect(c.atual.segundos).toBeCloseTo(5, 0)
    rodar(c, parado(0, 90), () => flexao(170, 0.1), t) // 3 s com quadril caído
    expect(c.atual.segundos).toBeCloseTo(5, 0)
    expect(c.atual.aviso).toMatch(/Suba o quadril/)
  })
})

describe('polichinelo', () => {
  it('conta polichinelos completos', () => {
    const c = new Contador(REGRAS.polichinelo)
    const seq = [...parado(0, 5), ...parado(1, 12), ...parado(0, 12), ...parado(1, 12), ...parado(0, 12)]
    rodar(c, seq, (v) => polichinelo(v === 1, v === 1))
    expect(c.atual.corretas).toBe(2)
  })

  it('explica quando os braços não sobem', () => {
    const c = new Contador(REGRAS.polichinelo)
    const seq = [...parado(0, 5), ...parado(1, 8), ...parado(0, 8)]
    rodar(c, seq, (v) => polichinelo(false, v === 1))
    expect(c.atual.corretas).toBe(0)
    expect(c.atual.ultimoEvento?.motivo).toMatch(/braços/)
  })
})
