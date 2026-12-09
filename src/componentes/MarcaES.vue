<script setup lang="ts">
defineProps<{ tamanho?: 'pequeno' | 'grande' }>()
</script>

<template>
  <div class="flex items-center gap-1.5 font-semibold leading-none tracking-[-0.03em]" :class="tamanho === 'grande' ? 'text-5xl sm:text-6xl' : 'text-xl'">
    <span>Desafio</span>
    <span class="rounded-[0.22em] bg-destaque px-[0.18em] py-[0.08em] text-white">ES</span>
  </div>
</template>
