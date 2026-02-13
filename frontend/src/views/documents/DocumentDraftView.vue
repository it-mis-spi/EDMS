<template>
  <v-container fluid>

    <!-- HEADER -->
    <div class="d-flex align-center justify-space-between mb-4">
      <div>
        <h2 class="text-h5 font-weight-bold">Draft Documents</h2>
        <div class="text-caption text-medium-emphasis">
          Documents that are not yet sent for signing
        </div>
      </div>

      <div v-if="selectedDocuments.length > 0" class="d-flex ga-3">
        <v-btn
          color="primary"
          variant="elevated"
          prepend-icon="mdi-send"
          :disabled="!canSendOrDelete"
          @click="openSendDialogMultiple"
        >
          Send {{ selectedDocuments.length }} Selected
        </v-btn>

        <v-btn
          color="error"
          variant="outlined"
          prepend-icon="mdi-delete"
          :disabled="!canSendOrDelete"
          @click="openDeleteMultipleDialog"
        >
          Delete {{ selectedDocuments.length }}
        </v-btn>
      </div>
    </div>

    <!-- TABLE -->
    <v-card elevation="2">
      <v-data-table
        v-model="selectedDocuments"
        :headers="headers"
        :items="documents"
        :loading="loading"
        item-value="id"
        show-select
        return-object
        :single-select="false"
        :items-per-page="10"
      >
        <template #item.created_at="{ item }">
          {{ formatDate(item.created_at) }}
        </template>

        <template #item.actions="{ item }">
          <div class="d-flex ga-1">
            <v-btn icon variant="text" @click="openDetail(item?.id)">
              <v-icon>mdi-eye</v-icon>
            </v-btn>

            <v-tooltip location="top" text="Send Request">
              <template #activator="{ props }">
                <v-btn
                  icon
                  variant="text"
                  color="primary"
                  v-bind="props"
                  @click.stop="openSendDialog(item)"
                >
                  <v-icon>mdi-send</v-icon>
                </v-btn>
              </template>
            </v-tooltip>

            <v-tooltip location="top" text="Delete">
              <template #activator="{ props }">
                <v-btn
                  icon
                  variant="text"
                  color="error"
                  v-bind="props"
                  @click.stop="deleteDocument(item)"
                >
                  <v-icon>mdi-delete</v-icon>
                </v-btn>
              </template>
            </v-tooltip>
          </div>
        </template>

        <template #no-data>
          <div class="py-8 text-center text-medium-emphasis">No draft documents found</div>
        </template>
      </v-data-table>
    </v-card>

    <!-- SEND DIALOG -->
    <v-dialog v-model="sendDialog.visible" max-width="480">
      <v-card>
        <v-card-title class="text-h6">
          {{ sendDialog.isMultiple ? 'Send Multiple Documents' : 'Send Document' }}
        </v-card-title>

        <v-card-subtitle v-if="sendDialog.isMultiple">
          {{ sendDialog.selectedDocs.length }} documents will be sent with the same signers
        </v-card-subtitle>

        <v-tabs v-model="activeTab" color="primary" grow>
          <v-tab value="schema">Schema</v-tab>
          <v-tab value="user">User</v-tab>
        </v-tabs>

        <v-card-text class="pt-6">
          <v-window v-model="activeTab">
            <v-window-item value="schema">
              <br>
              <div class="d-flex flex-column ga-4">
                <v-autocomplete
                  v-model="sendDialog.selectedSchema"
                  :items="schemaOptions"
                  item-title="name"
                  item-value="id"
                  label="Pilih Schema"
                  variant="outlined"
                  clearable
                  :loading="schemasLoading"
                  :disabled="schemasLoading || !schemaOptions.length"
                />

                <v-text-field
                  label="Urutan Penandatangan"
                  readonly
                  :model-value="signerDisplay"
                  hide-details
                />
              </div>
            </v-window-item><br>

            <v-window-item value="user">
              <v-autocomplete
                v-model="sendDialog.selectedUsers"
                v-model:search="userSearch"
                :items="filteredUsers"
                item-title="name"
                return-object
                label="Pilih Penandatangan"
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

        <v-card-actions class="px-6 pb-4">
          <v-spacer />
          <v-btn variant="text" @click="closeSendDialog">Batal</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            :loading="sendDialog.loading"
            :disabled="sendDialog.loading || !canSend"
            @click="confirmSend"
          >
            Kirim
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- DELETE DIALOGS (single & multiple) tetap sama seperti sebelumnya -->

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" location="top right" timeout="5000">
      {{ snackbar.text }}
    </v-snackbar>

  </v-container>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/services/api'

const router = useRouter()

const loading = ref(false)
const documents = ref([])
const users = ref([])
const schemas = ref([])              // ← data dari database
const schemasLoading = ref(false)

const snackbar = ref({ show: false, text: '', color: 'success' })
const notify = (text, color = 'success') => {
  snackbar.value = { show: true, text, color }
}

const headers = [
  { title: 'Title', key: 'title' },
  { title: 'Created At', key: 'created_at' },
  { title: 'Actions', key: 'actions', sortable: false }
]

const selectedDocuments = ref([])

const canSendOrDelete = computed(() => {
  return selectedDocuments.value.length > 0 &&
         selectedDocuments.value.every(doc => doc?.id != null && doc.id !== '')
})

// Send Dialog Logic
const activeTab = ref('schema')
const sendDialog = reactive({
  visible: false,
  isMultiple: false,
  docId: null,
  selectedDocs: [],
  selectedSchema: null,
  selectedUsers: [],
  loading: false
})

const userSearch = ref('')

// ── Computed penting ─────────────────────────────────────
const canSend = computed(() => {
  if (activeTab.value === 'schema') {
    return !!sendDialog.selectedSchema && sendDialog.selectedUsers.length > 0
  }
  return sendDialog.selectedUsers.length > 0
})

const signerDisplay = computed(() =>
  sendDialog.selectedUsers
    .map((u, i) => `${i + 1}. ${u.name || u.full_name || 'Unknown'}`)
    .join(' → ')
)

const filteredUsers = computed(() => {
  if (!userSearch.value.trim()) return users.value
  const search = userSearch.value.toLowerCase()
  return users.value.filter(u => 
    (u.name || u.full_name || '').toLowerCase().includes(search)
  )
})

const schemaOptions = computed(() => 
  schemas.value.map(s => ({ id: s.id, name: s.name }))
)

// ── Fetch Schemas dari Database ───────────────────────────
const fetchSchemas = async () => {
  schemasLoading.value = true
  try {
    const res = await api.get('/schemas')
    schemas.value = res.data?.data || []
  } catch (err) {
    console.error('Gagal memuat schema:', err)
    notify('Gagal memuat daftar schema', 'error')
  } finally {
    schemasLoading.value = false
  }
}

// Watchers
watch(() => sendDialog.selectedSchema, (schemaId) => {
  sendDialog.selectedUsers = []
  if (schemaId) {
    const selected = schemas.value.find(s => s.id === schemaId)
    if (selected?.signers) {
      sendDialog.selectedUsers = selected.signers.map(s => ({
        id: s.user_id,
        name: s.name || `User ${s.user_id}`
      }))
    }
  }
})

// ── API & Actions ─────────────────────────────────────────
const fetchDrafts = async () => {
  loading.value = true
  try {
    const res = await api.get('/documents/draft')
    documents.value = res.data?.data || []
  } catch (err) {
    notify('Gagal memuat draft documents', 'error')
  } finally {
    loading.value = false
  }
}

const fetchUsers = async () => {
  try {
    const res = await api.get('/users')
    users.value = res.data?.data || []
  } catch (err) {
    console.warn('Gagal memuat users', err)
  }
}

const openDetail = (id) => {
  if (!id) return
  router.push(`/documents/${id}`)
}

const openSendDialog = (doc) => {
  if (!doc?.id) {
    notify('Dokumen tidak memiliki ID yang valid', 'error')
    return
  }
  sendDialog.isMultiple = false
  sendDialog.docId = doc.id
  sendDialog.selectedDocs = []
  sendDialog.selectedSchema = null
  sendDialog.selectedUsers = []
  sendDialog.visible = true
  activeTab.value = 'schema'
}

const openSendDialogMultiple = () => {
  if (!canSendOrDelete.value) {
    notify('Beberapa dokumen tidak memiliki ID valid', 'warning')
    return
  }
  sendDialog.isMultiple = true
  sendDialog.docId = null
  sendDialog.selectedDocs = [...selectedDocuments.value]
  sendDialog.selectedSchema = null
  sendDialog.selectedUsers = []
  sendDialog.visible = true
  activeTab.value = 'schema'
}

const closeSendDialog = () => {
  sendDialog.visible = false
  sendDialog.loading = false
}

const confirmSend = async () => {
  if (!canSend.value) {
    notify('Lengkapi data penandatangan terlebih dahulu', 'warning')
    return
  }

  const signers = sendDialog.selectedUsers.map((u, i) => ({
    user_id: u.id,
    order: i + 1
  }))

  const payload = {
    schema: sendDialog.selectedSchema || null,
    signers
  }

  sendDialog.loading = true

  try {
    if (sendDialog.isMultiple) {
      const promises = sendDialog.selectedDocs.map(doc =>
        api.post(`/documents/${doc.id}/send`, payload)
      )
      await Promise.all(promises)
      notify(`Berhasil mengirim ${sendDialog.selectedDocs.length} dokumen`)
    } else {
      await api.post(`/documents/${sendDialog.docId}/send`, payload)
      notify('Dokumen berhasil dikirim')
    }

    sendDialog.visible = false
    selectedDocuments.value = []
    await fetchDrafts()
  } catch (err) {
    console.error('Send error:', err)
    notify(err.response?.data?.message || 'Gagal mengirim dokumen', 'error')
  } finally {
    sendDialog.loading = false
  }
}

// Delete functions tetap sama seperti kode asli Anda...

const formatDate = (d) => {
  if (!d) return '-'
  const date = new Date(d)
  if (isNaN(date)) return '-'
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

onMounted(() => {
  fetchDrafts()
  fetchUsers()
  fetchSchemas()          // ← tambah ini untuk ambil dari database
})
</script>