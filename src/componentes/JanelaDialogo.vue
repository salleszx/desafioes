<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

defineProps<{ titulo: string }>()
const emit = defineEmits<{ fechar: [] }>()
const caixa = ref<HTMLElement | null>(null)

function tecla(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('fechar')
}
onMounted(() => {
  document.addEventListener('keydown', tecla)
  caixa.value?.querySelector<HTMLElement>('button, input, select')?.focus()
})
onUnmounted(() => document.removeEventListener('keydown', tecla))
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-50 grid place-items-end bg-black/70 p-3 backdrop-blur-sm sm:place-items-center" @click.self="emit('fechar')">
      <div ref="caixa" role="dialog" aria-modal="true" :aria-label="titulo" class="cartao w-full max-w-md animate-surgir !p-6 shadow-2xl">
        <h2 class="mb-2 text-3xl font-bold">{{ titulo }}</h2>
        <slot />
      </div>
    </div>
  </Teleport>
</template>
