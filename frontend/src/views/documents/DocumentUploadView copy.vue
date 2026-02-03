<template>
  <v-container>
    <h2>Upload Document</h2>

    <v-file-input
      v-model="file"
      label="PDF Document"
      accept="application/pdf"
    />

    <v-btn
      color="primary"
      :loading="loading"
      @click="upload"
    >
      Upload
    </v-btn>
  </v-container>
</template>

<script setup>
import { ref } from 'vue'
import api from '@/services/api'
import { useRouter } from 'vue-router'

const router = useRouter()
const file = ref(null)
const loading = ref(false)

const upload = async () => {
  if (!file.value) return

  const form = new FormData()
  form.append('file', file.value)

  loading.value = true
  await api.post('/documents', form)
  loading.value = false

  router.push({ name: 'documents' })
}
</script>
