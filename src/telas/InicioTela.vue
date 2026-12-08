<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Check, ChevronRight, Flame, Lock, Timer, Trophy, X } from 'lucide-vue-next'
import AnelProgresso from '../componentes/AnelProgresso.vue'
import { hoje, servicos, usuarioAtual } from '../dados/estado'
import { dataPorExtenso } from '../dominio/datas'
import { alvoParaNivel, calcularPontos } from '../dominio/pontuacao'
import { montarRanking, sequenciaDeDias } from '../dominio/ranking'
import type { Desafio, Exercicio, Resultado } from '../dominio/tipos'
import { NOME_DIFICULDADE, NOME_GRUPO } from '../dominio/tipos'

const usuario = usuarioAtual
const data = hoje()
const desafio = ref<Desafio | null>(null)
const catalogo = ref<Exercicio[]>([])
const resultados = ref<Resultado[]>([])
const posicaoSemana = ref<number | null>(null)
const pontosSemana = ref(0)
const sequencia = ref(0)

onMounted(async () => {
  const u = usuario.value!
  const [d, cat, res, desafios, usuarios] = await Promise.all([
    servicos.desafioDoDia(data),
    servicos.catalogo(),
    servicos.repo.listarResultados(),
    servicos.repo.listarDesafios(),
    servicos.repo.listarUsuarios(),
  ])
  desafio.value = d
  catalogo.value = cat
  resultados.value = res.filter((r) => r.usuarioId === u.id)
  sequencia.value = sequenciaDeDias(desafios, res, u.id, data)
  const linha = montarRanking(usuarios.filter((x) => x.papel === 'aluno'), res, desafios, 'semana', data).find((l) => l.usuario.id === u.id)
  posicaoSemana.value = linha?.posicao ?? null
  pontosSemana.value = linha?.pontos ?? resultados.value.filter((r) => r.data >= data).reduce((s, r) => s + r.pontos, 0)
})

const itens = computed(() =>
  (desafio.value?.itens ?? []).map((item) => {
    const exercicio = catalogo.value.find((e) => e.id === item.exercicioId)!
    const resultado = resultados.value.find((r) => r.data === data && r.exercicioId === item.exercicioId) ?? null
    const alvo = alvoParaNivel(exercicio, usuario.value!.nivel)
    return { exercicio, resultado, alvo, valor: calcularPontos(exercicio.dificuldade, alvo, alvo, false) }
  }),
)
const feitosHoje = computed(() => itens.value.filter((i) => i.resultado).length)
const pontosHoje = computed(() => itens.value.reduce((s, i) => s + (i.resultado?.pontos ?? 0), 0))
const maximoHoje = computed(() => itens.value.reduce((s, i) => s + i.valor, 0))
const proximo = computed(() => itens.value.find((i) => !i.resultado))

function unidade(e: Exercicio, n: number) {
  return e.medida === 'segundos' ? `${n} s` : `${n} rep.`
}
</script>

<template>
  <div v-if="desafio" class="grid gap-5">
    <section class="relative overflow-hidden rounded-3xl bg-brasa p-5 text-carvao sm:p-7">
      <div class="pointer-events-none absolute -right-10 -top-12 font-titulo text-[180px] font-extrabold leading-none text-carvao/10 select-none">ES</div>
      <p class="text-sm font-semibold opacity-80 first-letter:uppercase">{{ dataPorExtenso(data) }}</p>
      <h1 class="mt-1 text-4xl font-extrabold sm:text-5xl">Desafio do dia</h1>
      <p class="mt-1 font-medium">
        {{ itens.length }} exercícios · vale até <span class="numero">{{ maximoHoje }}</span> pontos
      </p>
      <div class="mt-5 flex items-center gap-4">
        <AnelProgresso :valor="feitosHoje" :maximo="itens.length" :tamanho="76" :espessura="8" cor="var(--color-carvao)">
          <span class="numero font-titulo text-2xl font-extrabold">{{ feitosHoje }}/{{ itens.length }}</span>
        </AnelProgresso>
        <RouterLink
          v-if="proximo"
          :to="{ name: 'exercicio', params: { id: proximo.exercicio.id } }"
          class="botao flex-1 bg-carvao text-gelo hover:bg-grafite sm:flex-none"
        >
          {{ feitosHoje === 0 ? 'Começar desafio' : 'Continuar' }} <ChevronRight :size="18" />
        </RouterLink>
        <p v-else class="text-lg font-bold">Desafio de hoje encerrado. Volte amanhã!</p>
      </div>
    </section>

    <section class="grid grid-cols-3 gap-3">
      <div class="cartao !p-3 text-center">
        <p class="numero font-titulo text-3xl font-bold">{{ pontosHoje }}</p>
        <p class="text-xs text-nevoa">pontos hoje</p>
      </div>
      <RouterLink :to="{ name: 'ranking' }" class="cartao !p-3 text-center transition hover:border-brasa/60">
        <p class="numero flex items-center justify-center gap-1 font-titulo text-3xl font-bold">
          <Trophy :size="20" class="text-ouro" />{{ posicaoSemana ? `${posicaoSemana}º` : '–' }}
        </p>
        <p class="text-xs text-nevoa"><span class="numero">{{ pontosSemana }}</span> pts na semana</p>
      </RouterLink>
      <div class="cartao !p-3 text-center">
        <p class="numero flex items-center justify-center gap-1 font-titulo text-3xl font-bold">
          <Flame :size="20" class="text-brasa" />{{ sequencia }}
        </p>
        <p class="text-xs text-nevoa">dias seguidos</p>
      </div>
    </section>

    <section class="grid gap-3">
      <div class="flex items-baseline justify-between">
        <h2 class="text-2xl font-bold">Etapas</h2>
        <span v-if="desafio.travado" class="etiqueta bg-chumbo text-nevoa"><Lock :size="12" /> definido pelo Eder</span>
      </div>
      <p v-if="itens.length === 0" class="cartao text-nevoa">O desafio de hoje ainda não tem exercícios. Fale com o Eder.</p>
      <component
        :is="item.resultado ? 'div' : 'RouterLink'"
        v-for="(item, i) in itens"
        :key="item.exercicio.id"
        :to="item.resultado ? undefined : { name: 'exercicio', params: { id: item.exercicio.id } }"
        class="cartao flex animate-surgir items-center gap-4 transition"
        :class="!item.resultado && 'hover:border-brasa/60'"
        :style="{ animationDelay: `${i * 60}ms` }"
      >
        <div
          class="grid size-12 shrink-0 place-items-center rounded-xl font-titulo text-xl font-bold"
          :class="
            !item.resultado ? 'bg-chumbo text-nevoa'
            : item.resultado.desistiu ? 'bg-falha/15 text-falha'
            : 'bg-acerto/15 text-acerto'
          "
        >
          <Check v-if="item.resultado && !item.resultado.desistiu" :size="24" />
          <X v-else-if="item.resultado" :size="24" />
          <span v-else>{{ i + 1 }}</span>
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-lg font-semibold">{{ item.exercicio.nome }}</p>
          <p class="text-sm text-nevoa">
            {{ NOME_GRUPO[item.exercicio.grupo] }} · {{ NOME_DIFICULDADE[item.exercicio.dificuldade] }}
            · <span class="numero whitespace-nowrap"><Timer v-if="item.exercicio.medida === 'segundos'" :size="12" class="inline" /> {{ unidade(item.exercicio, item.alvo) }}</span>
          </p>
        </div>
        <div class="text-right">
          <template v-if="item.resultado">
            <p class="numero font-titulo text-2xl font-bold" :class="item.resultado.pontos < 0 ? 'text-falha' : 'text-acerto'">
              {{ item.resultado.pontos > 0 ? '+' : '' }}{{ item.resultado.pontos }}
            </p>
            <p class="numero text-xs text-nevoa">{{ item.resultado.feitas }}/{{ item.resultado.alvo }}</p>
          </template>
          <template v-else>
            <p class="numero font-titulo text-2xl font-bold text-nevoa">{{ item.valor }}</p>
            <p class="text-xs text-nevoa">pontos</p>
          </template>
        </div>
      </component>
    </section>

    <p class="text-center text-xs text-nevoa">
      Parar no meio de um exercício tira 1 ponto. Só contam as repetições feitas do jeito certo.
    </p>
  </div>
</template>
