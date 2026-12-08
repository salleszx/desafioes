export type Nivel = 'iniciante' | 'intermediario' | 'avancado'
export type Dificuldade = 'facil' | 'medio' | 'dificil'
export type Grupo = 'pernas' | 'superiores' | 'abdomen' | 'cardio'
export type Medida = 'repeticoes' | 'segundos'
export type PosicaoCamera = 'lado' | 'frente'
export type Papel = 'admin' | 'aluno'

export interface Exercicio {
  id: string
  nome: string
  grupo: Grupo
  dificuldade: Dificuldade
  medida: Medida
  camera: PosicaoCamera
  /** Repetições ou segundos para o nível intermediário. */
  alvoBase: number
  /** O que a câmera confere, em linguagem do aluno. */
  criterios: string[]
  /** A câmera já sabe avaliar este exercício. */
  iaDisponivel: boolean
}

export interface Usuario {
  id: string
  nome: string
  apelido?: string
  email: string
  papel: Papel
  nivel: Nivel
  /** Convidado pelo Eder, mas ainda não entrou pela primeira vez. */
  pendente?: boolean
}

export interface ItemDesafio {
  exercicioId: string
}

export interface Desafio {
  data: string
  itens: ItemDesafio[]
  origem: 'sorteio' | 'eder'
  travado: boolean
}

export interface Resultado {
  id: string
  usuarioId: string
  data: string
  exercicioId: string
  alvo: number
  feitas: number
  rejeitadas: number
  pontos: number
  desistiu: boolean
  registradoEm: string
}

export const NOME_GRUPO: Record<Grupo, string> = {
  pernas: 'Pernas',
  superiores: 'Peito e braços',
  abdomen: 'Abdômen',
  cardio: 'Cardio',
}

export const NOME_DIFICULDADE: Record<Dificuldade, string> = {
  facil: 'Fácil',
  medio: 'Médio',
  dificil: 'Difícil',
}

export const NOME_NIVEL: Record<Nivel, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
}
