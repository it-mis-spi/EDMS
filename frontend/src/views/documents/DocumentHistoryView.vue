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
            label="Search Document / Created by"
            variant="outlined"
            density="compact"
            hide-details
            clearable
            single-line
            @keyup.enter="performSearch"
        >
            <template #append-inner>
            <v-btn
                size="small"
                color="primary"
                height="32"
                @click="performSearch"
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
        <th class="text-left" width="60">NO</th>
        <th class="text-left">TITLE</th>
        <th class="text-left">CREATED BY</th>
        <th class="text-left">TIME</th>
        <th class="text-center" width="120">STATUS</th>
      </tr>
    </thead>

    <tbody>
      <tr
        v-for="(doc, index) in documents"
        :key="doc.document?.id"
      >
        <!-- NO -->
        <td>
          {{ (page - 1) * limit + index + 1 }}
        </td>

        <!-- TITLE -->
        <td>
          {{ doc.document?.title || '-' }}
        </td>

        <!-- CREATED BY -->
        <td>
        {{ doc.document?.created_by || '-' }}
        </td>

        <!-- TIME -->
        <td>
        {{ formatDate(doc.document?.created_at || '-') }}
        </td>
        
        <!-- STATUS -->
        <td class="text-center">
          <v-chip
            :color="statusColor(doc.status)"
            size="small"
            variant="tonal"
          >
            {{ doc.status.toUpperCase() }}
          </v-chip>
        </td>
      </tr>
    </tbody>
  </v-table>

  <v-divider />

  <!-- PAGINATION -->
  <div class="pa-4 d-flex justify-center">
    <v-pagination
      v-model="page"
      :length="totalPages"
      :total-visible="8"
      show-first-last-page
      prev-icon="mdi-chevron-left"
      next-icon="mdi-chevron-right"
      size="small"
      @update:model-value="fetchHistory"
    />
  </div>
</v-card>

  </v-container>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import api from '@/services/api'

/* ===============================
 * STATE
 * =============================== */
const rawDocuments = ref([])   // ⬅️ data mentah dari API
const loading = ref(false)

const page = ref(1)
const limit = ref(10)
const totalItems = ref(0)
const totalPages = ref(1)
const searchQuery = ref('')

/* ===============================
 * FILTER ONLY SIGNED & REJECTED
 * =============================== */
const documents = computed(() => {
  return rawDocuments.value
    .filter(doc =>
      doc.status === 'signed' || doc.status === 'rejected'
    )
    .filter(doc => {
      if (!searchQuery.value) return true
      const q = searchQuery.value.toLowerCase()
      return (
        (doc.document?.title?.toLowerCase().includes(q) ?? false) ||
        (doc.document?.created_by?.toLowerCase().includes(q) ?? false)
      )
    })
})


/* ===============================
 * METHODS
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

    if (data.meta) {
      totalItems.value = Number(data.meta.total)
      totalPages.value = Number(data.meta.totalPages)
    } else {
      totalItems.value = rawDocuments.value.length
      totalPages.value = 1
    }
  } catch (error) {
    console.error('Failed to fetch history documents', error)
  } finally {
    loading.value = false
  }
}

const performSearch = () => {
  page.value = 1
  fetchHistory()
}

/* ===============================
 * HELPERS
 * =============================== */
const formatDate = (dateString) => {
  if (!dateString) return '-'

  const date = new Date(dateString + 'Z') // tambahkan 'Z' supaya JS anggap UTC
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  })
}


const statusColor = (status) => {
  return status === 'signed' ? 'success' : 'error'
}

onMounted(fetchHistory)
</script>


<style scoped>
.text-caption {
  line-height: 1.4;
}
</style>
