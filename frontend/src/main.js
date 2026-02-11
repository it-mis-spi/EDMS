// main.js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import vuetify from '@/plugins/vuetify'
import router from '@/router'
import App from './App.vue'
import { useAuthStore } from '@/stores/auth.store'

import 'unfonts.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
app.use(vuetify)

const auth = useAuthStore(pinia)

// Tunggu inisialisasi selesai
auth.init()
  .then(() => {
    console.log('Auth ready → mounting app')
    app.mount('#app')
  })
  .catch(err => {
    console.error('Auth init error:', err)
    app.mount('#app') // tetap mount agar tidak blank
  })