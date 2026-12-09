<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import {
  ArrowLeft, Camera, CameraOff, Check, CircleAlert, RefreshCw, Smartphone, Square, Volume2, VolumeX,
} from 'lucide-vue-next'
import AnelProgresso from '../componentes/AnelProgresso.vue'
import Demonstracao from '../componentes/DemonstracaoExercicio.vue'
import JanelaDialogo from '../componentes/JanelaDialogo.vue'
import { gravarEmAndamento, hoje, lerEmAndamento, servicos, usuarioAtual } from '../dados/estado'
import { alvoParaNivel, calcularPontos, PENALIDADE_DESISTENCIA, TOLERANCIA_SAIDA_MS } from '../dominio/pontuacao'
import type { Exercicio, Resultado } from '../dominio/tipos'
import { NOME_DIFICULDADE, NOME_GRUPO } from '../dominio/tipos'
import { Contador, type EstadoContador } from '../pose/contador'
import { carregarDetector, detectar, LIGACOES } from '../pose/detector'
import type { Ponto } from '../pose/geometria'
import { REGRAS } from '../pose/regras'

const props = defineProps<{ id: string }>()
const router = useRouter()
const usuario = usuarioAtual.value!
const data = hoje()
// Botões para simular repetições sem câmera: em desenvolvimento e na versão de teste publicada.
const modoDev = import.meta.env.DEV || import.meta.env.VITE_MODO_TESTE === '1'

type Etapa = 'carregando' | 'preparo' | 'camera' | 'contagem' | 'ativo' | 'fim'
const etapa = ref<Etapa>('carregando')
const exercicio = ref<Exercicio | null>(null)
const resultado = ref<Resultado | null>(null)
const erroCamera = ref('')
const retomando = ref(false)
const regra = computed(() => REGRAS[props.id])
const alvo = computed(() => (exercicio.value ? alvoParaNivel(exercicio.value, usuario.nivel) : 0))
const porTempo = computed(() => exercicio.value?.medida === 'segundos')

// Estado ao vivo
const estado = ref<EstadoContador | null>(null)
const feitas = computed(() => (estado.value ? (porTempo.value ? Math.floor(estado.value.segundos) : estado.value.corretas) : 0))
const pontosAgora = computed(() => (exercicio.value ? calcularPontos(exercicio.value.dificuldade, alvo.value, feitas.value, false) : 0))
const contagemRegressiva = ref(3)
const flash = ref<{ tipo: 'correta' | 'rejeitada'; texto: string; chave: number } | null>(null)
const voz = ref(true)
const camera = ref<'user' | 'environment'>('user')
const pedindoParada = ref(false)

const video = ref<HTMLVideoElement | null>(null)
const tela = ref<HTMLCanvasElement | null>(null)
let fluxo: MediaStream | null = null
let quadro = 0
let contador: Contador | null = null
let previa: Contador | null = null
let visivelDesde = 0
let ultimoEvento = 0
let ultimoSinalGravado = 0
let ultimaFala = { texto: '', t: 0 }
let saindoLiberado = false

onMounted(async () => {
  const [desafio, ex, res] = await Promise.all([
    servicos.desafioDoDia(data),
    servicos.exercicio(props.id),
    servicos.resultadoDe(usuario.id, data, props.id),
  ])
  if (!desafio.itens.some((i) => i.exercicioId === props.id)) {
    router.replace({ name: 'inicio' })
    return
  }
  exercicio.value = ex
  resultado.value = res
  const andamento = lerEmAndamento()
  retomando.value = !!andamento && andamento.usuarioId === usuario.id && andamento.data === data && andamento.exercicioId === props.id
  etapa.value = res ? 'fim' : 'preparo'
  document.addEventListener('visibilitychange', aoMudarVisibilidade)
})

onUnmounted(() => {
  pararCamera()
  document.removeEventListener('visibilitychange', aoMudarVisibilidade)
  window.speechSynthesis?.cancel()
})

// Sair da tela no meio do exercício: pergunta antes, porque conta como desistência.
onBeforeRouteLeave(() => {
  if (etapa.value === 'ativo' && !saindoLiberado) {
    pedindoParada.value = true
    return false
  }
})

function aoMudarVisibilidade() {
  if (document.visibilityState !== 'visible' || etapa.value !== 'ativo') return
  const andamento = lerEmAndamento()
  if (andamento && Date.now() - andamento.ultimoSinal > TOLERANCIA_SAIDA_MS) concluir(true)
}

function falar(texto: string, prioridade = false) {
  if (!voz.value || !('speechSynthesis' in window)) return
  const agora = performance.now()
  if (!prioridade && texto === ultimaFala.texto && agora - ultimaFala.t < 4000) return
  ultimaFala = { texto, t: agora }
  window.speechSynthesis.cancel()
  const f = new SpeechSynthesisUtterance(texto)
  f.lang = 'pt-BR'
  f.rate = 1.1
  window.speechSynthesis.speak(f)
}

async function ligarCamera() {
  erroCamera.value = ''
  etapa.value = 'camera'
  try {
    fluxo = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: camera.value, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    })
  } catch {
    erroCamera.value = 'Não foi possível usar a câmera. Libere o acesso à câmera para este site e tente de novo.'
    etapa.value = 'preparo'
    return
  }
  await nextTick()
  video.value!.srcObject = fluxo
  await video.value!.play()
  let detector
  try {
    detector = await carregarDetector()
  } catch {
    erroCamera.value = 'Não foi possível carregar a IA. Confira a internet e tente de novo.'
    pararCamera()
    etapa.value = 'preparo'
    return
  }
  previa = new Contador(regra.value)
  visivelDesde = 0
  const laco = () => {
    const v = video.value
    if (!v || !fluxo) return
    if (v.readyState >= 2) {
      const t = performance.now()
      const pontos = detectar(detector, v, t)
      desenhar(pontos)
      processarQuadro(pontos, t)
    }
    quadro = requestAnimationFrame(laco)
  }
  quadro = requestAnimationFrame(laco)
}

function pararCamera() {
  cancelAnimationFrame(quadro)
  fluxo?.getTracks().forEach((t) => t.stop())
  fluxo = null
}

async function trocarCamera() {
  camera.value = camera.value === 'user' ? 'environment' : 'user'
  if (!fluxo) return
  const etapaAntes = etapa.value
  pararCamera()
  await ligarCamera()
  if (etapaAntes === 'ativo') etapa.value = 'ativo'
}

function processarQuadro(pontos: Ponto[] | null, t: number) {
  if (etapa.value === 'camera') {
    // Espera o corpo inteiro aparecer por 1 segundo antes da contagem regressiva.
    const e = previa!.processar(pontos, t)
    estado.value = e
    if (e.corpoVisivel && !e.aviso) {
      visivelDesde ||= t
      if (t - visivelDesde > 1000) comecarContagem()
    } else visivelDesde = 0
    return
  }
  if (etapa.value !== 'ativo' || !contador) return
  const e = contador.processar(pontos, t)
  estado.value = e
  if (e.ultimoEvento && e.ultimoEvento.t !== ultimoEvento) {
    ultimoEvento = e.ultimoEvento.t
    if (e.ultimoEvento.tipo === 'correta') {
      flash.value = { tipo: 'correta', texto: '+1', chave: t }
      falar(String(e.corretas), true)
    } else {
      flash.value = { tipo: 'rejeitada', texto: e.ultimoEvento.motivo ?? 'Não contou', chave: t }
      falar(`Não contou. ${e.ultimoEvento.motivo ?? ''}`, true)
    }
  } else if (e.aviso) falar(e.aviso)
  gravarSinal()
  if (feitas.value >= alvo.value) concluir(false)
}

function comecarContagem() {
  etapa.value = 'contagem'
  contagemRegressiva.value = 3
  falar('Prepare-se. 3', true)
  const passo = setInterval(() => {
    contagemRegressiva.value--
    if (contagemRegressiva.value > 0) falar(String(contagemRegressiva.value), true)
    else {
      clearInterval(passo)
      iniciarContagem()
    }
  }, 1000)
}

function iniciarContagem() {
  contador = new Contador(regra.value)
  const andamento = lerEmAndamento()
  if (retomando.value && andamento) contador.restaurar(andamento.corretas, andamento.rejeitadas, andamento.segundos)
  estado.value = contador.atual
  ultimoEvento = 0
  etapa.value = 'ativo'
  falar('Valendo!', true)
  gravarSinal(true)
}

function gravarSinal(forcar = false) {
  const agora = Date.now()
  if (!forcar && agora - ultimoSinalGravado < 1000) return
  ultimoSinalGravado = agora
  const e = estado.value
  gravarEmAndamento({
    usuarioId: usuario.id, data, exercicioId: props.id,
    corretas: e?.corretas ?? 0, rejeitadas: e?.rejeitadas ?? 0, segundos: e?.segundos ?? 0, ultimoSinal: agora,
  })
}

async function concluir(desistiu: boolean) {
  if (etapa.value === 'fim') return
  pararCamera()
  etapa.value = 'fim'
  pedindoParada.value = false
  resultado.value = await servicos.registrarResultado(usuario, data, props.id, feitas.value, estado.value?.rejeitadas ?? 0, desistiu)
  gravarEmAndamento(null)
  falar(desistiu ? 'Exercício encerrado.' : 'Muito bem! Exercício completo.', true)
}

async function confirmarSaida() {
  await concluir(true)
  saindoLiberado = true
}

function desenhar(pontos: Ponto[] | null) {
  const c = tela.value, v = video.value
  if (!c || !v) return
  c.width = v.videoWidth
  c.height = v.videoHeight
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, c.width, c.height)
  if (!pontos) return
  const proporcao = v.videoWidth / (v.videoHeight || 1)
  const px = (p: Ponto) => [(p.x / proporcao) * c.width, p.y * c.height] as const
  const cor = estado.value?.aviso ? '#ff6b6b' : '#ff5a1f'
  ctx.lineWidth = Math.max(3, c.width / 200)
  ctx.lineCap = 'round'
  ctx.strokeStyle = cor
  for (const [a, b] of LIGACOES) {
    if ((pontos[a].visibility ?? 1) < 0.5 || (pontos[b].visibility ?? 1) < 0.5) continue
    ctx.beginPath()
    ctx.moveTo(...px(pontos[a]))
    ctx.lineTo(...px(pontos[b]))
    ctx.stroke()
  }
  ctx.fillStyle = '#f4f5f6'
  for (const i of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
    if ((pontos[i].visibility ?? 1) < 0.5) continue
    ctx.beginPath()
    ctx.arc(...px(pontos[i]), ctx.lineWidth * 1.2, 0, Math.PI * 2)
    ctx.fill()
  }
}

// Só em desenvolvimento: testar o fluxo sem câmera.
function testarSemCamera() {
  iniciarContagem()
}
function simular(tipo: 'correta' | 'rejeitada') {
  if (!contador || !estado.value) return
  const e = estado.value
  if (tipo === 'correta') {
    if (porTempo.value) contador.restaurar(e.corretas, e.rejeitadas, e.segundos + 5)
    else contador.restaurar(e.corretas + 1, e.rejeitadas, e.segundos)
  } else contador.restaurar(e.corretas, e.rejeitadas + 1, e.segundos)
  estado.value = contador.atual
  flash.value = { tipo, texto: tipo === 'correta' ? '+1' : 'Desça mais', chave: performance.now() }
  gravarSinal(true)
  if (feitas.value >= alvo.value) concluir(false)
}

const valorTotal = computed(() => (exercicio.value ? calcularPontos(exercicio.value.dificuldade, alvo.value, alvo.value, false) : 0))
const unidade = computed(() => (porTempo.value ? 'segundos' : 'repetições'))
</script>

<template>
  <div v-if="exercicio" class="grid gap-5">
    <div class="flex items-center justify-between">
      <RouterLink :to="{ name: 'inicio' }" class="botao botao-secundario !min-h-10 !px-3">
        <ArrowLeft :size="18" /> Desafio
      </RouterLink>
      <button class="botao botao-secundario !min-h-10 !px-3" :aria-pressed="voz" :title="voz ? 'Desligar voz' : 'Ligar voz'" @click="voz = !voz">
        <Volume2 v-if="voz" :size="18" /><VolumeX v-else :size="18" />
        <span class="text-sm">Voz</span>
      </button>
    </div>

    <!-- Preparação -->
    <template v-if="etapa === 'preparo'">
      <header>
        <div class="mb-2 flex flex-wrap gap-2">
          <span class="etiqueta bg-chumbo text-nevoa">{{ NOME_GRUPO[exercicio.grupo] }}</span>
          <span class="etiqueta bg-brasa/15 text-brasa">{{ NOME_DIFICULDADE[exercicio.dificuldade] }} · {{ valorTotal }} pts</span>
        </div>
        <h1 class="text-5xl font-extrabold">{{ exercicio.nome }}</h1>
        <p class="mt-1 text-lg text-nevoa">
          Meta: <strong class="numero text-gelo">{{ alvo }} {{ unidade }}</strong> feitas do jeito certo
        </p>
      </header>

      <p v-if="retomando" class="cartao border-ouro/40 bg-ouro/10 text-ouro">
        Você saiu no meio deste exercício. Ligue a câmera para continuar de onde parou.
      </p>

      <Demonstracao :exercicio="exercicio" />

      <section class="cartao grid gap-3">
        <h2 class="text-2xl font-bold">O que a câmera confere</h2>
        <ul class="grid gap-2">
          <li v-for="c in exercicio.criterios" :key="c" class="flex gap-2">
            <Check :size="20" class="mt-0.5 shrink-0 text-acerto" /> {{ c }}
          </li>
        </ul>
      </section>

      <section class="cartao flex gap-3">
        <Smartphone :size="28" class="shrink-0 text-brasa" />
        <div>
          <h2 class="text-xl font-bold">Posição do celular</h2>
          <p class="text-nevoa">
            Apoie o celular no chão ou numa cadeira, a uns 2 metros,
            {{ exercicio.camera === 'lado' ? 'com o seu corpo de lado para a câmera' : 'de frente para você' }}.
            O corpo inteiro precisa aparecer, da cabeça aos pés.
          </p>
        </div>
      </section>

      <p class="text-sm text-nevoa">
        Ao terminar a meta, os pontos entram sozinhos. Se parar no meio ou sair do site por mais de 2 minutos,
        você fica com os pontos do que fez e perde {{ PENALIDADE_DESISTENCIA }} ponto.
      </p>

      <p v-if="erroCamera" class="cartao border-falha/40 text-falha" role="alert">
        <CameraOff :size="18" class="mr-1 inline" /> {{ erroCamera }}
      </p>
      <p v-if="!regra" class="cartao text-nevoa">A câmera ainda não sabe avaliar este exercício.</p>

      <div class="sticky bottom-4 grid gap-2">
        <button class="botao botao-principal min-h-14 text-lg shadow-lg shadow-brasa/20" :disabled="!regra" @click="ligarCamera">
          <Camera :size="20" /> Ligar câmera e começar
        </button>
        <button v-if="modoDev && regra" class="botao botao-secundario text-sm" @click="testarSemCamera">
          Testar sem câmera (só na versão de teste)
        </button>
      </div>
    </template>

    <!-- Câmera, contagem regressiva e exercício -->
    <template v-if="etapa === 'camera' || etapa === 'contagem' || etapa === 'ativo'">
      <div class="relative overflow-hidden rounded-3xl border border-linha bg-black" :class="!fluxo && etapa === 'ativo' && 'min-h-72'">
        <video ref="video" class="block w-full" :class="camera === 'user' && '-scale-x-100'" playsinline muted />
        <canvas ref="tela" class="pointer-events-none absolute inset-0 h-full w-full" :class="camera === 'user' && '-scale-x-100'" />

        <div class="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span class="etiqueta bg-black/60 text-sm text-gelo backdrop-blur">{{ exercicio.nome }}</span>
          <button class="botao !min-h-10 bg-black/60 !px-3 text-gelo backdrop-blur" title="Trocar câmera" @click="trocarCamera">
            <RefreshCw :size="18" />
          </button>
        </div>

        <div v-if="etapa === 'camera'" class="absolute inset-x-3 bottom-3 rounded-2xl bg-black/70 p-4 text-center backdrop-blur">
          <p class="text-lg font-semibold">{{ estado?.aviso ?? 'Carregando a IA…' }}</p>
          <p class="text-sm text-nevoa">A contagem começa quando seu corpo inteiro aparecer.</p>
        </div>

        <div v-if="etapa === 'contagem'" class="absolute inset-0 grid place-items-center bg-black/40">
          <span :key="contagemRegressiva" class="animate-pulo font-titulo text-[140px] font-extrabold text-brasa">{{ contagemRegressiva }}</span>
        </div>

        <template v-if="etapa === 'ativo'">
          <p
            v-if="estado?.aviso"
            class="absolute inset-x-3 top-16 animate-surgir rounded-xl bg-falha/90 px-4 py-2 text-center font-semibold text-carvao"
            role="status"
          >
            <CircleAlert :size="18" class="mr-1 inline" />{{ estado.aviso }}
          </p>
          <div class="absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
            <div class="rounded-2xl bg-black/70 px-4 py-2 backdrop-blur">
              <p class="numero font-titulo text-6xl font-extrabold leading-none">
                <span :key="feitas" class="inline-block animate-pulo">{{ feitas }}</span><span class="text-3xl text-nevoa">/{{ alvo }}</span>
              </p>
              <p class="text-xs text-nevoa">{{ unidade }} certas</p>
            </div>
            <div v-if="!porTempo && estado?.rejeitadas" class="rounded-2xl bg-black/70 px-3 py-2 text-right backdrop-blur">
              <p class="numero font-titulo text-3xl font-bold text-falha">{{ estado.rejeitadas }}</p>
              <p class="text-xs text-nevoa">não contaram</p>
            </div>
          </div>
          <div v-if="flash" :key="flash.chave" class="pointer-events-none absolute inset-0 grid place-items-center">
            <span
              class="animate-pulo rounded-2xl px-5 py-3 text-center font-titulo font-extrabold shadow-xl"
              :class="flash.tipo === 'correta' ? 'bg-acerto text-5xl text-carvao' : 'max-w-[80%] bg-falha text-2xl text-carvao'"
              style="animation-fill-mode: both; animation: pulo 420ms, surgir 1.2s reverse 0.8s forwards"
            >{{ flash.texto }}</span>
          </div>
        </template>
      </div>

      <div v-if="etapa === 'ativo'" class="grid gap-3">
        <div class="flex items-center justify-between text-sm text-nevoa">
          <span>Se parar agora: <strong class="numero text-gelo">{{ pontosAgora - PENALIDADE_DESISTENCIA }} pts</strong></span>
          <span>Completo: <strong class="numero text-gelo">{{ valorTotal }} pts</strong></span>
        </div>
        <div v-if="modoDev && !fluxo" class="grid grid-cols-2 gap-2">
          <button class="botao botao-secundario" @click="simular('correta')">Simular certa</button>
          <button class="botao botao-secundario" @click="simular('rejeitada')">Simular errada</button>
        </div>
        <button class="botao botao-perigo" @click="pedindoParada = true"><Square :size="16" /> Parar exercício</button>
      </div>
    </template>

    <!-- Resultado -->
    <template v-if="etapa === 'fim' && resultado">
      <section class="grid justify-items-center gap-3 rounded-3xl border border-linha bg-grafite px-6 py-8 text-center">
        <AnelProgresso :valor="resultado.feitas" :maximo="resultado.alvo" :tamanho="140" :espessura="12" :cor="resultado.desistiu ? 'var(--color-falha)' : 'var(--color-acerto)'">
          <span class="numero font-titulo text-4xl font-extrabold">{{ resultado.feitas }}/{{ resultado.alvo }}</span>
        </AnelProgresso>
        <h1 class="text-4xl font-extrabold">{{ resultado.desistiu ? 'Exercício encerrado' : 'Etapa concluída!' }}</h1>
        <p class="numero font-titulo text-6xl font-extrabold" :class="resultado.pontos < 0 ? 'text-falha' : 'text-brasa'">
          {{ resultado.pontos > 0 ? '+' : '' }}{{ resultado.pontos }} <span class="text-2xl">pts</span>
        </p>
        <p class="text-nevoa">
          <template v-if="resultado.desistiu">
            Você parou antes da meta: ficou com os pontos do que fez, menos {{ PENALIDADE_DESISTENCIA }}.
          </template>
          <template v-else>Meta cumprida com execução correta.</template>
          <template v-if="resultado.rejeitadas"> {{ resultado.rejeitadas }} {{ resultado.rejeitadas === 1 ? 'repetição não contou' : 'repetições não contaram' }}.</template>
        </p>
      </section>
      <RouterLink :to="{ name: 'inicio' }" class="botao botao-principal min-h-14 text-lg">Voltar ao desafio</RouterLink>
    </template>

    <JanelaDialogo v-if="pedindoParada" titulo="Parar o exercício?" @fechar="pedindoParada = false">
      <p class="text-nevoa">
        Você fez <strong class="numero text-gelo">{{ feitas }} de {{ alvo }}</strong>.
        Se parar agora, fica com <strong class="numero text-gelo">{{ pontosAgora - PENALIDADE_DESISTENCIA }} pontos</strong>
        ({{ pontosAgora }} do que fez, menos {{ PENALIDADE_DESISTENCIA }} pela desistência). Não dá para refazer hoje.
      </p>
      <div class="mt-5 grid gap-2 sm:grid-cols-2">
        <button class="botao botao-principal" @click="pedindoParada = false">Continuar</button>
        <button class="botao botao-perigo" @click="confirmarSaida">Parar e sair</button>
      </div>
    </JanelaDialogo>
  </div>
</template>
