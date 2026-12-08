<script setup lang="ts">
defineProps<{ tamanho?: 'pequeno' | 'grande' }>()
</script>

<template>
  <div class="flex items-center gap-2 font-titulo font-extrabold uppercase leading-none" :class="tamanho === 'grande' ? 'text-5xl sm:text-6xl' : 'text-2xl'">
    <span class="tracking-wide">Desafio</span>
    <span
      class="rounded-lg bg-brasa text-carvao"
      :class="tamanho === 'grande' ? 'px-3 py-1.5 -rotate-3' : 'px-1.5 py-0.5 -rotate-3'"
    >ES</span>
  </div>
</template>
