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

    <v-dialog v-model="sendDialog.visible" max-width="420">
  <v-card>

    <!-- TITLE -->
    <v-card-title class="text-h6">
      Select Signers
    </v-card-title>

    <!-- TABS -->
    <v-tabs
      v-model="activeTab"
      color="primary"
      grow
    >
      <v-tab value="schema">Schema</v-tab>
      <v-tab value="user">User</v-tab>
    </v-tabs>

    <!-- CONTENT -->
    <v-card-text class="pt-6">
      <v-window
        v-model="activeTab"
        class="window-fix"
      >

        <!-- TAB SCHEMA -->
        <v-window-item
          value="schema"
          class="window-item-fix"
        >
          <div class="d-flex flex-column ga-4">
            <v-autocomplete
            v-model="sendDialog.selectedSchema"
            :items="schemaOptions"
            item-title="name"
            item-value="id"
            label="Select schema"
            placeholder="Type to search schema..."
            variant="outlined"
            clearable
            auto-select-first="false"
            @update:modelValue="onSchemaChange"
          />


            <v-text-field
              label="Signer order"
              variant="outlined"
              readonly
              :model-value="signerDisplay"
              placeholder="Signer will be auto assigned"
            />
          </div>
        </v-window-item>
        <!-- TAB USER -->
        <v-window-item
          value="user"
          class="window-item-fix"
        >
          <v-autocomplete
            v-model="sendDialog.selectedUsers"
            v-model:search="userSearch"
            :items="filteredUsers"
            item-title="name"
            return-object
            label="Select users"
            placeholder="Type to search users..."
            multiple
            chips
            closable-chips
            variant="outlined"
            clearable
            hide-no-data
          />
        </v-window-item>

      </v-window>
    </v-card-text>

    <!-- ACTIONS -->
    <v-card-actions class="px-6 pb-4">
      <v-spacer />
      <v-btn
        variant="text"
        @click="sendDialog.visible = false"
      >
        Cancel
      </v-btn>
      <v-btn
        color="primary"
        variant="elevated"
        @click="confirmSend"
      >
        Send
      </v-btn>
    </v-card-actions>

  </v-card>
</v-dialog>

  </v-container>
  <v-dialog v-model="deleteDialog" width="420">
  <v-card rounded="xl">
    <v-card-title class="text-h6">
      Delete Document
    </v-card-title>

    <v-card-text>
      Document will be permanently deleted.
      This action cannot be undone.
    </v-card-text>

    <v-card-actions class="justify-end">
      <v-btn
        variant="text"
        @click="deleteDialog = false"
        :disabled="deleteLoading"
      >
        Cancel
      </v-btn>

      <v-btn
        color="error"
        :loading="deleteLoading"
        @click="confirmDelete"
      >
        Delete
      </v-btn>
    </v-card-actions>
  </v-card>
</v-dialog>

</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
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
const schemas = ref([]) // ⬅️ untuk TAB Schema
const loading = ref(false)

/* Tabs */
const activeTab = ref('schema')

/* Pagination & Search */
const page = ref(1)
const itemsPerPage = ref(10)
const totalItems = ref(0)
const totalPages = ref(0)
const searchQuery = ref("")

/* Dialog Send */
const sendDialog = reactive({
  selectedSchema: null,
  selectedUsers: []
})


const onSchemaChange = (schemaId) => {
  // Jika schema dihapus, JANGAN hapus signer
  if (!schemaId) return

  // Jika user sudah memilih signer manual, jangan override
  if (sendDialog.selectedUsers.length > 0) return

  const signers = SCHEMA_SIGNER_MAP[schemaId]

  if (!signers) return

  // Auto assign hanya jika masih kosong
  sendDialog.selectedUsers = signers.map(s => s.id)
}

const userSearch = ref('')

const filteredUsers = computed(() => {
  if (!userSearch.value) return []

  const keyword = userSearch.value.toLowerCase()
  return users.value.filter(user =>
    user.name.toLowerCase().includes(keyword)
  )
})

import { watch } from 'vue'

watch(
  () => sendDialog.selectedSchema,
  (schemaId) => {
    // Reset user setiap schema berubah
    sendDialog.selectedUsers = []

    // Jika schema valid → assign signer otomatis
    if (schemaId && SCHEMA_SIGNER_MAP[schemaId]) {
      sendDialog.selectedUsers = [...SCHEMA_SIGNER_MAP[schemaId]]
    }
  }
)

import { computed } from 'vue'

const signerDisplay = computed(() => {
  if (!sendDialog.selectedUsers.length) return ''

  return sendDialog.selectedUsers
    .map((user, index) => `${index + 1}. ${user.name}`)
    .join('  →  ')
})


const schemaOptions = [
  {
    id: 'po_material',
    name: 'PO Material'
  },
  {
    id: 'product_master_circulation',
    name: 'Product Master Circulation'
  }
]
// Contoh ID user (sesuaikan dengan database Anda)
const SCHEMA_SIGNER_MAP = {
  po_material: [
    { id: 13, name: 'Irfan' },
    { id: 14, name: 'Kamal' },
    { id: 15, name: 'Sakatomo'}
  ],
  product_master_circulation: [
    { id: 4, name: 'Budi' },
    { id: 6, name: 'Andi' }
  ]
}






/* ===============================
 * FETCH DATA
 * =============================== */
const fetchDocuments = async () => {
  loading.value = true
  try {
    const { data } = await api.get('/documents', {
      params: {
        page: page.value,
        limit: itemsPerPage.value,
        search: searchQuery.value
      }
    })

    documents.value = data.data || []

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
    users.value = data.data || []
  } catch (err) {
    console.error('Failed to fetch users', err)
  }
}

const fetchSchemas = async () => {
  try {
    const { data } = await api.get('/users')
    schemas.value = data.data || []
  } catch (err) {
    console.error('Failed to fetch schemas', err)
  }
}

const performSearch = () => {
  page.value = 1
  fetchDocuments()
}




/* ===============================
 * ACTIONS
 * =============================== */
const goDetail = (id) => router.push(`/documents/${id}`)

const openSendDialog = (doc) => {
  sendDialog.docId = doc.id
  sendDialog.selectedUsers = []
  sendDialog.selectedSchema = null // ⬅️ satu schema
  activeTab.value = 'user'          // ⬅️ langsung ke user
  sendDialog.visible = true
}

const confirmSend = async () => {
  if (!sendDialog.selectedUsers.length) {
    alert('Select at least one signer')
    activeTab.value = 'user'
    return
  }

  const payload = {
    schema: sendDialog.selectedSchema,
    signers: sendDialog.selectedUsers.map((user, index) => ({
      user_id: user.id,
      order: index + 1
    }))
  }

  try {
    await api.post(`/documents/${sendDialog.docId}/send`, payload)
    sendDialog.visible = false
    await fetchDocuments()
    await docStore.refreshAllCounts()
  } catch (err) {
    alert(err.response?.data?.message || 'Send failed')
  }
}


const deleteDialog = ref(false)
const deleteLoading = ref(false)
const selectedId = ref(null)

const deleteDocument = (id) => {
  selectedId.value = id
  deleteDialog.value = true
}

const confirmDelete = async () => {
  if (!selectedId.value) return

  deleteLoading.value = true
  try {
    await api.delete(`/documents/${selectedId.value}`)

    deleteDialog.value = false
    selectedId.value = null

    // reload table
    await fetchDocuments()

  } catch (err) {
    alert(
      err?.response?.data?.message ||
      'Failed to delete document'
    )
  } finally {
    deleteLoading.value = false
  }
}




/* ===============================
 * HELPERS
 * =============================== */
const formatDate = (date) =>
  new Date(date).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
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

/* ===============================
 * LIFECYCLE
 * =============================== */
onMounted(async () => {
  await Promise.all([
    fetchDocuments(),
    fetchUsers(),
    fetchSchemas()
  ])
})
</script>


<style scoped>
.window-fix {
  overflow: visible !important;
}

.window-item-fix {
  overflow: visible !important;
}
</style>