<script setup lang="ts">
/** A chama cresce com os dias seguidos de desafio completo. */
import { computed } from 'vue'
import { nivelDaChama, proximaMarca } from '../dominio/acompanhamento'

const props = defineProps<{ dias: number; melhor: number; completoHoje: boolean }>()

const nivel = computed(() => nivelDaChama(props.dias))
const escala = computed(() => ({ apagada: 0.55, faisca: 0.7, chama: 0.85, fogueira: 1, incendio: 1.12 })[nivel.value])
const falta = computed(() => proximaMarca(props.dias) - props.dias)

const titulo = computed(() => {
  if (props.dias === 0) return 'Chama apagada'
  return props.dias === 1 ? '1 dia seguido' : `${props.dias} dias seguidos`
})
const texto = computed(() => {
  if (props.dias === 0) return 'Complete o desafio de hoje para acender a chama.'
  if (!props.completoHoje) return 'Complete o desafio de hoje para manter a chama acesa.'
  return `Faltam ${falta.value} ${falta.value === 1 ? 'dia' : 'dias'} para a marca de ${proximaMarca(props.dias)}.`
})
</script>

<template>
  <section class="cartao flex items-center gap-4">
    <div class="grid size-20 shrink-0 place-items-center rounded-full" :class="dias > 0 ? 'bg-destaque/10' : 'bg-cinza'">
      <svg
        viewBox="0 0 64 80" class="h-14 w-12 origin-bottom" :class="dias > 0 && 'chama-viva'"
        :style="{ transform: `scale(${escala})` }" aria-hidden="true"
      >
        <path
          d="M32 2C36 18 54 26 54 50a22 22 0 0 1-44 0c0-10 5-17 10-22 1 8 5 12 9 13-3-14 1-28 3-39Z"
          :fill="dias > 0 ? '#ff7a45' : '#c7c7cc'"
        />
        <path
          d="M32 36c3 9 12 13 12 24a12 12 0 0 1-24 0c0-6 3-10 6-13 1 4 3 6 5 6-2-6-1-12 1-17Z"
          :fill="dias > 0 ? (nivel === 'fogueira' || nivel === 'incendio' ? '#ffd60a' : '#ffb340') : '#e5e5ea'"
        />
      </svg>
    </div>
    <div class="min-w-0 flex-1">
      <h2 class="text-2xl">{{ titulo }}</h2>
      <p class="text-apagado">{{ texto }}</p>
      <p v-if="melhor > 0" class="mt-1 text-sm text-apagado">Recorde: <span class="numero">{{ melhor }}</span> {{ melhor === 1 ? 'dia' : 'dias' }}</p>
    </div>
  </section>
</template>

<style scoped>
.chama-viva { animation: tremular 1.6s ease-in-out infinite alternate; }
@keyframes tremular {
  0% { rotate: -2deg; translate: 0 0; }
  50% { rotate: 1.5deg; }
  100% { rotate: -1deg; translate: 0 -1px; }
}
@media (prefers-reduced-motion: reduce) { .chama-viva { animation: none; } }
</style>
