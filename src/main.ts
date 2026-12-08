import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { iniciar } from './dados/estado'
import { router } from './rotas'

iniciar().finally(() => {
  createApp(App).use(router).mount('#app')
})
