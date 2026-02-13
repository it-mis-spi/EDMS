<template>
  <v-app>
    <v-main class="app-main">
      <router-view />
    </v-main>
  </v-app>
</template>

<script setup>
import { onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useDocumentStore } from '@/stores/document.store'

const auth = useAuthStore()
const route = useRoute()
const documentStore = useDocumentStore()

// halaman publik yang TIDAK boleh hit API
const PUBLIC_PAGES = ['/login']

const shouldSync = () => {
  return auth.isAuthenticated && !PUBLIC_PAGES.includes(route.path)
}


// first load
onMounted(async () => {
  if (!auth.initialized) {
    await auth.init()
  }

  if (shouldSync()) {
    await documentStore.refreshAllCounts()
  }
})


// route change
watch(() => route.fullPath, async () => {
  if (!shouldSync()) return
  await documentStore.refreshAllCounts()
})
</script>

<style>
html, body, #app {
  height: 100%;
  margin: 0;
}

.v-application {
  background: rgb(var(--v-theme-background));
}

.app-main {
  min-height: 100%;
  background: rgb(var(--v-theme-background));
}
</style>
