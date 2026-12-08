/**
 * Regras de avaliação de cada exercício.
 *
 * Os limites de ângulo do agachamento, da flexão e da prancha partiram das definições do projeto
 * yakupzengin/fitness-trainer-pose-estimation (licença MIT, ver CREDITOS.md) e foram ajustados
 * aos critérios do Desafio ES. Todos devem ser calibrados pelo Eder com alunos reais.
 */
import { angulo, distancia, inclinacaoDaVertical, lado as ladoDe, P, type Lado, type Ponto } from './geometria'

/** Fase do movimento: posição inicial, caminho, ou posição-alvo (ex.: fundo do agachamento). */
export type Fase = 'inicio' | 'meio' | 'alvo'

export interface Checagem {
  mensagem: string
  /** Verdadeiro quando o erro está acontecendo neste quadro. */
  erro: (p: Ponto[], l: Lado) => boolean
}

interface RegraBase {
  /** Pontos que precisam aparecer na câmera, por lado. */
  pontosNecessarios: (l: Lado) => number[]
  /** A câmera escolhe o lado do corpo mais visível (exercícios filmados de lado). */
  usaLado: boolean
  /** Se não for null, o aluno não está na posição do exercício (e nada conta). */
  posicao?: (p: Ponto[], l: Lado) => string | null
}

export interface RegraRepeticao extends RegraBase {
  tipo: 'repeticoes'
  fase: (p: Ponto[], l: Lado) => Fase
  /** Quão perto do alvo o aluno chegou neste quadro (0 = início, 1 = alvo). */
  progresso: (p: Ponto[], l: Lado) => number
  /** Erros de execução vigiados durante a repetição; qualquer um invalida a repetição. */
  checagens: Checagem[]
  /** Por que a repetição não chegou ao alvo (recebe o quadro em que o aluno chegou mais perto). */
  faltou: (p: Ponto[], l: Lado) => string
  /** Repetição mais rápida que isso não conta (movimento sem controle). */
  duracaoMinimaMs: number
}

export interface RegraTempo extends RegraBase {
  tipo: 'segundos'
  /** null quando a posição está correta; senão, o aviso para o aluno. O tempo só corre com null. */
  avaliar: (p: Ponto[], l: Lado) => string | null
}

export type Regra = RegraRepeticao | RegraTempo

const tronco = (l: Lado) => { const s = ladoDe(l); return [s.ombro, s.quadril] }
const perna = (l: Lado) => { const s = ladoDe(l); return [s.quadril, s.joelho, s.tornozelo] }
const braco = (l: Lado) => { const s = ladoDe(l); return [s.ombro, s.cotovelo, s.punho] }

const limitar = (v: number) => Math.min(1, Math.max(0, v))

function anguloJoelho(p: Ponto[], l: Lado) {
  const s = ladoDe(l)
  return angulo(p[s.quadril], p[s.joelho], p[s.tornozelo])
}

function anguloCotovelo(p: Ponto[], l: Lado) {
  const s = ladoDe(l)
  return angulo(p[s.ombro], p[s.cotovelo], p[s.punho])
}

/** 180 = ombro, quadril e tornozelo em linha reta. */
function linhaDoCorpo(p: Ponto[], l: Lado) {
  const s = ladoDe(l)
  return angulo(p[s.ombro], p[s.quadril], p[s.tornozelo])
}

/** Corpo deitado (posição de flexão ou prancha): tronco perto da horizontal. */
function deitado(p: Ponto[], l: Lado) {
  const s = ladoDe(l)
  return inclinacaoDaVertical(p[s.ombro], p[s.tornozelo]) > 55
}

/** Quadril acima (y menor) ou abaixo da linha reta entre ombro e tornozelo. */
function quadrilEmpinado(p: Ponto[], l: Lado) {
  const s = ladoDe(l)
  const o = p[s.ombro], q = p[s.quadril], t = p[s.tornozelo]
  const yNaLinha = o.y + ((t.y - o.y) * (q.x - o.x)) / ((t.x - o.x) || 1e-6)
  return q.y < yNaLinha
}

export const LIMITES = {
  agachamento: { emPe: 160, alvo: 100, inclinacaoMaxTronco: 55 },
  flexao: { bracoEstendido: 150, alvo: 95, linhaMinima: 155 },
  prancha: { linhaMinima: 163 },
} as const

const agachamento: RegraRepeticao = {
  tipo: 'repeticoes',
  usaLado: true,
  pontosNecessarios: (l) => [...tronco(l), ...perna(l)],
  fase: (p, l) => {
    const a = anguloJoelho(p, l)
    if (a >= LIMITES.agachamento.emPe) return 'inicio'
    if (a <= LIMITES.agachamento.alvo) return 'alvo'
    return 'meio'
  },
  progresso: (p, l) => {
    const { emPe, alvo } = LIMITES.agachamento
    return limitar((emPe - anguloJoelho(p, l)) / (emPe - alvo))
  },
  checagens: [
    {
      mensagem: 'Tronco muito inclinado: mantenha o peito aberto',
      erro: (p, l) => {
        const s = ladoDe(l)
        return inclinacaoDaVertical(p[s.quadril], p[s.ombro]) > LIMITES.agachamento.inclinacaoMaxTronco
      },
    },
  ],
  faltou: () => 'Desça mais: a coxa precisa ficar paralela ao chão',
  duracaoMinimaMs: 800,
}

const flexao: RegraRepeticao = {
  tipo: 'repeticoes',
  usaLado: true,
  pontosNecessarios: (l) => [...braco(l), ...perna(l)],
  posicao: (p, l) => (deitado(p, l) ? null : 'Fique na posição de flexão, com o corpo de lado para a câmera'),
  fase: (p, l) => {
    const a = anguloCotovelo(p, l)
    if (a >= LIMITES.flexao.bracoEstendido) return 'inicio'
    if (a <= LIMITES.flexao.alvo) return 'alvo'
    return 'meio'
  },
  progresso: (p, l) => {
    const { bracoEstendido, alvo } = LIMITES.flexao
    return limitar((bracoEstendido - anguloCotovelo(p, l)) / (bracoEstendido - alvo))
  },
  checagens: [
    {
      mensagem: 'Alinhe o corpo: o quadril está fora da linha',
      erro: (p, l) => linhaDoCorpo(p, l) < LIMITES.flexao.linhaMinima,
    },
  ],
  faltou: () => 'Desça mais: o cotovelo precisa chegar a 90°',
  duracaoMinimaMs: 900,
}

const prancha: RegraTempo = {
  tipo: 'segundos',
  usaLado: true,
  pontosNecessarios: (l) => [...tronco(l), ...perna(l)],
  posicao: (p, l) => (deitado(p, l) ? null : 'Fique na posição de prancha, com o corpo de lado para a câmera'),
  avaliar: (p, l) => {
    if (linhaDoCorpo(p, l) >= LIMITES.prancha.linhaMinima) return null
    return quadrilEmpinado(p, l) ? 'Abaixe o quadril: alinhe com ombros e pés' : 'Suba o quadril: não deixe cair'
  },
}

/** 1 quando os punhos chegam à altura do nariz. */
function progressoBracos(p: Ponto[]) {
  const ombroY = (p[P.ombroE].y + p[P.ombroD].y) / 2
  const punhoY = Math.max(p[P.punhoE].y, p[P.punhoD].y) // o braço mais baixo decide
  return limitar((ombroY - punhoY) / ((ombroY - p[P.nariz].y) || 1e-6))
}

/** 1 quando os pés ficam 1,5× mais afastados que os ombros. */
function progressoPernas(p: Ponto[]) {
  const razao = distancia(p[P.tornozeloE], p[P.tornozeloD]) / (distancia(p[P.ombroE], p[P.ombroD]) || 1e-6)
  return limitar((razao - 1) / 0.5)
}

const polichinelo: RegraRepeticao = {
  tipo: 'repeticoes',
  usaLado: false,
  pontosNecessarios: () => [P.nariz, P.ombroE, P.ombroD, P.punhoE, P.punhoD, P.tornozeloE, P.tornozeloD],
  fase: (p) => {
    const ombros = distancia(p[P.ombroE], p[P.ombroD])
    const pes = distancia(p[P.tornozeloE], p[P.tornozeloD])
    const bracosAcima = p[P.punhoE].y < p[P.nariz].y && p[P.punhoD].y < p[P.nariz].y
    const bracosAbaixo = p[P.punhoE].y > p[P.ombroE].y && p[P.punhoD].y > p[P.ombroD].y
    if (bracosAcima && pes > ombros * 1.5) return 'alvo'
    if (bracosAbaixo && pes < ombros * 1.2) return 'inicio'
    return 'meio'
  },
  progresso: (p) => (progressoBracos(p) + progressoPernas(p)) / 2,
  checagens: [],
  faltou: (p) => (progressoPernas(p) < 1 ? 'Abra mais as pernas' : 'Leve os braços acima da cabeça'),
  duracaoMinimaMs: 350,
}

export const REGRAS: Record<string, Regra> = { agachamento, flexao, prancha, polichinelo }
