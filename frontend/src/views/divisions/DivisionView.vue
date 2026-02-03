<template>
  <v-container>
    <v-card elevation="2">
      <v-card-item class="py-4">
        <div class="d-flex justify-space-between align-center">
          <span class="text-h6 font-weight-bold">Kelola Divisi</span>
          <v-btn color="primary" prepend-icon="mdi-plus" @click="openDialog()">
            Tambah Divisi
          </v-btn>
        </div>
      </v-card-item>

      <v-divider />

      <v-data-table
        :headers="headers"
        :items="divisiStore.items"
        :loading="divisiStore.loading"
        item-key="id"
        hover
      >
        <template v-slot:item.actions="{ item }">
          <v-tooltip text="Edit" location="top">
            <template v-slot:activator="{ props }">
              <v-btn 
                icon 
                size="small" 
                variant="text" 
                color="blue" 
                v-bind="props" 
                @click="openDialog(item)"
              >
                <v-icon>mdi-pencil</v-icon>
              </v-btn>
            </template>
          </v-tooltip>

          <v-tooltip text="Hapus" location="top">
            <template v-slot:activator="{ props }">
              <v-btn
                icon
                size="small"
                variant="text"
                color="red"
                v-bind="props"
                @click="confirmDelete(item)"
              >
                <v-icon>mdi-delete</v-icon>
              </v-btn>
            </template>
          </v-tooltip>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="500" persistent>
      <v-card>
        <v-card-title class="text-h6 pa-4 bg-primary text-white">
          {{ isEdit ? "Edit Divisi" : "Tambah Divisi Baru" }}
        </v-card-title>

        <v-card-text class="pt-4">
          <v-form @submit.prevent="submit">
            
            <v-text-field
              label="Kode Divisi"
              v-model="form.code"
              variant="outlined"
              density="compact"
              color="primary"
              placeholder="Contoh: IT, HRD, FINANCE"
              required
              class="mb-2"
            />

            <v-text-field
              label="Nama Divisi"
              v-model="form.name"
              variant="outlined"
              density="compact"
              color="primary"
              required
              class="mb-2"
            />

            <v-textarea
              label="Deskripsi"
              v-model="form.description"
              variant="outlined"
              density="compact"
              color="primary"
              rows="3"
            />

          </v-form>
        </v-card-text>

        <v-divider></v-divider>

        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="outlined" color="grey" @click="closeDialog">Batal</v-btn>
          <v-btn color="primary" variant="flat" :loading="divisiStore.loading" @click="submit">
            Simpan
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from "vue"
// Pastikan path import ini sesuai dengan lokasi file store Anda
import { useDivisiStore } from "@/stores/divisions.store.js" 

const divisiStore = useDivisiStore()

const dialog = ref(false)
const isEdit = ref(false)
const selectedId = ref(null)

// State Form (Ditambah 'code')
const form = ref({
  code: "",
  name: "",
  description: ""
})

// Headers (Ditambah 'code')
const headers = [
  { title: "Kode", key: "code", align: 'start' },
  { title: "Nama Divisi", key: "name" },
  { title: "Deskripsi", key: "description" },
  { title: "Aksi", key: "actions", sortable: false, align: 'end' }
]

onMounted(() => {
  divisiStore.fetchDivisi()
})

/* ================================
   OPEN DIALOG
================================ */
const openDialog = (divisi = null) => {
  if (divisi) {
    isEdit.value = true
    selectedId.value = divisi.id

    // Load data ke form
    form.value = {
      code: divisi.code,
      name: divisi.name,
      description: divisi.description
    }
  } else {
    resetForm()
  }

  dialog.value = true
}

/* ================================
   CLOSE + RESET
================================ */
const closeDialog = () => {
  dialog.value = false
  setTimeout(() => resetForm(), 300)
}

const resetForm = () => {
  isEdit.value = false
  selectedId.value = null
  form.value = {
    code: "",
    name: "",
    description: ""
  }
}

/* ================================
   SUBMIT
================================ */
const submit = async () => {
  // Validasi
  if (!form.value.code || !form.value.name) {
    alert("Kode dan Nama Divisi wajib diisi!")
    return
  }

  try {
    if (isEdit.value) {
      // Panggil action updateDivision
      await divisiStore.updateDivision(selectedId.value, form.value)
    } else {
      // Panggil action createDivision
      await divisiStore.createDivision(form.value)
    }
    closeDialog()
    
    // Refresh data tabel
    await divisiStore.fetchDivisi()
  } catch (error) {
    console.error("Gagal menyimpan divisi", error)
    alert(error.response?.data?.message || "Gagal menyimpan data.")
  }
}

/* ================================
   DELETE
================================ */
const confirmDelete = async (item) => {
  if (confirm(`Hapus divisi "${item.name}"?`)) {
    try {
      // Panggil action deleteDivision
      await divisiStore.deleteDivision(item.id)
      await divisiStore.fetchDivisi() // Refresh data
    } catch (error) {
      alert("Gagal menghapus divisi. Mungkin sedang digunakan oleh user.")
    }
  }
}
</script>