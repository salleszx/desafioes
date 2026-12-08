<script setup lang="ts">
/**
 * Boneco que demonstra o movimento correto.
 * Versão provisória em 2D, desenhada com a mesma geometria que a câmera confere;
 * o boneco 3D com animações prontas entra na próxima etapa.
 */
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { Exercicio } from '../dominio/tipos'

const props = defineProps<{ exercicio: Exercicio }>()
const fase = ref(0)
let quadro = 0
const inicio = performance.now()
const reduzido = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

onMounted(() => {
  const laco = (t: number) => {
    const ciclo = props.exercicio.id === 'polichinelo' ? 1100 : 2600
    fase.value = reduzido ? 1 : (1 - Math.cos(((t - inicio) / ciclo) * 2 * Math.PI)) / 2
    quadro = requestAnimationFrame(laco)
  }
  quadro = requestAnimationFrame(laco)
})
onUnmounted(() => cancelAnimationFrame(quadro))

type XY = [number, number]
const rad = (g: number) => (g * Math.PI) / 180
const mais = (a: XY, d: number, ang: number): XY => [a[0] + d * Math.sin(rad(ang)), a[1] - d * Math.cos(rad(ang))]

interface Figura { linhas: [XY, XY][]; cabeca: XY; juntas: XY[]; rotulo?: { em: XY; texto: string } }

function agachamento(s: number): Figura {
  const joelhoAng = 175 - 85 * s
  const a = (180 - joelhoAng) / 2
  const tornozelo: XY = [100, 148]
  const joelho = mais(tornozelo, 42, a)
  const quadril = mais(joelho, 42, -a)
  const ombro = mais(quadril, 48, 8 + 30 * s)
  const cotovelo: XY = [ombro[0] + 22, ombro[1] + 2]
  const punho: XY = [ombro[0] + 44, ombro[1] + 4]
  return {
    linhas: [[tornozelo, joelho], [joelho, quadril], [quadril, ombro], [ombro, cotovelo], [cotovelo, punho], [tornozelo, [tornozelo[0] + 14, 148]]],
    cabeca: mais(ombro, 15, 8 + 30 * s), juntas: [joelho, quadril, ombro, cotovelo],
    rotulo: s > 0.85 ? { em: [joelho[0] + 10, joelho[1] + 4], texto: 'coxa paralela' } : undefined,
  }
}

function flexao(s: number, cotoveloAng = 170 - 85 * s): Figura {
  const L = 24
  const punho: XY = [150, 148]
  const dist = 2 * L * Math.sin(rad(cotoveloAng / 2))
  const ombro: XY = [150, 148 - dist]
  const cotovelo: XY = [150 - L * Math.cos(rad(cotoveloAng / 2)), 148 - dist / 2]
  const tornozelo: XY = [40, 146]
  const quadril: XY = [(ombro[0] + tornozelo[0]) / 2, (ombro[1] + tornozelo[1]) / 2]
  const joelho: XY = [(quadril[0] + tornozelo[0]) / 2, (quadril[1] + tornozelo[1]) / 2]
  return {
    linhas: [[tornozelo, joelho], [joelho, quadril], [quadril, ombro], [ombro, cotovelo], [cotovelo, punho]],
    cabeca: [ombro[0] + 16, ombro[1] - 4], juntas: [joelho, quadril, ombro, cotovelo],
    rotulo: cotoveloAng < 100 ? { em: [cotovelo[0] - 50, cotovelo[1] - 12], texto: 'cotovelo 90°' } : { em: [70, quadril[1] - 14], texto: 'corpo reto' },
  }
}

function polichinelo(s: number): Figura {
  const quadril: XY = [100, 98], ombroE: XY = [88, 58], ombroD: XY = [112, 58], pescoco: XY = [100, 56]
  const braco = 25 + 140 * s, perna = 4 + 16 * s
  const cotE = mais(ombroE, 20, braco - 180), punE = mais(cotE, 20, braco - 180)
  const cotD = mais(ombroD, 20, 180 - braco), punD = mais(cotD, 20, 180 - braco)
  const quadE: XY = [94, 98], quadD: XY = [106, 98]
  const joeE = mais(quadE, 26, 180 + perna), tornE = mais(joeE, 25, 180 + perna)
  const joeD = mais(quadD, 26, 180 - perna), tornD = mais(joeD, 25, 180 - perna)
  return {
    linhas: [[pescoco, quadril], [ombroE, ombroD], [ombroE, cotE], [cotE, punE], [ombroD, cotD], [cotD, punD], [quadE, quadD], [quadE, joeE], [joeE, tornE], [quadD, joeD], [joeD, tornD]],
    cabeca: [100, 42], juntas: [cotE, cotD, joeE, joeD],
  }
}

const figura = computed<Figura>(() => {
  const s = fase.value
  switch (props.exercicio.id) {
    case 'agachamento': return agachamento(s)
    case 'flexao': return flexao(s)
    case 'prancha': return flexao(0, 172)
    case 'polichinelo': return polichinelo(s)
    default: return agachamento(0)
  }
})
const temBoneco = computed(() => ['agachamento', 'flexao', 'prancha', 'polichinelo'].includes(props.exercicio.id))
</script>

<template>
  <section class="cartao overflow-hidden !p-0">
    <div class="relative bg-[radial-gradient(circle_at_50%_30%,rgba(255,90,31,.16),transparent_65%)]">
      <svg v-if="temBoneco" viewBox="0 0 200 160" class="mx-auto block h-56 w-full max-w-md" role="img" :aria-label="`Demonstração do movimento: ${exercicio.nome}`">
        <line x1="10" y1="150" x2="190" y2="150" stroke="var(--color-linha)" stroke-width="2" />
        <g stroke="var(--color-brasa)" stroke-width="6" stroke-linecap="round">
          <line v-for="(l, i) in figura.linhas" :key="i" :x1="l[0][0]" :y1="l[0][1]" :x2="l[1][0]" :y2="l[1][1]" />
        </g>
        <circle :cx="figura.cabeca[0]" :cy="figura.cabeca[1]" r="10" fill="var(--color-gelo)" />
        <circle v-for="(j, i) in figura.juntas" :key="`j${i}`" :cx="j[0]" :cy="j[1]" r="3.5" fill="var(--color-gelo)" />
        <text v-if="figura.rotulo" :x="figura.rotulo.em[0]" :y="figura.rotulo.em[1]" fill="var(--color-acerto)" font-size="9" font-weight="600">
          {{ figura.rotulo.texto }}
        </text>
      </svg>
      <p v-else class="p-8 text-center text-nevoa">Demonstração em breve</p>
    </div>
    <p class="border-t border-linha px-4 py-2 text-xs text-nevoa">
      Visão {{ exercicio.camera === 'lado' ? 'de lado' : 'de frente' }}. O boneco 3D, que pode girar e desacelerar, entra na próxima etapa.
    </p>
  </section>
</template>
