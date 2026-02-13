<template>
  <v-container fluid>
    <!-- Header -->
    <div class="d-flex align-center justify-space-between mb-6">
      <div>
        <h2 class="text-h5 font-weight-bold">Document Signing Schemas</h2>
        <div class="text-caption text-medium-emphasis">
          Kelola template urutan penandatangan untuk berbagai jenis dokumen
        </div>
      </div>

      <v-btn
        color="primary"
        variant="elevated"
        prepend-icon="mdi-plus"
        @click="openCreateDialog"
      >
        Tambah Schema Baru
      </v-btn>
    </div>

    <!-- Main Card -->
    <v-card elevation="2">
      <v-data-table
        :headers="headers"
        :items="schemas"
        :loading="loading"
        item-value="id"
        show-select
        return-object
        no-data-text="Belum ada schema yang dibuat"
      >
        <template #item.signers="{ item }">
          <div class="d-flex flex-column ga-1">
            <span
              v-for="(signer, index) in item.signers"
              :key="signer.user_id"
              class="text-caption"
            >
              {{ index + 1 }}. {{ getUserName(signer.user_id) }}
            </span>
            <span v-if="!item.signers?.length" class="text-caption text-grey">
              Tidak ada penandatangan
            </span>
          </div>
        </template>

        <template #item.actions="{ item }">
          <div class="d-flex ga-1">
            <v-tooltip location="top" text="Edit Schema">
              <template #activator="{ props }">
                <v-btn
                  icon
                  variant="text"
                  color="primary"
                  v-bind="props"
                  @click="openEditDialog(item)"
                >
                  <v-icon>mdi-pencil</v-icon>
                </v-btn>
              </template>
            </v-tooltip>

            <v-tooltip location="top" text="Hapus Schema">
              <template #activator="{ props }">
                <v-btn
                  icon
                  variant="text"
                  color="error"
                  v-bind="props"
                  @click="confirmDelete(item)"
                >
                  <v-icon>mdi-delete</v-icon>
                </v-btn>
              </template>
            </v-tooltip>
          </div>
        </template>

        <template #no-data>
          <div class="py-8 text-center text-medium-emphasis">
            Belum ada schema penandatangan yang dibuat
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- Dialog Create / Edit -->
    <v-dialog v-model="dialog.visible" max-width="600" persistent>
      <v-card>
        <v-card-title class="text-h6">
          {{ dialog.isEdit ? 'Edit Schema' : 'Tambah Schema Baru' }}
        </v-card-title>

        <v-card-text class="pt-6">
          <v-form ref="form" v-model="valid">
            <v-text-field
              v-model="dialog.form.name"
              label="Nama Schema"
              placeholder="Contoh: PO Material Approval"
              :rules="[rules.required]"
              variant="outlined"
              required
            />

            <v-text-field
              v-model="dialog.form.id"
              label="ID / Kode Schema"
              placeholder="po_material"
              :rules="[rules.required, rules.slug]"
              :disabled="dialog.isEdit"
              variant="outlined"
              hint="Huruf kecil, angka, underscore, strip (tanpa spasi)"
              persistent-hint
            />

            <v-autocomplete
              v-model="dialog.form.signers"
              :items="users"
              item-title="name"
              item-value="id"
              return-object
              label="Pilih Penandatangan"
              multiple
              chips
              closable-chips
              variant="outlined"
              :rules="[v => v?.length > 0 || 'Minimal satu penandatangan']"
            />

            <!-- Preview urutan -->
            <div v-if="dialog.form.signers?.length" class="mt-4">
              <div class="text-subtitle-2 mb-2">Urutan Penandatangan:</div>
              <v-list density="compact" class="border rounded">
                <v-list-item
                  v-for="(signer, idx) in dialog.form.signers"
                  :key="signer.id"
                >
                  <v-list-item-title>
                    {{ idx + 1 }}. {{ signer.name || 'User ' + signer.id }}
                  </v-list-item-title>
                </v-list-item>
              </v-list>
            </div>
          </v-form>
        </v-card-text>

        <v-card-actions class="px-6 pb-4">
          <v-spacer />
          <v-btn variant="text" @click="closeDialog">Batal</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            :disabled="!valid || dialog.loading"
            :loading="dialog.loading"
            @click="saveSchema"
          >
            {{ dialog.isEdit ? 'Simpan Perubahan' : 'Tambah Schema' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Delete Confirmation Dialog -->
    <v-dialog v-model="deleteDialog.visible" max-width="420">
      <v-card>
        <v-card-title class="text-h6 text-error">Hapus Schema?</v-card-title>
        <v-card-text>
          Schema <strong>{{ deleteDialog.schema?.name || 'ini' }}</strong> akan dihapus permanen.
          <br />
          <small class="text-error">Tindakan ini tidak dapat dibatalkan.</small>
        </v-card-text>
        <v-card-actions class="justify-end">
          <v-btn variant="text" @click="deleteDialog.visible = false">Batal</v-btn>
          <v-btn
            color="error"
            variant="elevated"
            :loading="deleteDialog.loading"
            @click="executeDelete"
          >
            Hapus
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" location="top right" timeout="5000">
      {{ snackbar.text }}
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '@/services/api'

const loading = ref(false)
const schemas = ref([])
const users = ref([])

const snackbar = ref({ show: false, text: '', color: 'success' })
const notify = (text, color = 'success') => {
  snackbar.value = { show: true, text, color }
}

const headers = [
  { title: 'ID Schema', key: 'id' },
  { title: 'Nama Schema', key: 'name' },
  { title: 'Penandatangan', key: 'signers', sortable: false },
  { title: 'Aksi', key: 'actions', sortable: false, align: 'end' }
]

// Dialog Create/Edit
const dialog = ref({
  visible: false,
  isEdit: false,
  loading: false,
  form: {
    id: '',
    name: '',
    signers: []
  }
})

const valid = ref(true)
const form = ref(null)

// Delete dialog
const deleteDialog = ref({
  visible: false,
  schema: null,
  loading: false
})

// Validation rules
const rules = {
  required: v => !!v?.trim() || 'Wajib diisi',
  slug: v => /^[a-z0-9_-]+$/.test(v) || 'Hanya huruf kecil, angka, -, _'
}

// Computed
const getUserName = (id) => {
  const user = users.value.find(u => u.id === id)
  return user ? (user.name || user.full_name || `ID ${id}`) : 'Tidak ditemukan'
}

// ── API Calls ─────────────────────────────────────────────
const fetchSchemas = async () => {
  loading.value = true
  try {
    const res = await api.get('/schemas')
    schemas.value = res.data?.data || []
  } catch (err) {
    notify('Gagal memuat daftar schema', 'error')
  } finally {
    loading.value = false
  }
}

const fetchUsers = async () => {
  try {
    const res = await api.get('/users')
    users.value = res.data?.data || []
  } catch (err) {
    notify('Gagal memuat daftar user', 'error')
  }
}

const saveSchema = async () => {
  const { valid: isValid } = await form.value.validate()
  if (!isValid) return

  dialog.value.loading = true

  try {
    const payload = {
      name: dialog.value.form.name.trim(),
      signers: dialog.value.form.signers.map((u, i) => ({
        user_id: u.id,
        order: i + 1
      }))
    }

    if (dialog.value.isEdit) {
      await api.put(`/schemas/${dialog.value.form.id}`, payload)
      notify('Schema berhasil diperbarui')
    } else {
      payload.id = dialog.value.form.id.trim()
      await api.post('/schemas', payload)
      notify('Schema baru berhasil ditambahkan')
    }

    dialog.value.visible = false
    await fetchSchemas()
  } catch (err) {
    notify(err.response?.data?.message || 'Gagal menyimpan schema', 'error')
  } finally {
    dialog.value.loading = false
  }
}

const confirmDelete = (schema) => {
  deleteDialog.value.schema = schema
  deleteDialog.value.visible = true
}

const executeDelete = async () => {
  if (!deleteDialog.value.schema?.id) return

  deleteDialog.value.loading = true
  try {
    await api.delete(`/schemas/${deleteDialog.value.schema.id}`)
    notify('Schema berhasil dihapus')
    deleteDialog.value.visible = false
    await fetchSchemas()
  } catch (err) {
    notify('Gagal menghapus schema', 'error')
  } finally {
    deleteDialog.value.loading = false
  }
}

// Dialog open/close
const openCreateDialog = () => {
  dialog.value.isEdit = false
  dialog.value.form = { id: '', name: '', signers: [] }
  dialog.value.visible = true
}

const openEditDialog = (schema) => {
  dialog.value.isEdit = true
  dialog.value.form = {
    id: schema.id,
    name: schema.name,
    signers: schema.signers?.map(s => ({ id: s.user_id, name: getUserName(s.user_id) })) || []
  }
  dialog.value.visible = true
}

const closeDialog = () => {
  dialog.value.visible = false
  dialog.value.loading = false
}

// ── Lifecycle ─────────────────────────────────────────────
onMounted(() => {
  fetchSchemas()
  fetchUsers()
})
</script>