import type { Dificuldade, Exercicio } from './tipos'

/**
 * Os 13 exercícios sem aparelhos que a câmera consegue avaliar com clareza.
 * `iaDisponivel` marca os que já têm regras de avaliação prontas (ver src/pose/regras.ts);
 * só eles entram no sorteio do desafio do dia.
 */
export const EXERCICIOS: Exercicio[] = [
  {
    id: 'polichinelo', nome: 'Polichinelo', grupo: 'cardio', dificuldade: 'facil',
    medida: 'repeticoes', camera: 'frente', alvoBase: 30, iaDisponivel: true,
    criterios: ['Braços sobem acima da cabeça', 'Pernas abrem mais que a largura dos ombros', 'Volta à posição fechada a cada repetição'],
  },
  {
    id: 'joelho-alto', nome: 'Corrida parada com joelho alto', grupo: 'cardio', dificuldade: 'facil',
    medida: 'repeticoes', camera: 'frente', alvoBase: 40, iaDisponivel: false,
    criterios: ['Joelho sobe até a altura do quadril'],
  },
  {
    id: 'ponte-gluteo', nome: 'Ponte de glúteo', grupo: 'pernas', dificuldade: 'facil',
    medida: 'repeticoes', camera: 'lado', alvoBase: 15, iaDisponivel: false,
    criterios: ['Quadril sobe até alinhar com joelhos e ombros'],
  },
  {
    id: 'flexao-joelhos', nome: 'Flexão com joelhos apoiados', grupo: 'superiores', dificuldade: 'facil',
    medida: 'repeticoes', camera: 'lado', alvoBase: 12, iaDisponivel: false,
    criterios: ['Cotovelo chega a 90°', 'Tronco reto do joelho ao ombro'],
  },
  {
    id: 'abdominal', nome: 'Abdominal', grupo: 'abdomen', dificuldade: 'facil',
    medida: 'repeticoes', camera: 'lado', alvoBase: 15, iaDisponivel: false,
    criterios: ['Tronco sobe até o ângulo mínimo'],
  },
  {
    id: 'agachamento', nome: 'Agachamento', grupo: 'pernas', dificuldade: 'medio',
    medida: 'repeticoes', camera: 'lado', alvoBase: 15, iaDisponivel: true,
    criterios: ['Desce até a coxa ficar paralela ao chão', 'Tronco firme, sem inclinar demais para a frente', 'Sobe até estender as pernas'],
  },
  {
    id: 'afundo', nome: 'Afundo', grupo: 'pernas', dificuldade: 'medio',
    medida: 'repeticoes', camera: 'lado', alvoBase: 12, iaDisponivel: false,
    criterios: ['Os dois joelhos chegam a 90°'],
  },
  {
    id: 'flexao', nome: 'Flexão', grupo: 'superiores', dificuldade: 'medio',
    medida: 'repeticoes', camera: 'lado', alvoBase: 12, iaDisponivel: true,
    criterios: ['Cotovelo chega a 90°', 'Corpo alinhado, sem quadril caído ou empinado', 'Sobe até estender os braços'],
  },
  {
    id: 'prancha', nome: 'Prancha', grupo: 'abdomen', dificuldade: 'medio',
    medida: 'segundos', camera: 'lado', alvoBase: 40, iaDisponivel: true,
    criterios: ['Ombro, quadril e tornozelo em linha reta', 'Se o quadril cair ou subir, o tempo para'],
  },
  {
    id: 'prancha-lateral', nome: 'Prancha lateral', grupo: 'abdomen', dificuldade: 'medio',
    medida: 'segundos', camera: 'frente', alvoBase: 30, iaDisponivel: false,
    criterios: ['Corpo em linha reta'],
  },
  {
    id: 'cadeira-parede', nome: 'Cadeira na parede', grupo: 'pernas', dificuldade: 'medio',
    medida: 'segundos', camera: 'lado', alvoBase: 40, iaDisponivel: false,
    criterios: ['Joelho a 90°'],
  },
  {
    id: 'elevacao-pernas', nome: 'Elevação de pernas', grupo: 'abdomen', dificuldade: 'medio',
    medida: 'repeticoes', camera: 'lado', alvoBase: 12, iaDisponivel: false,
    criterios: ['Pernas sobem até 90°', 'Joelhos sem dobrar'],
  },
  {
    id: 'agachamento-salto', nome: 'Agachamento com salto', grupo: 'pernas', dificuldade: 'dificil',
    medida: 'repeticoes', camera: 'lado', alvoBase: 12, iaDisponivel: false,
    criterios: ['Agachamento completo', 'Pés saem do chão'],
  },
]

export function buscarExercicio(id: string): Exercicio {
  const e = EXERCICIOS.find((x) => x.id === id)
  if (!e) throw new Error(`Exercício desconhecido: ${id}`)
  return e
}

/** Aplica os níveis de dificuldade que o Eder alterou no painel. */
export function comDificuldades(ajustes: Record<string, Dificuldade>): Exercicio[] {
  return EXERCICIOS.map((e) => (ajustes[e.id] ? { ...e, dificuldade: ajustes[e.id] } : e))
}
