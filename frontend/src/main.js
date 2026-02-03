import { createPinia } from 'pinia'
import { createApp } from 'vue'

import vuetify from '@/plugins/vuetify'
import router from '@/router'
import App from './App.vue'

// Styles
import 'unfonts.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(vuetify)

app.mount('#app')
