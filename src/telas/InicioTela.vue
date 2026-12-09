<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Check, ChevronRight, HeartHandshake, Lock, MessageSquareQuote, Timer, Trophy, X } from 'lucide-vue-next'
import AnelProgresso from '../componentes/AnelProgresso.vue'
import ChamaSequencia from '../componentes/ChamaSequencia.vue'
import { diasSemTreinar, melhorSequencia, precisaDeAviso } from '../dominio/acompanhamento'
import { hoje, servicos, usuarioAtual } from '../dados/estado'
import { dataPorExtenso, inicioDaSemana } from '../dominio/datas'
import { alvoParaNivel, calcularPontos } from '../dominio/pontuacao'
import { desafioCompleto, montarRanking, sequenciaDeDias } from '../dominio/ranking'
import type { Desafio, Exercicio, Resultado } from '../dominio/tipos'
import { NOME_DIFICULDADE, NOME_GRUPO, NOME_NIVEL } from '../dominio/tipos'

const usuario = usuarioAtual
const data = hoje()
const desafio = ref<Desafio | null>(null)
const catalogo = ref<Exercicio[]>([])
const resultados = ref<Resultado[]>([])
const posicaoSemana = ref<number | null>(null)
const pontosSemana = ref(0)
const sequencia = ref(0)
const recorde = ref(0)
const completoHoje = ref(false)
const diasParado = ref<number | null>(null)
const mostrarAviso = ref(false)
const recado = ref('')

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
  recorde.value = melhorSequencia(desafios, res, u.id, data)
  completoHoje.value = desafioCompleto(d, res, u.id)
  diasParado.value = diasSemTreinar(res, u.id, data)
  mostrarAviso.value = u.papel === 'aluno' && precisaDeAviso(res, u.id, data)
  const cfg = await servicos.repo.obterConfiguracao()
  recado.value = cfg.recado?.semana === inicioDaSemana(data) ? cfg.recado.texto.trim() : ''
  // Posição na turma: só entre alunos do mesmo nível.
  const turma = usuarios.filter((x) => x.papel === 'aluno' && !x.pendente && x.nivel === u.nivel)
  const linha = montarRanking(turma, res, desafios, 'semana', data).find((l) => l.usuario.id === u.id)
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
    <section class="bloco-escuro relative overflow-hidden px-6 pb-8 pt-9 text-center sm:px-10 sm:pt-12">
      <p class="text-sm text-white/60 first-letter:uppercase">{{ dataPorExtenso(data) }}</p>
      <h1 class="mt-2 text-5xl sm:text-6xl">Desafio do dia</h1>
      <p class="mt-3 text-xl text-white/80 sm:text-2xl">
        {{ itens.length }} exercícios. Até <span class="numero">{{ maximoHoje }}</span> pontos.
      </p>
      <p class="mt-1 text-sm text-white/60">Metas do nível {{ NOME_NIVEL[usuario!.nivel] }}</p>
      <div class="mt-7 grid justify-items-center gap-5">
        <AnelProgresso :valor="feitosHoje" :maximo="itens.length" :tamanho="96" :espessura="7" cor="var(--color-destaque-claro)" trilho="rgba(255,255,255,0.14)">
          <span class="numero text-2xl font-semibold">{{ feitosHoje }}/{{ itens.length }}</span>
        </AnelProgresso>
        <RouterLink v-if="proximo" :to="{ name: 'exercicio', params: { id: proximo.exercicio.id } }" class="botao bg-destaque-claro px-7 text-escuro hover:bg-[#ff9466]">
          {{ feitosHoje === 0 ? 'Começar desafio' : 'Continuar' }} <ChevronRight :size="18" />
        </RouterLink>
        <p v-else class="text-lg font-medium">Desafio de hoje encerrado. Volte amanhã.</p>
      </div>
    </section>

    <section v-if="mostrarAviso" class="cartao flex animate-surgir gap-3 bg-destaque/10" role="status">
      <HeartHandshake :size="28" class="shrink-0 text-destaque" />
      <div>
        <h2 class="text-xl">Sentimos sua falta</h2>
        <p class="text-apagado">
          Faz {{ diasParado }} dias que você não treina. Que tal voltar hoje? Mesmo um exercício já conta.
        </p>
      </div>
    </section>

    <section v-if="recado" class="cartao grid gap-2">
      <p class="flex items-center gap-2 text-sm font-medium text-apagado">
        <MessageSquareQuote :size="18" class="text-destaque" /> Recado do Eder para esta semana
      </p>
      <p class="whitespace-pre-line text-lg leading-snug">{{ recado }}</p>
    </section>

    <section class="grid grid-cols-2 gap-3">
      <div class="cartao !p-4 text-center">
        <p class="numero text-3xl font-semibold">{{ pontosHoje }}</p>
        <p class="text-xs text-apagado">pontos hoje</p>
      </div>
      <RouterLink :to="{ name: 'ranking' }" class="cartao !p-4 text-center transition hover:shadow-[0_6px_24px_rgba(0,0,0,0.07)]">
        <p class="numero flex items-center justify-center gap-1 text-3xl font-semibold">
          <Trophy :size="20" class="text-ouro" />{{ posicaoSemana ? `${posicaoSemana}º` : '–' }}
        </p>
        <p class="text-xs text-apagado">na turma · <span class="numero">{{ pontosSemana }}</span> pts na semana</p>
      </RouterLink>
    </section>

    <ChamaSequencia :dias="sequencia" :melhor="recorde" :completo-hoje="completoHoje" />

    <section class="grid gap-3">
      <div class="flex items-baseline justify-between">
        <h2 class="text-2xl font-semibold">Etapas</h2>
        <span v-if="desafio.travado" class="etiqueta bg-cinza text-apagado"><Lock :size="12" /> definido pelo Eder</span>
      </div>
      <p v-if="itens.length === 0" class="cartao text-apagado">O desafio de hoje ainda não tem exercícios. Fale com o Eder.</p>
      <component
        :is="item.resultado ? 'div' : 'RouterLink'"
        v-for="(item, i) in itens"
        :key="item.exercicio.id"
        :to="item.resultado ? undefined : { name: 'exercicio', params: { id: item.exercicio.id } }"
        class="cartao flex animate-surgir items-center gap-4 transition"
        :class="!item.resultado && 'hover:shadow-[0_6px_24px_rgba(0,0,0,0.07)]'"
        :style="{ animationDelay: `${i * 60}ms` }"
      >
        <div
          class="grid size-11 shrink-0 place-items-center rounded-full text-lg font-semibold"
          :class="
            !item.resultado ? 'bg-cinza text-apagado'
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
          <p class="text-sm text-apagado">
            {{ NOME_GRUPO[item.exercicio.grupo] }} · {{ NOME_DIFICULDADE[item.exercicio.dificuldade] }}
            · <span class="numero whitespace-nowrap"><Timer v-if="item.exercicio.medida === 'segundos'" :size="12" class="inline" /> {{ unidade(item.exercicio, item.alvo) }}</span>
          </p>
        </div>
        <div class="text-right">
          <template v-if="item.resultado">
            <p class="numero text-2xl font-semibold" :class="item.resultado.pontos < 0 ? 'text-falha' : 'text-acerto'">
              {{ item.resultado.pontos > 0 ? '+' : '' }}{{ item.resultado.pontos }}
            </p>
            <p class="numero text-xs text-apagado">{{ item.resultado.feitas }}/{{ item.resultado.alvo }}</p>
          </template>
          <template v-else>
            <p class="numero text-2xl font-semibold text-apagado">{{ item.valor }}</p>
            <p class="text-xs text-apagado">pontos</p>
          </template>
        </div>
      </component>
    </section>

    <p class="text-center text-xs text-apagado">
      Parar no meio de um exercício tira 1 ponto. Só contam as repetições feitas do jeito certo.
    </p>
  </div>
</template>
