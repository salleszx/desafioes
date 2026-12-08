<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Check, X } from 'lucide-vue-next'
import { servicos, usuarioAtual } from '../dados/estado'
import { dataPorExtenso } from '../dominio/datas'
import { buscarExercicio } from '../dominio/exercicios'
import { desafioCompleto } from '../dominio/ranking'
import type { Desafio, Resultado } from '../dominio/tipos'

const resultados = ref<Resultado[]>([])
const desafios = ref<Desafio[]>([])
const carregado = ref(false)

onMounted(async () => {
  const id = usuarioAtual.value!.id
  resultados.value = (await servicos.repo.listarResultados()).filter((r) => r.usuarioId === id)
  desafios.value = await servicos.repo.listarDesafios()
  carregado.value = true
})

const dias = computed(() => {
  const datas = [...new Set(resultados.value.map((r) => r.data))].sort().reverse()
  return datas.map((data) => {
    const doDia = resultados.value.filter((r) => r.data === data)
    const desafio = desafios.value.find((d) => d.data === data)
    return {
      data,
      resultados: doDia,
      pontos: doDia.reduce((s, r) => s + r.pontos, 0),
      completo: desafio ? desafioCompleto(desafio, resultados.value, usuarioAtual.value!.id) : false,
    }
  })
})
const total = computed(() => resultados.value.reduce((s, r) => s + r.pontos, 0))
</script>

<template>
  <div v-if="carregado" class="grid gap-5">
    <header class="flex items-end justify-between">
      <h1 class="text-5xl font-extrabold">Histórico</h1>
      <p class="text-right">
        <span class="numero block font-titulo text-4xl font-extrabold text-brasa">{{ total }}</span>
        <span class="text-xs text-nevoa">pontos no total</span>
      </p>
    </header>

    <p v-if="!dias.length" class="cartao text-nevoa">Você ainda não fez nenhum desafio. O de hoje está esperando!</p>

    <section v-for="dia in dias" :key="dia.data" class="cartao grid gap-3">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-xl font-bold first-letter:uppercase">{{ dataPorExtenso(dia.data) }}</h2>
        <span class="numero font-titulo text-2xl font-bold">{{ dia.pontos }} pts</span>
      </div>
      <span v-if="dia.completo" class="etiqueta w-fit bg-acerto/15 text-acerto"><Check :size="12" /> Desafio completo</span>
      <ul class="grid gap-1.5">
        <li v-for="r in dia.resultados" :key="r.id" class="flex items-center gap-2 text-sm">
          <Check v-if="!r.desistiu" :size="16" class="shrink-0 text-acerto" />
          <X v-else :size="16" class="shrink-0 text-falha" />
          <span class="flex-1">{{ buscarExercicio(r.exercicioId).nome }}</span>
          <span class="numero text-nevoa">{{ r.feitas }}/{{ r.alvo }}</span>
          <span class="numero w-12 text-right font-semibold" :class="r.pontos < 0 && 'text-falha'">{{ r.pontos }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>
