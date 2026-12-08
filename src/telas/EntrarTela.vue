<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Camera, Crown, Mail, Trophy } from 'lucide-vue-next'
import MarcaES from '../componentes/MarcaES.vue'
import { entrar, servicos } from '../dados/estado'
import type { Usuario } from '../dominio/tipos'
import { NOME_NIVEL } from '../dominio/tipos'

const router = useRouter()
const usuarios = ref<Usuario[]>([])
const email = ref('')
const senha = ref('')
const aviso = ref('')

onMounted(async () => {
  usuarios.value = (await servicos.repo.listarUsuarios()).sort((a, b) =>
    a.papel === b.papel ? a.nome.localeCompare(b.nome, 'pt-BR') : a.papel === 'admin' ? -1 : 1,
  )
})

async function entrarComo(u: Usuario) {
  await entrar(u)
  router.push({ name: u.papel === 'admin' ? 'painel' : 'inicio' })
}

/** Na demonstração, o e-mail precisa ter sido convidado pelo Eder; a senha ainda não é conferida. */
async function entrarComEmail() {
  const u = usuarios.value.find((x) => x.email.toLowerCase() === email.value.trim().toLowerCase())
  if (!u) {
    aviso.value = 'Esse e-mail não foi convidado. Peça o convite ao Eder.'
    return
  }
  await entrarComo(u)
}
</script>

<template>
  <div class="mx-auto grid max-w-md gap-8 pt-[max(24px,env(safe-area-inset-top))]">
    <section class="relative overflow-hidden rounded-3xl border border-linha bg-grafite px-6 pb-8 pt-10">
      <div class="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-brasa/25 blur-3xl" />
      <div class="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full bg-brasa/10 blur-3xl" />
      <MarcaES tamanho="grande" />
      <p class="mt-5 max-w-xs text-lg text-gelo/90">
        Um desafio novo todo dia. A câmera confere cada repetição. Quem treina certo sobe no ranking.
      </p>
      <ul class="mt-6 grid gap-2 text-sm text-nevoa">
        <li class="flex items-center gap-2"><Camera :size="16" class="text-brasa" /> A IA roda no seu celular, o vídeo não sai dele</li>
        <li class="flex items-center gap-2"><Trophy :size="16" class="text-brasa" /> Pontos por dificuldade e ranking entre os alunos</li>
      </ul>
    </section>

    <form class="cartao grid gap-4" @submit.prevent="entrarComEmail">
      <h1 class="text-3xl font-bold">Entrar</h1>
      <div>
        <label class="rotulo" for="email">E-mail</label>
        <input id="email" v-model="email" class="campo" type="email" autocomplete="email" placeholder="seu@email.com" required />
      </div>
      <div>
        <label class="rotulo" for="senha">Senha</label>
        <input id="senha" v-model="senha" class="campo" type="password" autocomplete="current-password" placeholder="••••••••" />
      </div>
      <p v-if="aviso" class="animate-tremer text-sm text-falha" role="alert">{{ aviso }}</p>
      <button class="botao botao-principal" type="submit"><Mail :size="18" /> Entrar com e-mail</button>
      <button class="botao botao-secundario" type="button" disabled title="Chega com o Firebase">
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        Entrar com Google
      </button>
      <p class="text-xs text-nevoa">Só entra quem foi convidado pelo Eder. O login de verdade (senha e Google) chega com o Firebase.</p>
    </form>

    <section class="grid gap-3">
      <div>
        <h2 class="text-2xl font-bold">Modo demonstração</h2>
        <p class="text-sm text-nevoa">Entre como uma das pessoas de exemplo para testar o site.</p>
      </div>
      <div class="grid gap-2">
        <button
          v-for="u in usuarios"
          :key="u.id"
          class="cartao flex items-center justify-between !py-3 text-left transition hover:border-brasa/60"
          @click="entrarComo(u)"
        >
          <span class="flex items-center gap-3">
            <span class="grid size-10 place-items-center rounded-full font-titulo text-lg font-bold" :class="u.papel === 'admin' ? 'bg-brasa text-carvao' : 'bg-chumbo'">
              {{ u.nome[0] }}
            </span>
            <span>
              <span class="block font-semibold">{{ u.nome }}</span>
              <span class="text-sm text-nevoa">{{ u.papel === 'admin' ? 'Personal, administrador' : NOME_NIVEL[u.nivel] }}</span>
            </span>
          </span>
          <Crown v-if="u.papel === 'admin'" :size="18" class="text-ouro" />
        </button>
      </div>
    </section>
  </div>
</template>
