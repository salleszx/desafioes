import { describe, expect, it } from 'vitest'
import { inicioDaSemana, somarDias } from './datas'
import { buscarExercicio, EXERCICIOS } from './exercicios'
import { alvoParaNivel, calcularPontos } from './pontuacao'
import { desafioCompleto, montarRanking, sequenciaDeDias } from './ranking'
import { sortearDesafio } from './sorteio'
import type { Desafio, Resultado, Usuario } from './tipos'

describe('pontuação', () => {
  it('segue os exemplos combinados', () => {
    expect(calcularPontos('medio', 10, 10, false)).toBe(120)
    expect(calcularPontos('medio', 10, 5, false)).toBe(30)
    expect(calcularPontos('medio', 10, 8, false)).toBe(77)
    expect(calcularPontos('facil', 10, 10, false)).toBe(80)
    expect(calcularPontos('dificil', 10, 5, false)).toBe(40)
  })

  it('tira 1 ponto de quem desiste no meio', () => {
    expect(calcularPontos('medio', 10, 5, true)).toBe(29)
    expect(calcularPontos('medio', 10, 0, true)).toBe(-1)
  })

  it('não passa do valor máximo', () => {
    expect(calcularPontos('medio', 10, 14, false)).toBe(120)
  })

  it('ajusta o alvo ao nível do aluno', () => {
    const agach = buscarExercicio('agachamento')
    expect(alvoParaNivel(agach, 'intermediario')).toBe(15)
    expect(alvoParaNivel(agach, 'iniciante')).toBe(9)
    expect(alvoParaNivel(agach, 'avancado')).toBe(21)
    expect(alvoParaNivel(buscarExercicio('prancha'), 'iniciante')).toBe(25)
  })
})

describe('sorteio do desafio do dia', () => {
  it('é igual para todos na mesma data', () => {
    expect(sortearDesafio('2026-12-09', EXERCICIOS)).toEqual(sortearDesafio('2026-12-09', EXERCICIOS))
  })

  it('só usa exercícios que a câmera já avalia, um de cada grupo', () => {
    const itens = sortearDesafio('2026-12-09', EXERCICIOS)
    const exercicios = itens.map((i) => buscarExercicio(i.exercicioId))
    expect(exercicios.every((e) => e.iaDisponivel)).toBe(true)
    expect(new Set(exercicios.map((e) => e.grupo)).size).toBe(4)
  })

  it('evita repetir o dia anterior quando há alternativa', () => {
    const todosComIa = EXERCICIOS.map((e) => ({ ...e, iaDisponivel: true }))
    for (let d = 0; d < 30; d++) {
      const data = somarDias('2026-12-01', d)
      const ontem = sortearDesafio(somarDias(data, -1), todosComIa).map((i) => i.exercicioId)
      const hojeIds = sortearDesafio(data, todosComIa, ontem).map((i) => i.exercicioId)
      // Grupos com só 2 exercícios (cardio, peito e braços) podem precisar repetir; os outros têm folga.
      const comFolga = (id: string) => EXERCICIOS.filter((e) => e.grupo === buscarExercicio(id).grupo).length > 2
      const repetidos = hojeIds.filter((id) => ontem.includes(id) && comFolga(id))
      expect(repetidos).toEqual([])
      expect(hojeIds.length).toBeGreaterThanOrEqual(4)
      expect(hojeIds.length).toBeLessThanOrEqual(6)
    }
  })
})

describe('ranking', () => {
  const alunos: Usuario[] = [
    { id: 'a', nome: 'Ana Souza', email: 'a@x', papel: 'aluno', nivel: 'iniciante' },
    { id: 'b', nome: 'Bruno Lima', email: 'b@x', papel: 'aluno', nivel: 'intermediario' },
    { id: 'c', nome: 'Carla Mendes', email: 'c@x', papel: 'aluno', nivel: 'avancado' },
  ]
  const desafio: Desafio = { data: '2026-12-08', itens: [{ exercicioId: 'agachamento' }, { exercicioId: 'flexao' }], origem: 'sorteio', travado: false }
  const r = (usuarioId: string, exercicioId: string, feitas: number, pontos: number, data = '2026-12-08'): Resultado => ({
    id: `${usuarioId}${exercicioId}${data}`, usuarioId, data, exercicioId, alvo: 10, feitas, rejeitadas: 0, pontos, desistiu: false, registradoEm: '',
  })
  const resultados = [r('a', 'agachamento', 10, 120), r('a', 'flexao', 10, 120), r('b', 'agachamento', 10, 120), r('b', 'flexao', 5, 120), r('c', 'agachamento', 10, 90)]

  it('ordena por pontos e divide posição no empate', () => {
    const linhas = montarRanking(alunos, resultados, [desafio], 'semana', '2026-12-08')
    expect(linhas.map((l) => [l.usuario.id, l.pontos, l.posicao])).toEqual([['a', 240, 1], ['b', 240, 1], ['c', 90, 3]])
    expect(linhas[0].desafiosCompletos).toBe(1)
    expect(linhas[1].desafiosCompletos).toBe(0)
  })

  it('reconhece desafio completo e conta a sequência de dias', () => {
    expect(desafioCompleto(desafio, resultados, 'a')).toBe(true)
    const ontem = { ...desafio, data: '2026-12-07' }
    const comOntem = [...resultados, r('a', 'agachamento', 10, 120, '2026-12-07'), r('a', 'flexao', 10, 120, '2026-12-07')]
    expect(sequenciaDeDias([ontem, desafio], comOntem, 'a', '2026-12-08')).toBe(2)
    const amanha = { ...desafio, data: '2026-12-09' }
    expect(sequenciaDeDias([ontem, desafio, amanha], comOntem, 'a', '2026-12-09')).toBe(2)
  })

  it('a semana começa na segunda-feira', () => {
    expect(inicioDaSemana('2026-12-08')).toBe('2026-12-07')
    expect(inicioDaSemana('2026-12-13')).toBe('2026-12-07')
  })
})
