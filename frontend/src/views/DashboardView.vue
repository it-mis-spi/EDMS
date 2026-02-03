<template>
  <div class="pa-6">
    <h1>Dashboard</h1>

    <v-btn
      color="error"
      variant="tonal"
      @click="handleLogout"
    >
      Logout
    </v-btn>
  </div>
</template>

<script setup>
import { useAuthStore } from '@/stores/auth.store'
import { useRouter } from 'vue-router'

const authStore = useAuthStore()
const router = useRouter()

const handleLogout = () => {
  authStore.logout()

  // replace → user tidak bisa kembali ke dashboard via Back
  router.replace('/login')
}
</script>
