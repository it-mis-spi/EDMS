<template>
  <v-container>
    <v-card elevation="2">
      <!-- HEADER -->
      <v-card-title class="d-flex align-center justify-space-between">
        <div>
          <h3 class="mb-1">Documents To Sign</h3>
          <small class="text-medium-emphasis">
            Showing {{ filteredDocs.length }} of {{ docs.length }} documents
          </small>
        </div>

        <v-chip
          color="primary"
          variant="tonal"
        >
          {{ docs.length }} Total
        </v-chip>
      </v-card-title>

      <v-divider />

      <v-card-text>
        <!-- SEARCH -->
        <v-text-field
          v-model="search"
          label="Search document"
          placeholder="Type document title..."
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
          clearable
          class="mb-4"
        />

        <!-- LOADING -->
        <v-progress-linear
          v-if="loading"
          indeterminate
          color="primary"
          class="mb-3"
        />

        <!-- EMPTY -->
        <v-alert
          v-if="!loading && filteredDocs.length === 0"
          type="info"
          variant="tonal"
        >
          No documents pending your signature
        </v-alert>

        <!-- LIST -->
        <v-list v-else>
          <v-list-item
            v-for="doc in filteredDocs"
            :key="doc.id"
            @click="goSign(doc.id)"
            class="doc-item"
          >
            <v-list-item-title class="font-weight-medium">
              {{ doc.title }}
            </v-list-item-title>

            <v-list-item-subtitle>
              Uploaded at {{ formatDate(doc.created_at) }}
            </v-list-item-subtitle>
          </v-list-item>
        </v-list>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/services/api'

const router = useRouter()

const docs = ref([])
const loading = ref(false)
const search = ref('')

const fetchDocs = async () => {
  loading.value = true
  try {
    const { data } = await api.get('/documents/actions/to-sign')
    docs.value = data.data || []
  } catch (err) {
    console.error('Failed to fetch documents', err)
  } finally {
    loading.value = false
  }
}

// Filter + urutkan berdasarkan waktu paling lama di posisi awal
const filteredDocs = computed(() => {
  // Filter berdasarkan search
  let result = search.value
    ? docs.value.filter(doc =>
        doc.title.toLowerCase().includes(search.value.toLowerCase())
      )
    : [...docs.value] // buat copy agar tidak mengubah array asli

  // Sort berdasarkan created_at ascending (paling lama di awal)
  result.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))

  return result
})

const goSign = (id) => {
  router.push({
    name: 'document-sign',
    params: { id }
  })
}

const formatDate = (value) => {
  if (!value) return '-'

  const date = new Date(value)
  if (isNaN(date)) return '-'

  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

onMounted(fetchDocs)
</script>

<style scoped>
.doc-item {
  cursor: pointer;
  border-radius: 8px;
  transition: background-color 0.2s ease;
}

.doc-item:hover {
  background-color: rgba(0, 0, 0, 0.05);
}
</style>
