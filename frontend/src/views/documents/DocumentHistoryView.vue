<template>
  <v-container>
    <!-- HEADER -->
    <div class="d-flex justify-space-between align-center mb-4">
      <div>
        <h2 class="mb-1">History Documents</h2>
        <div class="text-caption text-grey">
          Signed & Rejected documents
        </div>
      </div>

      <v-chip color="primary" variant="tonal" size="small">
        Total: {{ totalItems }}
      </v-chip>
    </div>

    <!-- SEARCH -->
    <v-card class="mb-4">
      <v-text-field
        v-model="searchQuery"
        prepend-inner-icon="mdi-magnify"
        label="Search for document title..."
        variant="outlined"
        density="compact"
        hide-details
        clearable
        single-line
      >
        <template #append-inner>
          <v-btn
            size="small"
            color="primary"
            height="32"
          >
            Search
          </v-btn>
        </template>
      </v-text-field>
    </v-card>

    <!-- EMPTY -->
    <v-alert
      v-if="documents.length === 0"
      type="info"
      variant="tonal"
    >
      Belum ada history dokumen
    </v-alert>

    <!-- TABLE -->
<v-card v-else>
  <v-table density="comfortable">
    <thead>
      <tr>
        <th width="60">NO</th>
        <th>TITLE</th>
        <th>CREATED BY</th>
        <th>TIME</th>
      </tr>
    </thead>

    <tbody>
      <tr v-for="(doc, index) in documents" :key="doc.document.id + '-' + doc.created_at">
        <td>{{ (page - 1) * limit + index + 1 }}</td>

        <td>{{ doc.document.title }}</td>

        <td>{{ doc.document.created_by }}</td>

        <td>{{ formatDate(doc.created_at) }}</td>

        
      </tr>
    </tbody>
  </v-table>

  <v-divider />

  <div class="pa-4 d-flex justify-center">
    <v-pagination
      v-model="page"
      :length="totalPages"
      :total-visible="10"
      show-first-last-page
      size="small"
    />
  </div>
</v-card>
  </v-container>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import api from '@/services/api'

const rawDocuments = ref([])
const loading = ref(false)

const page = ref(1)
const limit = ref(10)
const totalItems = ref(0)
const totalPages = ref(1)
const searchQuery = ref('')

/* ===============================
 * DATA (NO CLIENT FILTERING)
 * =============================== */
const documents = computed(() => rawDocuments.value)

/* ===============================
 * FETCH
 * =============================== */
const fetchHistory = async () => {
  loading.value = true
  try {
    const { data } = await api.get('/documents/history', {
      params: {
        page: page.value,
        limit: limit.value,
        search: searchQuery.value
      }
    })

    rawDocuments.value = data.data || []
    totalItems.value = Number(data.meta.total)
    totalPages.value = Number(data.meta.totalPages)

  } catch (error) {
    console.error('Failed to fetch history documents', error)
  } finally {
    loading.value = false
  }
}

/* pagination watcher */
watch(page, fetchHistory)

/* search watcher */
watch(searchQuery, () => {
  page.value = 1
  fetchHistory()
})

/* ===============================
 * FORMAT = PostgreSQL style
 * =============================== */
const formatDate = (value) => {
  if (!value) return '-'
  const d = new Date(value)
  const pad = n => String(n).padStart(2, '0')

  return `${pad(d.getDate())}-${pad(d.getMonth()+1)}-${d.getFullYear()} `
       + `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/* =============================== */
const statusColor = (status) => {
  if (!status) return 'grey'
  return status.toLowerCase() === 'signed' ? 'success' : 'error'
}

onMounted(fetchHistory)
</script>


<style scoped>
.text-caption {
  line-height: 1.4;
}
</style>
