<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { History, House, LayoutDashboard, LogOut, Trophy } from 'lucide-vue-next'
import MarcaES from './componentes/MarcaES.vue'
import { sair, usuarioAtual } from './dados/estado'
import { router } from './rotas'

const rota = useRoute()
const usuario = usuarioAtual
const mostrarNavegacao = computed(() => !!usuario.value && !rota.meta.publica && !rota.meta.foco)

const itens = computed(() => [
  { nome: 'inicio', rotulo: 'Desafio', icone: House },
  { nome: 'ranking', rotulo: 'Ranking', icone: Trophy },
  { nome: 'historico', rotulo: 'Histórico', icone: History },
  ...(usuario.value?.papel === 'admin' ? [{ nome: 'painel', rotulo: 'Painel', icone: LayoutDashboard }] : []),
])

function encerrar() {
  sair()
  router.push({ name: 'entrar' })
}
</script>

<template>
  <div class="mx-auto flex min-h-dvh max-w-3xl flex-col">
    <header
      v-if="mostrarNavegacao"
      class="sticky top-0 z-20 flex items-center justify-between border-b border-black/5 bg-fundo/75 px-4 pb-2.5 pt-[max(10px,env(safe-area-inset-top))] backdrop-blur-xl backdrop-saturate-150"
    >
      <MarcaES tamanho="pequeno" />
      <div class="flex items-center gap-3">
        <span class="hidden text-sm text-apagado sm:inline">{{ usuario?.nome }}</span>
        <button class="botao botao-secundario !min-h-10 !px-3" title="Sair" @click="encerrar">
          <LogOut :size="18" />
          <span class="sr-only sm:not-sr-only">Sair</span>
        </button>
      </div>
    </header>

    <main class="flex-1 px-4 pb-28 pt-6 sm:px-6" :class="{ '!pb-8': !mostrarNavegacao }">
      <RouterView v-slot="{ Component }">
        <Transition name="tela" mode="out-in">
          <component :is="Component" v-if="usuario || rota.meta.publica" :key="rota.path" />
        </Transition>
      </RouterView>
    </main>

    <nav
      v-if="mostrarNavegacao"
      class="fixed inset-x-0 bottom-0 z-20 border-t border-black/5 bg-superficie/75 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150"
      aria-label="Navegação principal"
    >
      <div class="mx-auto flex max-w-3xl">
        <RouterLink
          v-for="item in itens"
          :key="item.nome"
          :to="{ name: item.nome }"
          class="flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium text-apagado transition"
          active-class="!text-destaque"
          exact-active-class="!text-destaque"
        >
          <component :is="item.icone" :size="22" />
          {{ item.rotulo }}
        </RouterLink>
      </div>
    </nav>
  </div>
</template>

<style>
.tela-enter-active, .tela-leave-active { transition: opacity 160ms ease, transform 160ms ease; }
.tela-enter-from { opacity: 0; transform: translateY(8px); }
.tela-leave-to { opacity: 0; }
</style>
