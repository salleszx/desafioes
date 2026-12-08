import { inicioDaSemana, inicioDoMes } from './datas'
import type { Desafio, Resultado, Usuario } from './tipos'

export type Periodo = 'semana' | 'mes' | 'geral'

export interface LinhaRanking {
  usuario: Usuario
  pontos: number
  desafiosCompletos: number
  posicao: number
}

export function inicioDoPeriodo(periodo: Periodo, referencia: string): string {
  if (periodo === 'semana') return inicioDaSemana(referencia)
  if (periodo === 'mes') return inicioDoMes(referencia)
  return '0000-01-01'
}

/** Um desafio está completo quando o aluno atingiu o alvo em todos os exercícios do dia. */
export function desafioCompleto(desafio: Desafio, resultados: Resultado[], usuarioId: string): boolean {
  if (desafio.itens.length === 0) return false
  return desafio.itens.every((item) =>
    resultados.some(
      (r) => r.usuarioId === usuarioId && r.data === desafio.data && r.exercicioId === item.exercicioId && r.feitas >= r.alvo,
    ),
  )
}

/** Dias seguidos (terminando hoje ou ontem) em que o aluno completou o desafio. */
export function sequenciaDeDias(desafios: Desafio[], resultados: Resultado[], usuarioId: string, hoje: string): number {
  const porData = new Map(desafios.map((d) => [d.data, d]))
  const completo = (data: string) => {
    const d = porData.get(data)
    return d ? desafioCompleto(d, resultados, usuarioId) : false
  }
  const datas = [...porData.keys()].filter((d) => d <= hoje).sort().reverse()
  let contagem = 0
  for (const [i, data] of datas.entries()) {
    if (completo(data)) contagem++
    else if (i === 0 && data === hoje) continue // hoje ainda pode ser feito
    else break
  }
  return contagem
}

export function montarRanking(
  alunos: Usuario[],
  resultados: Resultado[],
  desafios: Desafio[],
  periodo: Periodo,
  referencia: string,
): LinhaRanking[] {
  const inicio = inicioDoPeriodo(periodo, referencia)
  const noPeriodo = resultados.filter((r) => r.data >= inicio && r.data <= referencia)
  const desafiosNoPeriodo = desafios.filter((d) => d.data >= inicio && d.data <= referencia)

  const linhas = alunos.map((usuario) => ({
    usuario,
    pontos: noPeriodo.filter((r) => r.usuarioId === usuario.id).reduce((s, r) => s + r.pontos, 0),
    desafiosCompletos: desafiosNoPeriodo.filter((d) => desafioCompleto(d, noPeriodo, usuario.id)).length,
    posicao: 0,
  }))
  linhas.sort((a, b) => b.pontos - a.pontos || a.usuario.nome.localeCompare(b.usuario.nome, 'pt-BR'))

  // Empates dividem a mesma posição.
  linhas.forEach((l, i) => {
    l.posicao = i > 0 && l.pontos === linhas[i - 1].pontos ? linhas[i - 1].posicao : i + 1
  })
  return linhas
}

/** Como o aluno aparece no ranking: apelido, ou só o primeiro nome. */
export function nomePublico(u: Usuario): string {
  return u.apelido?.trim() || u.nome.split(' ')[0]
}
