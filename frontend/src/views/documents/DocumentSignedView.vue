<template>
  <v-container>

    <!-- HEADER -->
    <div class="d-flex justify-space-between align-center mb-4">
      <div>
        <h2 class="mb-1">Signed Documents</h2>
        <div class="text-caption text-grey">
          Documents that have been signed and approved
        </div>
      </div>

      <div class="d-flex align-center gap-3">
        <v-chip color="success" variant="tonal" size="small">
          Total: {{ totalItems }}
        </v-chip>

        <v-btn
          v-if="selectedDocuments.length > 0"
          color="primary"
          variant="elevated"
          prepend-icon="mdi-download"
          :loading="bulkDownloading"
          :disabled="bulkDownloading"
          @click="bulkDownload"
        >
          Download {{ selectedDocuments.length }} Selected
        </v-btn>
      </div>
    </div>

    <!-- SEARCH -->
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
          <v-btn color="primary" size="small" variant="elevated" class="ml-2" height="32" @click="performSearch">
            Search
          </v-btn>
        </template>
      </v-text-field>
    </v-card>

    <v-alert v-if="!loading && documents.length === 0" type="info" variant="tonal">
      <span v-if="searchQuery">Tidak ditemukan dokumen dengan kata kunci "{{ searchQuery }}"</span>
      <span v-else>No signed documents yet</span>
    </v-alert>

    <v-card v-else>
      <v-data-table
        v-model="selectedDocuments"
        :headers="headers"
        :items="documents"
        :loading="loading"
        item-value="id"
        show-select
        return-object
        :single-select="false"
        :items-per-page="itemsPerPage"
        hide-default-footer
        class="clickable-rows"
        @click:row="handleRowClick"
      >

        <template #item.title="{ item }">
          <div class="font-weight-medium">{{ item.title }}</div>
        </template>

        <template #item.created_at="{ item }">
          {{ formatDate(item.signed_at || item.updated_at) }}
        </template>

        <template #item.status="{ item }">
          <v-chip :color="statusColor(item.status)" size="small">Signed</v-chip>
        </template>

        <template #item.actions="{ item }">
          <v-btn
            icon
            variant="text"
            color="primary"
            size="small"
            :loading="downloadingId === item.id"
            @click.stop="downloadDocument(item)"
          >
            <v-icon>mdi-download</v-icon>
            <v-tooltip activator="parent" location="top">Download PDF</v-tooltip>
          </v-btn>
        </template>

        <template #no-data>
          <div class="py-8 text-center text-medium-emphasis">No signed documents found</div>
        </template>

      </v-data-table>

      <div class="pa-4 d-flex justify-center">
        <v-pagination
          v-model="page"
          :length="totalPages"
          :total-visible="5"
          color="primary"
          rounded="circle"
          size="small"
          @update:model-value="fetchSignedDocuments"
        />
      </div>
    </v-card>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" timeout="4000">
      {{ snackbar.text }}
    </v-snackbar>

  </v-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/services/api'

const router = useRouter()

const documents = ref([])
const loading = ref(false)
const downloadingId = ref(null)
const bulkDownloading = ref(false)
const selectedDocuments = ref([])

const page = ref(1)
const itemsPerPage = ref(10)
const totalItems = ref(0)
const totalPages = ref(0)
const searchQuery = ref("")

const snackbar = ref({ show: false, text: '', color: 'success' })
const notify = (text, color = 'success') => snackbar.value = { show: true, text, color }

const headers = [
  { title: 'Title', key: 'title' },
  { title: 'Signed / Updated At', key: 'created_at' },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Action', key: 'actions', sortable: false, align: 'end' }
]

const canSendOrDelete = computed(() => selectedDocuments.value.length > 0 && selectedDocuments.value.every(doc => doc?.id != null))

const handleRowClick = (event, { item }) => {
  if (!item?.id) return
  router.push(`/documents/${item.id}`)
}

const formatDate = (date) => {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })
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

const performSearch = () => { page.value = 1; fetchSignedDocuments() }

const downloadDocument = async (doc) => {
  if (!doc?.id) return
  downloadingId.value = doc.id
  try {
    const response = await api.get(`/documents/${doc.id}/download`, { responseType: 'blob' })
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `${doc.title || 'document'}.pdf`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  } catch (err) {
    notify('Gagal mengunduh dokumen', 'error')
  } finally { downloadingId.value = null }
}

const bulkDownload = async () => {
  if (!canSendOrDelete.value) return notify('Ada dokumen yang tidak valid untuk diunduh', 'warning')
  bulkDownloading.value = true
  notify(`Mengunduh ${selectedDocuments.value.length} dokumen...`, 'info')
  for (const doc of selectedDocuments.value) {
    await downloadDocument(doc)
    await new Promise(r => setTimeout(r, 800))
  }
  bulkDownloading.value = false
  notify('Bulk download selesai', 'success')
}

const fetchSignedDocuments = async () => {
  loading.value = true
  try {
    const { data } = await api.get('/documents', { params: { status: 'signed', page: page.value, limit: itemsPerPage.value, search: searchQuery.value.trim() } })
    documents.value = data.data || []
    if (data.meta) {
      totalItems.value = Number(data.meta.total)
      totalPages.value = Number(data.meta.totalPages || 1)
    } else {
      totalItems.value = documents.value.length
      totalPages.value = 1
    }
  } catch (err) { notify('Gagal memuat dokumen', 'error') }
  finally { loading.value = false }
}

onMounted(fetchSignedDocuments)
</script>

<style scoped>
.gap-3 { gap: 12px; }
.clickable-rows tbody tr { cursor: pointer; transition: background .15s ease; }
.clickable-rows tbody tr:hover { background: rgba(var(--v-theme-primary), .06); }
/* Clickable row shadow effect */
:deep(.v-data-table tbody tr) {
  cursor: pointer;
  transition: all .18s ease;
}

:deep(.v-data-table tbody tr:hover) {
  box-shadow: 0 6px 18px rgba(0,0,0,0.35);
  transform: translateY(-1px);
  z-index: 2;
  position: relative;
}

</style>
