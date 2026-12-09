import { createRouter, createWebHistory } from 'vue-router'
import { encerrarExercicioAbandonado, usuarioAtual } from './dados/estado'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/entrar', name: 'entrar', component: () => import('./telas/EntrarTela.vue'), meta: { publica: true } },
    { path: '/', name: 'inicio', component: () => import('./telas/InicioTela.vue') },
    { path: '/exercicio/:id', name: 'exercicio', component: () => import('./telas/ExercicioTela.vue'), props: true, meta: { foco: true } },
    { path: '/ranking', name: 'ranking', component: () => import('./telas/RankingTela.vue') },
    { path: '/historico', name: 'historico', component: () => import('./telas/HistoricoTela.vue') },
    { path: '/painel', name: 'painel', component: () => import('./telas/PainelTela.vue'), meta: { admin: true } },
    { path: '/:caminho(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (para) => {
  await encerrarExercicioAbandonado()
  const usuario = usuarioAtual.value
  if (!para.meta.publica && !usuario) return { name: 'entrar' }
  if (para.name === 'entrar' && usuario) return { name: usuario.papel === 'admin' ? 'painel' : 'inicio' }
  if (para.meta.admin && usuario?.papel !== 'admin') return { name: 'inicio' }
})
