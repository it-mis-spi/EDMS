<template>
  <div class="d-flex flex-column align-center" style="min-height: 100vh">
    
    <div 
      class="pa-10"
      style="width: 420px;"
    >
      <v-img
        class="mx-auto mb-5 "
        width="50"
        :src="logo"
      />

      <h2 class="text-center mb-6">Sign in to SPI EDMS</h2>

      <!-- NIK -->
      <v-text-field
        class="pb-5"
        v-model="form.nik"
        label="NIK"
        prepend-inner-icon="mdi-account-outline"
        variant="outlined"
        density="compact"
        :error="!!errors.nik"
        :error-messages="errors.nik"
        color="blue"
      />

      <!-- PASSWORD -->
      <v-text-field
        class="pb-1"
        v-model="form.password"
        :type="show ? 'text' : 'password'"
        label="Password"
        prepend-inner-icon="mdi-lock-outline"
        :append-inner-icon="show ? 'mdi-eye-off' : 'mdi-eye'"
        @click:append-inner="show = !show"
        variant="outlined"
        density="compact"
        :error="!!errors.password"
        :error-messages="errors.password"
        color="blue"
      />

      <!-- BUTTON -->
      <v-btn
        color="blue"
        block
        size="large"
        :loading="loading"
        @click="handleLogin"
      >
        Login
      </v-btn>

      <v-alert
        v-if="serverError"
        type="error"
        class="mt-4"
        variant="tonal"
      >
        {{ serverError }}
      </v-alert>

    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import logo from '@/assets/logo.png'

// router & store
const router = useRouter()
const authStore = useAuthStore()

// state
const loading = ref(false)
const show = ref(false)
const serverError = ref('')

// form
const form = reactive({
  nik: '',
  password: '',
})

// validation errors
const errors = reactive({
  nik: '',
  password: '',
})

// reset errors
const resetErrors = () => {
  errors.nik = ''
  errors.password = ''
  serverError.value = ''
}

// simple validation
const validate = () => {
  let valid = true
  resetErrors()

  if (!form.nik) {
    errors.nik = 'NIK wajib diisi'
    valid = false
  }

  if (!form.password) {
    errors.password = 'Password wajib diisi'
    valid = false
  }

  return valid
}

// submit
const handleLogin = async () => {
  if (!validate()) {
    console.log('Validation failed')
    return
  }

  loading.value = true
  serverError.value = ''  // reset error

  try {
    console.log('Calling authStore.login...')
    const res = await authStore.login({
      nik: form.nik,
      password: form.password,
    })
    console.log('Login response:', res)

    router.replace({ name: 'documents-all' })
  } catch (err) {
    console.error('Login error:', err)
    serverError.value =
      err?.response?.data?.message ||
      err?.message ||
      'Login gagal. Periksa NIK atau password.'
  } finally {
    loading.value = false
  }
}

</script>
