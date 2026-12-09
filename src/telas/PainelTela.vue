<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { BellRing, Check, Lock, LockOpen, Mail, MessageSquareQuote, RotateCcw, Shuffle, Trash2, UserPlus } from 'lucide-vue-next'
import JanelaDialogo from '../componentes/JanelaDialogo.vue'
import { hoje, recomecarDemonstracao, servicos, usuarioAtual } from '../dados/estado'
import { DIAS_PARA_AVISO, diasSemTreinar, ultimoTreino } from '../dominio/acompanhamento'
import { dataPorExtenso, inicioDaSemana } from '../dominio/datas'
import { VALOR_COMPLETO } from '../dominio/pontuacao'
import { desafioCompleto, nomePublico } from '../dominio/ranking'
import type { Desafio, Dificuldade, Exercicio, Nivel, Resultado, Usuario } from '../dominio/tipos'
import { NOME_DIFICULDADE, NOME_GRUPO, NOME_NIVEL } from '../dominio/tipos'

const data = hoje()
const desafio = ref<Desafio | null>(null)
const catalogo = ref<Exercicio[]>([])
const usuarios = ref<Usuario[]>([])
const resultados = ref<Resultado[]>([])
const dificuldades = ref<Record<string, Dificuldade>>({})
const premios = ref('')
const premiosSalvos = ref(false)
const recado = ref('')
const recadoSalvo = ref(false)
const novo = ref({ nome: '', email: '', nivel: 'intermediario' as Nivel })
const avisoConvite = ref('')
const removendo = ref<Usuario | null>(null)
const confirmandoReinicio = ref(false)

async function carregar() {
  const [d, cat, us, rs, cfg] = await Promise.all([
    servicos.desafioDoDia(data), servicos.catalogo(), servicos.repo.listarUsuarios(), servicos.repo.listarResultados(), servicos.repo.obterConfiguracao(),
  ])
  desafio.value = d
  catalogo.value = cat
  usuarios.value = us
  resultados.value = rs
  dificuldades.value = cfg.dificuldades
  premios.value = cfg.premios
  recado.value = cfg.recado?.semana === inicioDaSemana(data) ? cfg.recado.texto : ''
}
onMounted(carregar)

const alunos = computed(() => usuarios.value.filter((u) => u.papel === 'aluno').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')))
const semana = inicioDaSemana(data)
const resumoAlunos = computed(() =>
  alunos.value.map((u) => {
    const meus = resultados.value.filter((r) => r.usuarioId === u.id)
    return {
      usuario: u,
      hoje: meus.filter((r) => r.data === data),
      completo: desafio.value ? desafioCompleto(desafio.value, resultados.value, u.id) : false,
      pontosSemana: meus.filter((r) => r.data >= semana).reduce((s, r) => s + r.pontos, 0),
      diasParado: diasSemTreinar(resultados.value, u.id, data),
      ultimo: ultimoTreino(resultados.value, u.id, data),
    }
  }),
)
const fizeramHoje = computed(() => resumoAlunos.value.filter((a) => a.hoje.length > 0).length)
const completaramHoje = computed(() => resumoAlunos.value.filter((a) => a.completo).length)
const pontosHoje = computed(() => resultados.value.filter((r) => r.data === data).reduce((s, r) => s + r.pontos, 0))
const comIa = computed(() => catalogo.value.filter((e) => e.iaDisponivel))

async function sortear() { desafio.value = await servicos.sortearNovamente(data) }
async function travar() { desafio.value = await servicos.travar(data, !desafio.value!.travado) }
async function trocar(posicao: number, evento: Event) {
  desafio.value = await servicos.trocarExercicio(data, posicao, (evento.target as HTMLSelectElement).value)
}

async function mudarNivel(u: Usuario, evento: Event) {
  await servicos.repo.salvarUsuario({ ...u, nivel: (evento.target as HTMLSelectElement).value as Nivel })
  await carregar()
}

async function convidar() {
  const email = novo.value.email.trim().toLowerCase()
  if (usuarios.value.some((u) => u.email.toLowerCase() === email)) {
    avisoConvite.value = 'Esse e-mail já está cadastrado.'
    return
  }
  await servicos.repo.salvarUsuario({
    id: `aluno-${Date.now().toString(36)}`, nome: novo.value.nome.trim(), email, papel: 'aluno', nivel: novo.value.nivel, pendente: true,
  })
  avisoConvite.value = `Convite registrado para ${email}. O envio do e-mail chega com o Firebase; por enquanto, avise o aluno.`
  novo.value = { nome: '', email: '', nivel: 'intermediario' }
  await carregar()
}

async function confirmarRemocao() {
  await servicos.repo.removerUsuario(removendo.value!.id)
  removendo.value = null
  await carregar()
}

async function mudarDificuldade(e: Exercicio, evento: Event) {
  const valor = (evento.target as HTMLSelectElement).value as Dificuldade
  const cfg = await servicos.repo.obterConfiguracao()
  cfg.dificuldades = { ...cfg.dificuldades, [e.id]: valor }
  await servicos.repo.salvarConfiguracao(cfg)
  await carregar()
}

// Alunos que ficaram 2 dias ou mais sem treinar (ou que nunca treinaram), do mais parado para o menos.
const precisamAtencao = computed(() =>
  resumoAlunos.value
    .filter((a) => !a.usuario.pendente && (a.diasParado === null || a.diasParado >= DIAS_PARA_AVISO))
    .sort((a, b) => (b.diasParado ?? 999) - (a.diasParado ?? 999)),
)

async function salvarRecado() {
  const cfg = await servicos.repo.obterConfiguracao()
  const texto = recado.value.trim()
  await servicos.repo.salvarConfiguracao({ ...cfg, recado: texto ? { texto, semana: inicioDaSemana(data) } : undefined })
  recadoSalvo.value = true
  setTimeout(() => (recadoSalvo.value = false), 2500)
}

async function salvarPremios() {
  const cfg = await servicos.repo.obterConfiguracao()
  await servicos.repo.salvarConfiguracao({ ...cfg, premios: premios.value })
  premiosSalvos.value = true
  setTimeout(() => (premiosSalvos.value = false), 2500)
}

async function reiniciar() {
  await recomecarDemonstracao()
  confirmandoReinicio.value = false
  await carregar()
}
</script>

<template>
  <div v-if="desafio" class="grid gap-6">
    <header>
      <p class="text-sm font-semibold text-destaque">Painel do personal</p>
      <h1 class="text-5xl font-semibold">Olá, {{ usuarioAtual?.nome.split(' ')[0] }}</h1>
    </header>

    <section class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div class="cartao !p-3"><p class="numero text-4xl font-semibold">{{ alunos.length }}</p><p class="text-xs text-apagado">alunos</p></div>
      <div class="cartao !p-3"><p class="numero text-4xl font-semibold">{{ fizeramHoje }}</p><p class="text-xs text-apagado">treinaram hoje</p></div>
      <div class="cartao !p-3"><p class="numero text-4xl font-semibold text-acerto">{{ completaramHoje }}</p><p class="text-xs text-apagado">completaram o desafio</p></div>
      <div class="cartao !p-3"><p class="numero text-4xl font-semibold text-destaque">{{ pontosHoje }}</p><p class="text-xs text-apagado">pontos hoje</p></div>
    </section>

    <!-- Avisos -->
    <section class="cartao grid gap-3" :class="precisamAtencao.length > 0 ? 'bg-destaque/5' : ''">
      <h2 class="flex items-center gap-2 text-3xl"><BellRing :size="24" class="text-destaque" /> Precisam de atenção</h2>
      <p v-if="!precisamAtencao.length" class="text-apagado">Todos os alunos treinaram nos últimos {{ DIAS_PARA_AVISO }} dias.</p>
      <template v-else>
        <p class="text-sm text-apagado">Alunos com {{ DIAS_PARA_AVISO }} dias ou mais sem treinar. Eles também veem um aviso ao entrar no site.</p>
        <ul class="grid divide-y divide-linha">
          <li v-for="a in precisamAtencao" :key="a.usuario.id" class="flex items-center justify-between gap-3 py-2.5">
            <div class="min-w-0">
              <p class="font-medium">{{ a.usuario.nome }}</p>
              <p class="text-sm text-apagado">
                {{ a.ultimo ? `Último treino: ${dataPorExtenso(a.ultimo)}` : 'Ainda não treinou' }}
              </p>
            </div>
            <span class="etiqueta shrink-0 bg-falha/10 text-falha">
              {{ a.diasParado === null ? 'nunca' : `${a.diasParado} dias` }}
            </span>
          </li>
        </ul>
      </template>
    </section>

    <!-- Recado -->
    <section class="cartao grid gap-3">
      <h2 class="flex items-center gap-2 text-3xl"><MessageSquareQuote :size="24" class="text-destaque" /> Recado da semana</h2>
      <p class="text-sm text-apagado">Aparece na tela inicial de todos os alunos até domingo. Na segunda-feira some, para você escrever um novo.</p>
      <textarea v-model="recado" class="campo min-h-24 py-2" maxlength="400" placeholder="Ex.: Semana de foco no agachamento. Desçam devagar e com o peito aberto!" />
      <button class="botao botao-principal sm:w-fit" @click="salvarRecado">
        <Check v-if="recadoSalvo" :size="18" />{{ recadoSalvo ? 'Salvo' : 'Publicar recado' }}
      </button>
    </section>

    <!-- Desafio do dia -->
    <section class="cartao grid gap-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-3xl font-semibold">Desafio de hoje</h2>
          <p class="text-sm text-apagado">{{ desafio.origem === 'sorteio' ? 'Sorteado automaticamente' : 'Ajustado por você' }}. Igual para todos os alunos.</p>
        </div>
        <div class="flex gap-2">
          <button class="botao botao-secundario !px-3 text-sm" :disabled="desafio.travado" @click="sortear"><Shuffle :size="16" /> Sortear de novo</button>
          <button class="botao !px-3 text-sm" :class="desafio.travado ? 'botao-principal' : 'botao-secundario'" @click="travar">
            <Lock v-if="desafio.travado" :size="16" /><LockOpen v-else :size="16" />{{ desafio.travado ? 'Travado' : 'Travar' }}
          </button>
        </div>
      </div>
      <ol class="grid gap-2">
        <li v-for="(item, i) in desafio.itens" :key="i" class="flex items-center gap-3">
          <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-cinza font-semibold">{{ i + 1 }}</span>
          <select class="campo" :value="item.exercicioId" :disabled="desafio.travado" :aria-label="`Exercício ${i + 1}`" @change="trocar(i, $event)">
            <option v-for="e in comIa" :key="e.id" :value="e.id">{{ e.nome }} · {{ NOME_DIFICULDADE[e.dificuldade] }}</option>
          </select>
        </li>
      </ol>
      <p class="text-xs text-apagado">Só aparecem os exercícios que a câmera já sabe avaliar. Travar impede que o desafio mude.</p>
    </section>

    <!-- Alunos -->
    <section class="cartao grid gap-4">
      <h2 class="text-3xl font-semibold">Alunos</h2>
      <ul class="grid divide-y divide-linha">
        <li v-for="a in resumoAlunos" :key="a.usuario.id" class="grid items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <p class="font-semibold">
              {{ a.usuario.nome }}
              <span v-if="a.usuario.apelido" class="text-sm text-apagado">({{ nomePublico(a.usuario) }})</span>
              <span v-if="a.usuario.pendente" class="etiqueta ml-1 bg-ouro/15 text-ouro"><Mail :size="12" /> convidado</span>
            </p>
            <p class="text-sm text-apagado">
              <span v-if="a.completo" class="text-acerto"><Check :size="14" class="inline" /> completou hoje</span>
              <span v-else-if="a.hoje.length">{{ a.hoje.length }}/{{ desafio.itens.length }} hoje</span>
              <span v-else>não treinou hoje</span>
              · <span class="numero">{{ a.pontosSemana }}</span> pts na semana
            </p>
          </div>
          <div class="flex gap-2">
          <select class="campo !w-auto" :value="a.usuario.nivel" :aria-label="`Nível de ${a.usuario.nome}`" @change="mudarNivel(a.usuario, $event)">
            <option v-for="(rotulo, nivel) in NOME_NIVEL" :key="nivel" :value="nivel">{{ rotulo }}</option>
          </select>
          <button class="botao botao-secundario !px-3" :title="`Remover ${a.usuario.nome}`" @click="removendo = a.usuario"><Trash2 :size="16" /></button>
          </div>
        </li>
      </ul>

      <form class="grid gap-3 rounded-cartao bg-fundo p-4" @submit.prevent="convidar">
        <h3 class="flex items-center gap-2 text-xl font-semibold"><UserPlus :size="20" class="text-destaque" /> Convidar aluno</h3>
        <div class="grid gap-3 sm:grid-cols-3">
          <div><label class="rotulo" for="nome">Nome</label><input id="nome" v-model="novo.nome" class="campo" required /></div>
          <div><label class="rotulo" for="novo-email">E-mail</label><input id="novo-email" v-model="novo.email" type="email" class="campo" required /></div>
          <div>
            <label class="rotulo" for="nivel">Nível</label>
            <select id="nivel" v-model="novo.nivel" class="campo">
              <option v-for="(rotulo, nivel) in NOME_NIVEL" :key="nivel" :value="nivel">{{ rotulo }}</option>
            </select>
          </div>
        </div>
        <button class="botao botao-principal sm:w-fit" type="submit">Convidar</button>
        <p v-if="avisoConvite" class="text-sm text-apagado" role="status">{{ avisoConvite }}</p>
      </form>
    </section>

    <!-- Exercícios -->
    <section class="cartao grid gap-4">
      <div>
        <h2 class="text-3xl font-semibold">Exercícios e pontos</h2>
        <p class="text-sm text-apagado">
          Completo vale {{ VALOR_COMPLETO.facil }} (fácil), {{ VALOR_COMPLETO.medio }} (médio) ou {{ VALOR_COMPLETO.dificil }} (difícil).
          Metade feita vale um quarto.
        </p>
      </div>
      <ul class="grid divide-y divide-linha">
        <li v-for="e in catalogo" :key="e.id" class="flex flex-wrap items-center gap-3 py-2.5">
          <div class="min-w-40 flex-1">
            <p class="font-semibold">{{ e.nome }}</p>
            <p class="text-xs text-apagado">
              {{ NOME_GRUPO[e.grupo] }} ·
              <span :class="e.iaDisponivel ? 'text-acerto' : 'text-apagado'">{{ e.iaDisponivel ? 'câmera pronta' : 'câmera em breve' }}</span>
            </p>
          </div>
          <select class="campo !w-auto" :value="dificuldades[e.id] ?? e.dificuldade" :aria-label="`Dificuldade de ${e.nome}`" @change="mudarDificuldade(e, $event)">
            <option v-for="(rotulo, d) in NOME_DIFICULDADE" :key="d" :value="d">{{ rotulo }}</option>
          </select>
        </li>
      </ul>
    </section>

    <!-- Prêmios -->
    <section class="cartao grid gap-3">
      <h2 class="text-3xl font-semibold">Prêmios do ranking</h2>
      <p class="text-sm text-apagado">Ainda em aberto. O que você escrever aqui aparece no topo do ranking para os alunos.</p>
      <textarea v-model="premios" class="campo min-h-24 py-2" placeholder="Ex.: o 1º lugar do mês ganha uma aula extra." />
      <button class="botao botao-principal sm:w-fit" @click="salvarPremios">
        <Check v-if="premiosSalvos" :size="18" />{{ premiosSalvos ? 'Salvo' : 'Salvar' }}
      </button>
    </section>

    <section class="cartao grid gap-3">
      <h2 class="text-2xl font-semibold">Modo demonstração</h2>
      <p class="text-sm text-apagado">Os alunos e resultados atuais são de exemplo e ficam só neste navegador.</p>
      <button class="botao botao-secundario sm:w-fit" @click="confirmandoReinicio = true"><RotateCcw :size="16" /> Recomeçar dados de exemplo</button>
    </section>

    <JanelaDialogo v-if="removendo" titulo="Remover aluno?" @fechar="removendo = null">
      <p class="text-apagado">{{ removendo.nome }} perde o acesso ao Desafio ES. Os resultados já registrados continuam no histórico.</p>
      <div class="mt-5 grid gap-2 sm:grid-cols-2">
        <button class="botao botao-secundario" @click="removendo = null">Cancelar</button>
        <button class="botao botao-perigo" @click="confirmarRemocao">Remover</button>
      </div>
    </JanelaDialogo>

    <JanelaDialogo v-if="confirmandoReinicio" titulo="Recomeçar a demonstração?" @fechar="confirmandoReinicio = false">
      <p class="text-apagado">Apaga tudo o que foi feito neste navegador e volta aos dados de exemplo.</p>
      <div class="mt-5 grid gap-2 sm:grid-cols-2">
        <button class="botao botao-secundario" @click="confirmandoReinicio = false">Cancelar</button>
        <button class="botao botao-perigo" @click="reiniciar">Recomeçar</button>
      </div>
    </JanelaDialogo>
  </div>
</template>
