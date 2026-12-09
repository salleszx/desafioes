<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ valor: number; maximo: number; tamanho?: number; espessura?: number; cor?: string; trilho?: string }>(), {
  tamanho: 64,
  espessura: 7,
  cor: 'var(--color-destaque)',
  trilho: 'var(--color-cinza)',
})

const raio = computed(() => (props.tamanho - props.espessura) / 2)
const circunferencia = computed(() => 2 * Math.PI * raio.value)
const fracao = computed(() => (props.maximo > 0 ? Math.min(Math.max(props.valor / props.maximo, 0), 1) : 0))
</script>

<template>
  <div class="relative inline-grid place-items-center" :style="{ width: `${tamanho}px`, height: `${tamanho}px` }">
    <svg :width="tamanho" :height="tamanho" class="-rotate-90" aria-hidden="true">
      <circle :cx="tamanho / 2" :cy="tamanho / 2" :r="raio" fill="none" :stroke="trilho" :stroke-width="espessura" />
      <circle
        :cx="tamanho / 2" :cy="tamanho / 2" :r="raio" fill="none" :stroke="cor" :stroke-width="espessura" stroke-linecap="round"
        :stroke-dasharray="circunferencia" :stroke-dashoffset="circunferencia * (1 - fracao)"
        style="transition: stroke-dashoffset 400ms ease"
      />
    </svg>
    <div class="absolute inset-0 grid place-items-center">
      <slot />
    </div>
  </div>
</template>
