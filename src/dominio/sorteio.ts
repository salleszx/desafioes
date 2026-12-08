import type { Exercicio, Grupo, ItemDesafio } from './tipos'

const ORDEM_GRUPOS: Grupo[] = ['cardio', 'pernas', 'superiores', 'abdomen']

/** Gerador pseudoaleatório com semente: a mesma data sempre dá o mesmo sorteio. */
function gerador(semente: string): () => number {
  let h = 1779033703 ^ semente.length
  for (let i = 0; i < semente.length; i++) {
    h = Math.imul(h ^ semente.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function escolher<T>(lista: T[], aleatorio: () => number): T {
  return lista[Math.floor(aleatorio() * lista.length)]
}

/**
 * Sorteia o desafio do dia:
 * - de 4 a 6 exercícios (ou todos, se houver menos disponíveis);
 * - pelo menos um de cada grupo que tiver exercício disponível;
 * - evita repetir os exercícios do dia anterior, quando há alternativa.
 * Só entram exercícios que a câmera já sabe avaliar.
 */
export function sortearDesafio(data: string, catalogo: Exercicio[], ontem: string[] = [], tentativa = 0): ItemDesafio[] {
  const disponiveis = catalogo.filter((e) => e.iaDisponivel)
  if (disponiveis.length === 0) return []
  const aleatorio = gerador(`desafio-es:${data}:${tentativa}`)
  const quantidade = Math.min(4 + Math.floor(aleatorio() * 3), disponiveis.length)
  const naoRepetidos = (lista: Exercicio[]) => {
    const novos = lista.filter((e) => !ontem.includes(e.id))
    return novos.length > 0 ? novos : lista
  }

  const escolhidos: Exercicio[] = []
  for (const grupo of ORDEM_GRUPOS) {
    if (escolhidos.length >= quantidade) break
    const doGrupo = disponiveis.filter((e) => e.grupo === grupo)
    if (doGrupo.length > 0) escolhidos.push(escolher(naoRepetidos(doGrupo), aleatorio))
  }
  while (escolhidos.length < quantidade) {
    const restantes = disponiveis.filter((e) => !escolhidos.includes(e))
    escolhidos.push(escolher(naoRepetidos(restantes), aleatorio))
  }

  escolhidos.sort((a, b) => ORDEM_GRUPOS.indexOf(a.grupo) - ORDEM_GRUPOS.indexOf(b.grupo))
  return escolhidos.map((e) => ({ exercicioId: e.id }))
}
