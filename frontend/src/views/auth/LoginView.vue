<template>
  <div class="login-wrapper">

    <!-- SNACKBAR MODERN -->
    <v-snackbar
      v-model="alert.show"
      :color="alert.color"
      location="top"
      elevation="24"
      rounded="xl"
      timeout="2500"
    >
      <div class="d-flex align-center ga-3">
        <v-icon size="22">{{ alert.icon }}</v-icon>
        <span class="font-weight-medium">{{ alert.message }}</span>
      </div>

      <template #actions>
        <v-btn icon="mdi-close" variant="text" @click="alert.show=false"/>
      </template>
    </v-snackbar>


    <v-card
      class="login-card"
      elevation="10"
      rounded="xl"
      :class="{ shake: shake }"
    >
      <v-card-text class="pa-8">

        <v-img class="mx-auto mb-6" width="72" :src="logo" />

        <h2 class="text-center mb-2 font-weight-bold">
          SPI EDMS
        </h2>
        <div class="text-center text-medium-emphasis mb-8">
          Sign in to continue
        </div>

        <v-form @submit.prevent="handleLogin">

          <v-text-field
            v-model="form.nik"
            label="NIK"
            prepend-inner-icon="mdi-account-outline"
            variant="outlined"
            density="comfortable"
            autofocus
            :error-messages="errors.nik"
            class="mb-4"
          />

          <v-text-field
            v-model="form.password"
            :type="show ? 'text' : 'password'"
            label="Password"
            prepend-inner-icon="mdi-lock-outline"
            :append-inner-icon="show ? 'mdi-eye-off' : 'mdi-eye'"
            @click:append-inner="show = !show"
            variant="outlined"
            density="comfortable"
            :error-messages="errors.password"
            class="mb-2"
          />

          <v-btn
            type="submit"
            color="primary"
            block
            size="large"
            :loading="loading"
            :disabled="loading"
            class="mt-4"
          >
            <template v-if="!loading">Sign In</template>
            <template v-else>Signing in...</template>
          </v-btn>

        </v-form>

        <!-- PROGRESS BAR SAAT SUCCESS -->
        <v-progress-linear
          v-if="redirecting"
          indeterminate
          color="success"
          class="mt-6"
        />

      </v-card-text>
    </v-card>

  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import logo from '@/assets/logo.png'

const router = useRouter()
const authStore = useAuthStore()

const loading = ref(false)
const show = ref(false)
const shake = ref(false)
const redirecting = ref(false)

const alert = reactive({
  show: false,
  color: 'error',
  icon: 'mdi-alert-circle',
  message: '',
})

const form = reactive({ nik: '', password: '' })
const errors = reactive({ nik: '', password: '' })

const notify = (type, message) => {
  const map = {
    success: { color: 'success', icon: 'mdi-check-circle' },
    warning: { color: 'warning', icon: 'mdi-alert' },
    error: { color: 'error', icon: 'mdi-close-circle' },
  }

  Object.assign(alert, map[type], { message, show: true })
}

const validate = () => {
  errors.nik = ''
  errors.password = ''

  let ok = true
  if (!form.nik) { errors.nik = 'NIK wajib diisi'; ok = false }
  if (!form.password) { errors.password = 'Password wajib diisi'; ok = false }

  if (!ok) notify('warning', 'Lengkapi data login')
  return ok
}

const triggerShake = () => {
  shake.value = true
  setTimeout(() => (shake.value = false), 400)
}

const handleLogin = async () => {
  if (!validate()) return

  loading.value = true

  try {
    const res = await authStore.login(form)

    notify('success', res?.message || 'Login berhasil')
    redirecting.value = true

    setTimeout(() => {
      router.replace({ name: 'documents-all' })
    }, 900)

  } catch (err) {
    triggerShake()

    /**
     * Universal error extractor
     * menangani axios, store throw, interceptor, network
     */
    let data = null

    if (err?.response?.data) data = err.response.data
    else if (err?.data) data = err.data
    else if (err?.message === 'Network Error')
      data = { code: 'NETWORK_ERROR', message: 'Tidak dapat terhubung ke server' }
    else if (typeof err === 'object') data = err

    if (!data) {
      notify('error', 'Server tidak merespon')
      return
    }

    switch (data.code) {
      case 'INVALID_CREDENTIAL':
        notify('error', 'NIK atau password salah')
        break

      case 'EMPTY_FIELD':
        notify('warning', data.message || 'Data belum lengkap')
        break

      case 'NETWORK_ERROR':
        notify('error', 'Tidak dapat terhubung ke server')
        break

      default:
        notify('error', data.message || 'Login gagal')
    }
  }
  finally {
    loading.value = false
  }
}
 setTimeout(() => {
   loading.value = false
 }, 900)
</script>

<style scoped>
.login-wrapper {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background:
    radial-gradient(circle at 30% 20%, #eef4ff, transparent 40%),
    radial-gradient(circle at 70% 80%, #e8f0ff, transparent 40%),
    #f6f8fc;
}

.login-card {
  width: 420px;
  backdrop-filter: blur(6px);
}

/* SHAKE ANIMATION */
@keyframes shake {
  0% { transform: translateX(0) }
  25% { transform: translateX(-6px) }
  50% { transform: translateX(6px) }
  75% { transform: translateX(-4px) }
  100% { transform: translateX(0) }
}

.shake {
  animation: shake 0.35s ease;
}
</style>
