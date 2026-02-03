<template>
  <v-container>
    <h2>Documents To Sign</h2>

    <v-progress-linear
      v-if="loading"
      indeterminate
      color="primary"
      class="mb-3"
    />

    <v-alert v-if="!loading && docs.length === 0" type="info">
      No documents pending your signature
    </v-alert>

    <v-list v-else>
      <v-list-item
        v-for="doc in docs"
        :key="doc.id"
      >
        <v-list-item-title>{{ doc.title }}</v-list-item-title>
        <v-list-item-subtitle>
          Uploaded at {{ formatDate(doc.created_at) }}
        </v-list-item-subtitle>

        <template #append>
          <v-btn
            icon="mdi-eye"
            size="small"
            @click="goDetail(doc.id)"
          />
          <v-btn
            icon="mdi-pencil"
            size="small"
            color="primary"
            @click="goSign(doc.id)"
          />
        </template>
      </v-list-item>
    </v-list>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/services/api'


const router = useRouter()

const docs = ref([])
const loading = ref(false)

const fetchDocs = async () => {
  loading.value = true
  try {
    const { data } = await api.get('/documents/actions/to-sign')
    docs.value = data.data
  } catch (err) {
    console.error('Failed to fetch documents', err)
  } finally {
    loading.value = false
  }
}

const goDetail = (id) => router.push(`/list-sign/${id}`)
const goSign = (id) => router.push(`/documents/${id}/sign`)

const formatDate = (date) =>
  new Date(date).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

onMounted(fetchDocs)
</script>
