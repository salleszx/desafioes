<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Crown, Gift } from 'lucide-vue-next'
import { hoje, servicos, usuarioAtual } from '../dados/estado'
import { montarRanking, nomePublico, type LinhaRanking, type Periodo } from '../dominio/ranking'
import type { Desafio, Resultado, Usuario } from '../dominio/tipos'

const periodo = ref<Periodo>('semana')
const alunos = ref<Usuario[]>([])
const resultados = ref<Resultado[]>([])
const desafios = ref<Desafio[]>([])
const premios = ref('')
const carregado = ref(false)

onMounted(async () => {
  const [us, rs, ds, cfg] = await Promise.all([
    servicos.repo.listarUsuarios(), servicos.repo.listarResultados(), servicos.repo.listarDesafios(), servicos.repo.obterConfiguracao(),
  ])
  alunos.value = us.filter((u) => u.papel === 'aluno' && !u.pendente)
  resultados.value = rs
  desafios.value = ds
  premios.value = cfg.premios
  carregado.value = true
})

const linhas = computed<LinhaRanking[]>(() => montarRanking(alunos.value, resultados.value, desafios.value, periodo.value, hoje()))
const podio = computed(() => linhas.value.slice(0, 3))
const ordemPodio = computed(() => [podio.value[1], podio.value[0], podio.value[2]].filter(Boolean))
const souEu = (l: LinhaRanking) => l.usuario.id === usuarioAtual.value?.id
const corPosicao = (p: number) => (p === 1 ? 'bg-ouro' : p === 2 ? 'bg-prata' : 'bg-bronze')
const alturaPodio = (p: number) => (p === 1 ? 'h-28' : p === 2 ? 'h-20' : 'h-14')

const periodos: { id: Periodo; rotulo: string }[] = [
  { id: 'semana', rotulo: 'Semana' },
  { id: 'mes', rotulo: 'Mês' },
  { id: 'geral', rotulo: 'Geral' },
]
</script>

<template>
  <div v-if="carregado" class="grid gap-5">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <h1 class="text-5xl font-extrabold">Ranking</h1>
      <div class="flex rounded-xl border border-linha bg-grafite p-1" role="tablist">
        <button
          v-for="p in periodos"
          :key="p.id"
          role="tab"
          :aria-selected="periodo === p.id"
          class="min-h-10 rounded-lg px-4 text-sm font-semibold transition"
          :class="periodo === p.id ? 'bg-brasa text-carvao' : 'text-nevoa hover:text-gelo'"
          @click="periodo = p.id"
        >{{ p.rotulo }}</button>
      </div>
    </header>

    <section v-if="premios.trim()" class="cartao flex gap-3 border-ouro/40 bg-ouro/5">
      <Gift :size="24" class="shrink-0 text-ouro" />
      <div>
        <h2 class="text-xl font-bold text-ouro">Prêmios</h2>
        <p class="whitespace-pre-line">{{ premios }}</p>
      </div>
    </section>

    <section v-if="podio.length" class="grid grid-cols-3 items-end gap-3 pt-4">
      <div v-for="l in ordemPodio" :key="l.usuario.id" class="grid animate-surgir justify-items-center gap-2 text-center">
        <Crown v-if="l.posicao === 1" :size="26" class="text-ouro" />
        <span
          class="grid size-14 place-items-center rounded-full font-titulo text-2xl font-extrabold text-carvao"
          :class="[corPosicao(l.posicao), souEu(l) && 'ring-4 ring-brasa ring-offset-2 ring-offset-carvao']"
        >{{ nomePublico(l.usuario)[0] }}</span>
        <p class="w-full truncate font-semibold">{{ nomePublico(l.usuario) }}</p>
        <div class="grid w-full place-items-center rounded-t-xl bg-grafite pt-2" :class="alturaPodio(l.posicao)">
          <span class="font-titulo text-3xl font-extrabold">{{ l.posicao }}º</span>
          <span class="numero text-xs text-nevoa">{{ l.pontos }} pts</span>
        </div>
      </div>
    </section>

    <ol class="grid gap-2">
      <li
        v-for="l in linhas"
        :key="l.usuario.id"
        class="cartao flex items-center gap-3 !py-3"
        :class="souEu(l) && '!border-brasa bg-brasa/5'"
      >
        <span class="numero w-8 text-center font-titulo text-2xl font-bold text-nevoa">{{ l.posicao }}º</span>
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold">{{ nomePublico(l.usuario) }} <span v-if="souEu(l)" class="text-sm text-brasa">(você)</span></p>
          <p class="text-xs text-nevoa">{{ l.desafiosCompletos }} {{ l.desafiosCompletos === 1 ? 'desafio completo' : 'desafios completos' }}</p>
        </div>
        <span class="numero font-titulo text-2xl font-bold">{{ l.pontos }}</span>
      </li>
    </ol>
    <p v-if="!linhas.length" class="cartao text-nevoa">Nenhum aluno no ranking ainda.</p>
  </div>
</template>
