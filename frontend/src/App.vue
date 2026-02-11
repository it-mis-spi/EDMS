<template>
  <v-app>
    <v-main>
      <router-view />
    </v-main>
  </v-app>
</template>

<script setup>
import { onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth.store'

const auth = useAuthStore()

onMounted(async () => {
  if (!auth.initialized)
  await auth.init()
})
</script>
<style>
html, body, #app {
  height: 100%;
  margin: 0;
}

/* HILANGKAN BACKGROUND DEFAULT VUETIFY */
.v-application,
.v-main {
  background: #f4f7fb !important;
}
</style>
