import { somarDias } from '../dominio/datas'
import { buscarExercicio, comDificuldades } from '../dominio/exercicios'
import { alvoParaNivel, calcularPontos } from '../dominio/pontuacao'
import { sortearDesafio } from '../dominio/sorteio'
import type { Desafio, Exercicio, Resultado, Usuario } from '../dominio/tipos'
import type { Repositorio } from './repositorio'

/** Regras do Desafio ES por cima do repositório de dados. */
export class Servicos {
  repo: Repositorio

  constructor(repo: Repositorio) {
    this.repo = repo
  }

  async catalogo(): Promise<Exercicio[]> {
    const { dificuldades } = await this.repo.obterConfiguracao()
    return comDificuldades(dificuldades)
  }

  async exercicio(id: string): Promise<Exercicio> {
    return (await this.catalogo()).find((e) => e.id === id) ?? buscarExercicio(id)
  }

  /** O desafio de uma data: o que já foi sorteado (ou definido pelo Eder), ou um sorteio novo. */
  async desafioDoDia(data: string): Promise<Desafio> {
    const salvo = await this.repo.obterDesafio(data)
    if (salvo) return salvo
    const ontem = await this.repo.obterDesafio(somarDias(data, -1))
    const desafio: Desafio = {
      data,
      itens: sortearDesafio(data, await this.catalogo(), ontem?.itens.map((i) => i.exercicioId) ?? []),
      origem: 'sorteio',
      travado: false,
    }
    await this.repo.salvarDesafio(desafio)
    return desafio
  }

  /** O Eder pede outro sorteio para o dia (só se não estiver travado). */
  async sortearNovamente(data: string): Promise<Desafio> {
    const atual = await this.desafioDoDia(data)
    if (atual.travado) return atual
    const ontem = await this.repo.obterDesafio(somarDias(data, -1))
    const tentativa = Math.floor(Math.random() * 1e9)
    const novo: Desafio = {
      ...atual,
      itens: sortearDesafio(data, await this.catalogo(), ontem?.itens.map((i) => i.exercicioId) ?? [], tentativa),
      origem: 'eder',
    }
    await this.repo.salvarDesafio(novo)
    return novo
  }

  async trocarExercicio(data: string, posicao: number, exercicioId: string): Promise<Desafio> {
    const d = await this.desafioDoDia(data)
    d.itens[posicao] = { exercicioId }
    d.origem = 'eder'
    await this.repo.salvarDesafio(d)
    return d
  }

  async travar(data: string, travado: boolean): Promise<Desafio> {
    const d = await this.desafioDoDia(data)
    d.travado = travado
    await this.repo.salvarDesafio(d)
    return d
  }

  idResultado(usuarioId: string, data: string, exercicioId: string) {
    return `${usuarioId}:${data}:${exercicioId}`
  }

  async resultadoDe(usuarioId: string, data: string, exercicioId: string): Promise<Resultado | null> {
    const id = this.idResultado(usuarioId, data, exercicioId)
    return (await this.repo.listarResultados()).find((r) => r.id === id) ?? null
  }

  /**
   * Registra o resultado de um exercício. Cada exercício vale uma tentativa por dia:
   * se já existe resultado, o primeiro fica valendo.
   */
  async registrarResultado(
    usuario: Usuario, data: string, exercicioId: string, feitas: number, rejeitadas: number, desistiu: boolean,
  ): Promise<Resultado> {
    const existente = await this.resultadoDe(usuario.id, data, exercicioId)
    if (existente) return existente
    const exercicio = await this.exercicio(exercicioId)
    const alvo = alvoParaNivel(exercicio, usuario.nivel)
    const feitasLimitadas = Math.min(Math.floor(feitas), alvo)
    const resultado: Resultado = {
      id: this.idResultado(usuario.id, data, exercicioId),
      usuarioId: usuario.id,
      data,
      exercicioId,
      alvo,
      feitas: feitasLimitadas,
      rejeitadas,
      pontos: calcularPontos(exercicio.dificuldade, alvo, feitasLimitadas, desistiu),
      desistiu,
      registradoEm: new Date().toISOString(),
    }
    await this.repo.salvarResultado(resultado)
    return resultado
  }
}
