<template>
  <v-container class="py-10 d-flex justify-center">
    <v-card class="pa-5" width="500" elevation="4">
      
      <h2 class="mb-6 text-center">Create User</h2>

      <!-- NIK -->
      <v-text-field
        label="NIK"
        v-model="form.nik"
        variant="outlined"
        density="compact"
        color="blue"
      />

      <!-- NAME -->
      <v-text-field
        label="Name"
        v-model="form.name"
        variant="outlined"
        density="compact"
        color="blue"
      />

      <!-- FULL NAME -->
      <v-text-field
        label="Full Name"
        v-model="form.full_name"
        variant="outlined"
        density="compact"
        color="blue"
      />

      <!-- DIVISI -->
<v-select
  label="Divisi"
  :items="divisiItems"
  v-model="form.divisi_id"
  item-title="title"
  item-value="value"
  variant="outlined"
  density="compact"
  color="blue"
  :loading="divisiStore.loading"
  :disabled="divisiStore.loading"
  clearable
/>


      <!-- ROLE -->
      <v-select
        label="Role"
        :items="roleItems"
        v-model="form.role_id"
        item-title="title"
        item-value="value"
        variant="outlined"
        density="compact"
        color="blue"
      />


      <!-- PASSWORD -->
      <v-text-field
        label="Password"
        v-model="form.password"
        :type="showPassword ? 'text' : 'password'"
        :append-inner-icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'"
        @click:append-inner="showPassword = !showPassword"
        variant="outlined"
        density="compact"
        color="blue"
      />

      <!-- CONFIRM PASSWORD -->
      <v-text-field
        label="Confirm Password"
        v-model="form.confirmPassword"
        :type="showconfirmPassword ? 'text' : 'password'"
        :append-inner-icon="showconfirmPassword ? 'mdi-eye-off' : 'mdi-eye'"
        @click:append-inner="showconfirmPassword = !showconfirmPassword"
        variant="outlined"
        density="compact"
        :error="form.confirmPassword.length > 0 && form.confirmPassword !== form.password"
        :error-messages="form.confirmPassword.length > 0 && form.confirmPassword !== form.password ? 'Password tidak sama' : ''"
        color="blue"
      />

      <!-- SIGN FILE UPLOAD -->
      <v-file-input
        label="Upload Sign (PNG)"
        accept="image/png"
        v-model="signFile"
        prepend-inner-icon="mdi-file-upload"
        variant="outlined"
        density="compact"
        color="blue"
      />

      <v-btn
        block
        color="blue"
        size="large"
        :loading="loading"
        @click="createUser"
      >
        Create User
      </v-btn>

      <v-alert v-if="success" type="success" class="mt-4">User berhasil dibuat!</v-alert>
      <v-alert v-if="serverError" type="error" class="mt-4">{{ serverError }}</v-alert>

    </v-card>
  </v-container>
</template>

<script setup>
import { ref, onMounted, computed } from "vue"
import api from "@/services/api" // Pastikan path services benar
// Pastikan nama file store sesuai dengan file fisik Anda (roles.store.js / division.store.js)
import { useRolesStore } from "@/stores/roles.store.js"
import { useDivisiStore } from "@/stores/divisions.store.js" // Sesuaikan nama file (division vs divisions)

// --- STATE ---
const loading = ref(false)
const success = ref(false)
const serverError = ref("")

const showPassword = ref(false)
const showconfirmPassword = ref(false)

// Inisialisasi Store
const rolesStore = useRolesStore()
const divisiStore = useDivisiStore()

// State Form (Sesuaikan key dengan kolom database)
const form = ref({
  nik: "",
  name: "",         // Username
  full_name: "",    // Nama Lengkap
  password: "",
  confirmPassword: "",
  divisi_id: null,  // Ganti 'divisi' jadi 'divisi_id'
  role_id: null     // Ganti 'role' jadi 'role_id'
})

const signFile = ref(null)

// --- COMPUTED DATA FOR SELECTS ---
const roleItems = computed(() => 
  rolesStore.items.map(r => ({
    title: r.name,
    value: r.id
  }))
)

const divisiItems = computed(() => 
  divisiStore.items.map(d => ({
    title: d.name,
    value: d.id
  }))
)

// --- ACTIONS ---

// Fetch data master saat halaman dibuka
onMounted(async () => {
  await Promise.all([
    rolesStore.fetchRoles(),
    divisiStore.fetchDivisi()
  ])
})

const createUser = async () => {
  // 1. Reset State
  success.value = false
  serverError.value = ""

  // 2. Validasi Password Frontend
  if (form.value.password !== form.value.confirmPassword) {
    serverError.value = "Password dan Confirm Password tidak sama!"
    return
  }

  loading.value = true

  try {
    // 3. Siapkan FormData
    const formData = new FormData()
    
    // Append text fields
    formData.append('nik', form.value.nik)
    formData.append('name', form.value.name)
    formData.append('full_name', form.value.full_name)
    formData.append('password', form.value.password)
    
    // Append ID jika ada (hindari kirim 'null' string)
    if (form.value.divisi_id) formData.append('divisi_id', form.value.divisi_id)
    if (form.value.role_id) formData.append('role_id', form.value.role_id)

    // 4. Handle File Upload
    // Vuetify 3 v-file-input model value bisa berupa array atau single object
    if (signFile.value) {
      // Jika array (multiple=false tapi tetap return array), ambil index 0
      const file = Array.isArray(signFile.value) ? signFile.value[0] : signFile.value
      formData.append("sign", file)
    }

    // 5. Kirim ke Backend
    // Sesuaikan endpoint, biasanya '/users' jika base URL axios sudah ada '/api'
    await api.post("/users", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })

    success.value = true
    
    // 6. Reset Form
    resetForm()

  } catch (err) {
    console.error(err)
    serverError.value = err.response?.data?.message || "Gagal membuat user"
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  form.value = {
    nik: "",
    name: "",
    full_name: "",
    password: "",
    confirmPassword: "",
    divisi_id: null,
    role_id: null
  }
  signFile.value = null
}
</script>