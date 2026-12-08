/** Datas no formato AAAA-MM-DD, sempre no horário local do aparelho. */

export function formatarData(d: Date): string {
  const a = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${a}-${m}-${dia}`
}

export function hoje(): string {
  return formatarData(new Date())
}

export function paraDate(data: string): Date {
  const [a, m, d] = data.split('-').map(Number)
  return new Date(a, m - 1, d)
}

export function somarDias(data: string, dias: number): string {
  const d = paraDate(data)
  d.setDate(d.getDate() + dias)
  return formatarData(d)
}

/** Segunda-feira da semana da data. */
export function inicioDaSemana(data: string): string {
  const d = paraDate(data)
  const diaSemana = (d.getDay() + 6) % 7
  return somarDias(data, -diaSemana)
}

export function inicioDoMes(data: string): string {
  return `${data.slice(0, 7)}-01`
}

export function dataPorExtenso(data: string): string {
  return paraDate(data).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
}
