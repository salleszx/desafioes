import { visibilidade, type Lado, type Ponto } from './geometria'
import type { Fase, Regra, RegraRepeticao } from './regras'

export interface Evento {
  tipo: 'correta' | 'rejeitada'
  motivo?: string
  t: number
}

export interface EstadoContador {
  corretas: number
  rejeitadas: number
  segundos: number
  fase: Fase | null
  /** Aviso a mostrar agora (erro de posição ou de execução). */
  aviso: string | null
  corpoVisivel: boolean
  ultimoEvento: Evento | null
}

type Etapa = 'aguardando' | 'pronto' | 'indo' | 'noAlvo'

/** Abaixo desse progresso, voltar ao início é só um ajuste de postura, não uma tentativa. */
const PROGRESSO_MINIMO_TENTATIVA = 0.35
/** Maior intervalo entre quadros que ainda soma no tempo (evita saltos se o celular travar). */
const SALTO_MAXIMO_MS = 500

export const AVISO_SEM_CORPO = 'Não encontrei você: fique de frente para o celular'
export const AVISO_CORPO_CORTADO = 'Afaste o celular: seu corpo inteiro precisa aparecer'
export const AVISO_RAPIDO = 'Muito rápido: faça o movimento com controle'

/**
 * Máquina de estados que transforma os pontos do corpo, quadro a quadro,
 * em repetições corretas, repetições rejeitadas (com o motivo) ou segundos válidos.
 */
export class Contador {
  private estado: EstadoContador = {
    corretas: 0, rejeitadas: 0, segundos: 0, fase: null, aviso: null, corpoVisivel: false, ultimoEvento: null,
  }
  private lado: Lado | null = null
  private etapa: Etapa = 'aguardando'
  private candidata: Fase | null = null
  private quadrosCandidata = 0
  private inicioRep = 0
  private melhorProgresso = 0
  private melhorQuadro: Ponto[] | null = null
  private errosSeguidos: number[] = []
  private erroDaRep: string | null = null
  private ultimoT: number | null = null

  private regra: Regra
  private quadrosConfirmacao: number
  private quadrosErro: number

  constructor(regra: Regra, quadrosConfirmacao = 2, quadrosErro = 3) {
    this.regra = regra
    this.quadrosConfirmacao = quadrosConfirmacao
    this.quadrosErro = quadrosErro
    if (regra.tipo === 'repeticoes') this.errosSeguidos = regra.checagens.map(() => 0)
  }

  /** Para continuar depois de recarregar a página. */
  restaurar(corretas: number, rejeitadas: number, segundos: number) {
    Object.assign(this.estado, { corretas, rejeitadas, segundos })
  }

  get atual(): EstadoContador {
    return { ...this.estado }
  }

  processar(pontos: Ponto[] | null, t: number): EstadoContador {
    const e = this.estado
    if (!pontos || pontos.length === 0) {
      e.corpoVisivel = false
      e.aviso = AVISO_SEM_CORPO
      this.ultimoT = null
      return this.atual
    }

    const l = this.escolherLado(pontos)
    const necessarios = this.regra.pontosNecessarios(l)
    if (!necessarios.every((i) => (pontos[i]?.visibility ?? 1) >= 0.5)) {
      e.corpoVisivel = false
      e.aviso = AVISO_CORPO_CORTADO
      this.ultimoT = null
      return this.atual
    }
    e.corpoVisivel = true

    const avisoPosicao = this.regra.posicao?.(pontos, l) ?? null
    if (avisoPosicao) {
      e.aviso = avisoPosicao
      this.ultimoT = null
      return this.atual
    }

    if (this.regra.tipo === 'segundos') {
      const aviso = this.regra.avaliar(pontos, l)
      if (aviso === null && this.ultimoT !== null) e.segundos += Math.min(t - this.ultimoT, SALTO_MAXIMO_MS) / 1000
      this.ultimoT = aviso === null ? t : null
      e.aviso = aviso
      e.fase = aviso === null ? 'alvo' : 'meio'
      return this.atual
    }

    this.processarRepeticao(this.regra, pontos, l, t)
    return this.atual
  }

  private escolherLado(pontos: Ponto[]): Lado {
    if (!this.regra.usaLado) return 'E'
    const visE = visibilidade(pontos, this.regra.pontosNecessarios('E'))
    const visD = visibilidade(pontos, this.regra.pontosNecessarios('D'))
    if (this.lado === null) this.lado = visE >= visD ? 'E' : 'D'
    else if (this.lado === 'E' && visE < 0.5 && visD > visE) this.lado = 'D'
    else if (this.lado === 'D' && visD < 0.5 && visE > visD) this.lado = 'E'
    return this.lado
  }

  private processarRepeticao(regra: RegraRepeticao, pontos: Ponto[], l: Lado, t: number) {
    const e = this.estado

    // Só muda de fase depois de alguns quadros seguidos iguais (filtra tremidas da detecção).
    const bruta = regra.fase(pontos, l)
    if (bruta === this.candidata) this.quadrosCandidata++
    else { this.candidata = bruta; this.quadrosCandidata = 1 }
    const anterior = e.fase
    if (this.quadrosCandidata >= this.quadrosConfirmacao) e.fase = bruta

    const emRepeticao = this.etapa === 'indo' || this.etapa === 'noAlvo'
    let avisoAtual: string | null = null
    if (emRepeticao) {
      const progresso = regra.progresso(pontos, l)
      if (progresso >= this.melhorProgresso) {
        this.melhorProgresso = progresso
        this.melhorQuadro = pontos
      }
      regra.checagens.forEach((c, i) => {
        this.errosSeguidos[i] = c.erro(pontos, l) ? this.errosSeguidos[i] + 1 : 0
        if (this.errosSeguidos[i] >= this.quadrosErro) {
          avisoAtual ??= c.mensagem
          this.erroDaRep ??= c.mensagem
        }
      })
    }
    e.aviso = avisoAtual

    if (e.fase === anterior) return
    switch (this.etapa) {
      case 'aguardando':
        if (e.fase === 'inicio') this.etapa = 'pronto'
        break
      case 'pronto':
        if (e.fase !== 'inicio') this.comecarRep(t, e.fase === 'alvo' ? 'noAlvo' : 'indo', regra, pontos, l)
        break
      case 'indo':
        if (e.fase === 'alvo') this.etapa = 'noAlvo'
        else if (e.fase === 'inicio') {
          if (this.melhorProgresso >= PROGRESSO_MINIMO_TENTATIVA) {
            this.rejeitar(regra.faltou(this.melhorQuadro ?? pontos, l), t)
          }
          this.etapa = 'pronto'
        }
        break
      case 'noAlvo':
        if (e.fase === 'inicio') {
          if (t - this.inicioRep < regra.duracaoMinimaMs) this.rejeitar(AVISO_RAPIDO, t)
          else if (this.erroDaRep) this.rejeitar(this.erroDaRep, t)
          else {
            e.corretas++
            e.ultimoEvento = { tipo: 'correta', t }
          }
          this.etapa = 'pronto'
        }
        break
    }
  }

  private comecarRep(t: number, etapa: Etapa, regra: RegraRepeticao, pontos: Ponto[], l: Lado) {
    this.etapa = etapa
    this.inicioRep = t
    this.melhorProgresso = regra.progresso(pontos, l)
    this.melhorQuadro = pontos
    this.erroDaRep = null
    this.errosSeguidos = regra.checagens.map(() => 0)
  }

  private rejeitar(motivo: string, t: number) {
    this.estado.rejeitadas++
    this.estado.ultimoEvento = { tipo: 'rejeitada', motivo, t }
  }
}
