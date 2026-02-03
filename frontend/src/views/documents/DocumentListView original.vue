<template>
  <v-container>
    <div class="d-flex justify-space-between align-center mb-4">
      <div>
        <h2 class="mb-1">All Documents</h2>
        <div class="text-caption text-grey">
          Manage all your documents (Draft, Pending, Signed)
        </div>
      </div>

      <div class="d-flex align-center gap-2">
        <v-chip color="primary" variant="tonal" size="small">
          Total: {{ totalItems }}
        </v-chip>
        
        <v-btn
          color="primary"
          to="/documents/upload"
          prepend-icon="mdi-upload"
          size="small"
        >
          Upload
        </v-btn>
      </div>
    </div>

    <v-card class="mb-4">
      <v-text-field
        
        v-model="searchQuery"
        prepend-inner-icon="mdi-magnify"
        label="Cari judul dokumen..."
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
      class="mb-3"
    />

    <v-alert
      v-if="!loading && documents.length === 0"
      type="info"
      variant="tonal"
    >
      <span v-if="searchQuery">No documents found for "{{ searchQuery }}"</span>
      <span v-else>No documents available</span>
    </v-alert>

    <v-card v-else class="d-flex flex-column" style="min-height: 400px;">
      <v-list lines="two" class="flex-grow-1">
        <v-list-item
  v-for="doc in documents"
  :key="doc.id"
  class="document-item mb-1"
  rounded="lg"
  :value="doc.id"
  @click="goDetail(doc.id)"
  link
>
  <v-list-item-title class="font-weight-medium">
    {{ doc.title }}
  </v-list-item-title>

  <v-list-item-subtitle>
    Created: {{ formatDate(doc.created_at) }}
  </v-list-item-subtitle>

  <template #append>
    <div class="d-flex align-center gap-2">
      
      <v-chip
        size="small"
        variant="tonal"
        :color="statusColor(doc.status)"
        class="mr-2"
      >
        {{ statusLabel(doc.status) }}
      </v-chip>

      <template v-if="doc.status === 'draft'">
        
        <v-tooltip location="top" text="Send Request">
          <template #activator="{ props }">
            <v-btn
              icon
              size="small"
              variant="text"
              color="primary"
              v-bind="props"
              @click.stop="openSendDialog(doc)" 
            >
              <v-icon>mdi-send</v-icon>
            </v-btn>
          </template>
        </v-tooltip>
        <v-tooltip location="top" text="Delete">
          <template #activator="{ props }">
            <v-btn
              icon
              size="small"
              variant="text"
              color="error"
              v-bind="props"
              @click.stop="deleteDocument(doc.id)"
            >
              <v-icon>mdi-delete</v-icon>
            </v-btn>
          </template>
        </v-tooltip>

      </template>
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
          @update:model-value="fetchDocuments" 
        ></v-pagination>
      </div>
    </v-card>

    <v-dialog v-model="sendDialog.visible" max-width="400">
      <v-card>
        <v-card-title>Select Signers</v-card-title>
        <v-card-text>
          <v-select
            v-model="sendDialog.selectedUsers"
            :items="users"
            item-title="name"
            item-value="id"
            label="Select signers"
            multiple
            chips
            closable-chips
            variant="outlined"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="sendDialog.visible = false">Cancel</v-btn>
          <v-btn color="primary" variant="elevated" @click="confirmSend">Send</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useDocumentStore } from '@/stores/document.store'
import api from '@/services/api'

const router = useRouter()
const docStore = useDocumentStore()

/* ===============================
 * STATE
 * =============================== */
const documents = ref([])
const users = ref([])
const loading = ref(false)

// Pagination & Search State
const page = ref(1)
const itemsPerPage = ref(10)
const totalItems = ref(0)
const totalPages = ref(0)
const searchQuery = ref("")

const sendDialog = ref({
  visible: false,
  docId: null,
  selectedUsers: []
})

/* ===============================
 * FETCH DATA (With Pagination & Search)
 * =============================== */
const fetchDocuments = async () => {
  loading.value = true
  try {
    // Kita tidak mengirim parameter 'status' agar semua dokumen (draft/pending/signed) terambil
    const { data } = await api.get('/documents', {
      params: {
        page: page.value,
        limit: itemsPerPage.value,
        search: searchQuery.value
      }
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
    console.error('Failed to load documents', err)
  } finally {
    loading.value = false
  }
}

const fetchUsers = async () => {
  try {
    const { data } = await api.get('/users')
    users.value = data.data
  } catch (err) {
    console.error('Failed to fetch users', err)
  }
}

const performSearch = () => {
  page.value = 1 // Reset ke halaman 1 saat search baru
  fetchDocuments()
}

/* ===============================
 * ACTIONS
 * =============================== */
const goDetail = (id) => router.push(`/documents/${id}`)

const openSendDialog = (doc) => {
  sendDialog.value.docId = doc.id
  sendDialog.value.selectedUsers = []
  sendDialog.value.visible = true
}

const confirmSend = async () => {
  const selectedUsers = sendDialog.value.selectedUsers

  if (!selectedUsers.length) {
    alert('Select at least one signer')
    return
  }

  const signersPayload = selectedUsers.map((userId, index) => ({
    user_id: userId,
    order: index + 1
  }))

  try {
    await api.post(`/documents/${sendDialog.value.docId}/send`, {
      signers: signersPayload
    })

    sendDialog.value.visible = false
    alert('Dokumen berhasil dikirim!')
    
    // Refresh list (tetap di halaman yang sama)
    await fetchDocuments() 
    await docStore.refreshAllCounts()
  } catch (err) {
    console.error('Failed to send document', err)
    alert(err.response?.data?.message || 'Send failed')
  }
}

const deleteDocument = async (id) => {
  if (!confirm('Delete this draft document?')) return

  try {
    await api.delete(`/documents/${id}`)
    // Refresh data dari server untuk update pagination
    await fetchDocuments()
  } catch (err) {
    alert(err.response?.data?.message || 'Delete failed')
  }
}

/* ===============================
 * HELPERS (UI)
 * =============================== */
const formatDate = (date) =>
  new Date(date).toLocaleDateString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute:'2-digit'
  })

const statusLabel = (status) => {
  switch (status) {
    case 'draft': return 'Draft'
    case 'pending': return 'Pending'
    case 'in_progress': return 'In Progress'
    case 'signed': return 'Signed'
    default: return status
  }
}

const statusColor = (status) => {
  switch (status) {
    case 'draft': return 'grey'
    case 'pending': return 'warning'
    case 'in_progress': return 'primary'
    case 'signed': return 'success'
    case 'rejected': return 'error'
    default: return 'primary'
  }
}

onMounted(async () => {
  await Promise.all([
    fetchDocuments(),
    fetchUsers()
  ])
})
</script>

<style scoped>
.gap-2 { gap: 8px; }
.document-item {
    border-bottom: 1px solid rgba(0,0,0,0.05);
}
.document-item:last-child {
    border-bottom: none;
}
</style>