<template>
  <div class="login-wrapper">

    <v-card class="login-card" elevation="8" rounded="xl">

      <v-card-text class="pa-8">

        <v-img
          class="mx-auto mb-6"
          width="70"
          :src="logo"
        />

        <h2 class="text-center mb-8 font-weight-bold">
          Sign in to SPI EDMS
        </h2>

        <!-- FORM -->
        <v-form @submit.prevent="handleLogin">

          <!-- NIK -->
          <v-text-field
            v-model="form.nik"
            label="NIK"
            prepend-inner-icon="mdi-account-outline"
            variant="outlined"
            density="comfortable"
            autofocus
            :error="!!errors.nik"
            :error-messages="errors.nik"
            class="mb-4"
          />

          <!-- PASSWORD -->
          <v-text-field
            v-model="form.password"
            :type="show ? 'text' : 'password'"
            label="Password"
            prepend-inner-icon="mdi-lock-outline"
            :append-inner-icon="show ? 'mdi-eye-off' : 'mdi-eye'"
            @click:append-inner="show = !show"
            variant="outlined"
            density="comfortable"
            :error="!!errors.password"
            :error-messages="errors.password"
            class="mb-6"
          />

          <!-- BUTTON -->
          <v-btn
            type="submit"
            color="primary"
            block
            size="large"
            :loading="loading"
            class="mb-2"
          >
            Sign In
          </v-btn>

        </v-form>

        <v-alert
          v-if="serverError"
          type="error"
          variant="tonal"
          class="mt-4"
        >
          {{ serverError }}
        </v-alert>

      </v-card-text>

    </v-card>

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
<style scoped>
/* FULL BACKGROUND — tidak transparan */
.login-wrapper {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;

  /* gunakan satu warna atau smooth gradient TANPA kontras tajam */
  background: #f4f7fb;
}

/* CARD JANGAN TEMBUS */
.login-card {
  width: 420px;
  background: #ffffff;
  box-shadow:
    0 10px 25px rgba(0,0,0,0.08),
    0 2px 6px rgba(0,0,0,0.05);
}


</style>
