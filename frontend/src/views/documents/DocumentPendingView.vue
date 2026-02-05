<template>
  <v-container>
    <div class="d-flex justify-space-between align-center mb-4">
      <div>
        <h2 class="mb-1">Pending Documents</h2>
        <div class="text-caption text-grey">
          Documents waiting for signature or approval
        </div>
      </div>

      <v-chip color="warning" variant="tonal" size="small">
        Total: {{ totalItems }}
      </v-chip>
    </div>

    <v-card class="mb-4">
      <v-text-field
        v-model="searchQuery"
        prepend-inner-icon="mdi-magnify"
        label="Search for document title..."
        variant="outlined"
        hide-details
        density="compact"
        clearable
        single-line
        @keyup.enter="performSearch"
        @click:clear="performSearch"
      >
        <template #append-inner>
          <v-btn
            color="primary"
            size="small"
            variant="elevated"
            class="ml-2"
            height="32"
            @click="performSearch"
          >
            Search
          </v-btn>
        </template>
      </v-text-field>
    </v-card>

    <v-progress-linear
      v-if="loading"
      indeterminate
      color="primary"
      class="mb-4"
    />

    <v-alert
      v-if="!loading && documents.length === 0"
      type="info"
      variant="tonal"
    >
      <span v-if="searchQuery">Tidak ditemukan dokumen dengan kata kunci "{{ searchQuery }}"</span>
      <span v-else>No pending documents</span>
    </v-alert>

    <v-card v-else class="d-flex flex-column">
      <v-list lines="two" class="flex-grow-1">
        <v-list-item
          v-for="doc in documents"
          :key="doc.id"
          @click="goDetail(doc.id)"
          class="cursor-pointer"
          link
          rounded="lg"
        >
          <v-list-item-title class="font-weight-medium">
            {{ doc.title }}
          </v-list-item-title>

          <v-list-item-subtitle>
            Uploaded at: {{ formatDate(doc.created_at) }}
          </v-list-item-subtitle>

          <template #append>
            <div class="d-flex align-center gap-2">
              <v-chip :color="statusColor(doc.status)" size="small" class="ml-2">
                Pending
              </v-chip>
            </div>
          </template>
        </v-list-item>
      </v-list>

      <v-divider></v-divider>

      <div class="pa-4 d-flex justify-center">
        <v-pagination
          v-model="page"
          :length="totalPages"
          :total-visible="5"
          color="primary"
          rounded="circle"
          size="small"
          @update:model-value="fetchPendingDocuments" 
        ></v-pagination>
      </div>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/services/api'

const router = useRouter()

/* ===============================
 * STATE
 * =============================== */
const documents = ref([])
const loading = ref(false)

// State Pagination & Search
const page = ref(1)          
const itemsPerPage = ref(10) 
const totalItems = ref(0)    
const totalPages = ref(0)    
const searchQuery = ref("") 

/* ===============================
 * METHODS
 * =============================== */
const goDetail = (id) => {
  router.push(`/documents/${id}`)
}

const formatDate = (date) => {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })
}

// Logic Search
const performSearch = () => {
  page.value = 1 // Reset ke halaman 1 saat search
  fetchPendingDocuments()
}


/* ===============================
 * FETCH WITH PAGINATION
 * =============================== */
const fetchPendingDocuments = async () => {
  loading.value = true
  try {
    const { data } = await api.get('/documents', {
      params: { 
        status: 'pending',        // Filter status Pending
        page: page.value,
        limit: itemsPerPage.value,
        search: searchQuery.value // Filter Search
      },
    })
    
    documents.value = data.data || []
    
    // Update Meta Pagination
    if (data.meta) {
        totalItems.value = Number(data.meta.total)
        totalPages.value = Number(data.meta.totalPages)
    } else {
        totalItems.value = documents.value.length
        totalPages.value = 1
    }

  } catch (err) {
    console.error('Failed to load pending documents', err)
  } finally {
    loading.value = false
  }
}

const statusColor = (status) => {
  switch (status) {
    case 'draft': return 'grey'
    case 'pending': return 'warning'
    case 'in_progress': return 'primary'
    case 'signed': return 'success'
    default: return 'primary'
  }
}

onMounted(fetchPendingDocuments)
</script>

<style scoped>
.cursor-pointer {
  cursor: pointer;
}
.gap-2 {
  gap: 8px;
}
</style>