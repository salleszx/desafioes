import { describe, expect, it } from 'vitest'
import { diasSemTreinar, melhorSequencia, nivelDaChama, precisaDeAviso, proximaMarca } from './acompanhamento'
import type { Desafio, Resultado } from './tipos'

const r = (usuarioId: string, data: string, exercicioId = 'agachamento', feitas = 10): Resultado => ({
  id: `${usuarioId}:${data}:${exercicioId}`, usuarioId, data, exercicioId, alvo: 10, feitas, rejeitadas: 0, pontos: 0, desistiu: false, registradoEm: '',
})
const d = (data: string): Desafio => ({ data, itens: [{ exercicioId: 'agachamento' }], origem: 'sorteio', travado: false })

describe('avisos de quem parou de treinar', () => {
  const hoje = '2026-12-09'

  it('conta só os dias inteiros sem treino, sem contar hoje', () => {
    expect(diasSemTreinar([r('a', '2026-12-09')], 'a', hoje)).toBe(0)
    expect(diasSemTreinar([r('a', '2026-12-08')], 'a', hoje)).toBe(0)
    expect(diasSemTreinar([r('a', '2026-12-07')], 'a', hoje)).toBe(1)
    expect(diasSemTreinar([r('a', '2026-12-06')], 'a', hoje)).toBe(2)
    expect(diasSemTreinar([], 'a', hoje)).toBeNull()
  })

  it('avisa depois de 2 dias sem treinar', () => {
    expect(precisaDeAviso([r('a', '2026-12-07')], 'a', hoje)).toBe(false)
    expect(precisaDeAviso([r('a', '2026-12-06')], 'a', hoje)).toBe(true)
    expect(precisaDeAviso([r('a', '2026-12-06'), r('a', '2026-12-08')], 'a', hoje)).toBe(false)
  })

  it('funciona na virada do mês', () => {
    expect(diasSemTreinar([r('a', '2026-11-29')], 'a', '2026-12-02')).toBe(2)
  })
})

describe('chama da sequência', () => {
  it('acha a maior sequência de desafios completos', () => {
    const datas = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05', '2026-12-06']
    const desafios = [...datas, '2026-12-04'].map(d)
    const resultados = datas.map((x) => r('a', x))
    expect(melhorSequencia(desafios, resultados, 'a', '2026-12-09')).toBe(3)
  })

  it('cresce com os dias', () => {
    expect(nivelDaChama(0)).toBe('apagada')
    expect(nivelDaChama(2)).toBe('faisca')
    expect(nivelDaChama(5)).toBe('chama')
    expect(nivelDaChama(12)).toBe('fogueira')
    expect(nivelDaChama(40)).toBe('incendio')
    expect(proximaMarca(0)).toBe(3)
    expect(proximaMarca(7)).toBe(30)
    expect(proximaMarca(120)).toBe(150)
  })
})
