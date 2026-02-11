<template>
  <v-container>
    <v-snackbar
  v-model="snackbar.show"
  :color="snackbar.color"
  timeout="3500"
  location="top right"
>
  {{ snackbar.text }}
</v-snackbar>

    <div class="mb-4">
      <h2>Upload Document</h2>
      <div class="text-caption text-grey">
        Upload single file or merge multiple files into one PDF
      </div>
    </div>

    <v-card class="mx-auto" max-width="800">
      <v-tabs
        v-model="tab"
        color="primary"
        align-tabs="center"
      >
        <v-tab value="single">Single File</v-tab>
        <v-tab value="merge">Merge Multiple Files</v-tab>
      </v-tabs>

      <v-card-text class="mt-4">
        <v-window v-model="tab">
          <v-window-item value="single">
            <v-alert
              type="info"
              variant="tonal"
              class="mb-4"
              text="Upload file PDF."
            ></v-alert>
            <v-file-input
              v-model="singleFile"
              label="Select PDF Document"
              accept="application/pdf"
              variant="outlined"
              prepend-inner-icon="mdi-file-pdf-box"
              show-size
            ></v-file-input>
          </v-window-item>

          <v-window-item value="merge">
            <v-alert
              type="info"
              variant="tonal"
              class="mb-4"
              text="Select multiple files. The order below determines the order of the pages in the final PDF."
            ></v-alert>
            <v-text-field
              v-model="title"
              label="Document Title"
              variant="outlined"
              prepend-inner-icon="mdi-format-title"
              class="mb-4"
              :rules="[v => !!v || 'Title is required']"
            ></v-text-field>
            <v-file-input
              v-model="multipleFiles"
              label="Select Multiple PDFs"
              accept="application/pdf"
              variant="outlined"
              prepend-inner-icon="mdi-file-multiple"
              multiple
              chips
              show-size
              @update:modelValue="handleFilesSelected"
            ></v-file-input>

            <v-list v-if="filesList.length > 0" border rounded class="mb-4">
              <v-list-subheader>Files to Merge (Top to Bottom)</v-list-subheader>
              <v-list-item
                v-for="(file, index) in filesList"
                :key="index"
              >
                <template #prepend>
                  <v-chip size="small" color="primary" class="mr-2">{{ index + 1 }}</v-chip>
                </template>
                <v-list-item-title>{{ file.name }}</v-list-item-title>
                <v-list-item-subtitle>{{ (file.size / 1024).toFixed(2) }} KB</v-list-item-subtitle>
                
                <template #append>
                  <v-btn icon="mdi-close" size="small" variant="text" color="error" @click="removeFile(index)"></v-btn>
                </template>
              </v-list-item>
            </v-list>
          </v-window-item>

        </v-window>
      </v-card-text>

      <v-divider></v-divider>

      <v-card-actions class="pa-4">
        <v-spacer></v-spacer>
        <v-btn variant="text" @click="router.back()">Cancel</v-btn>
        
        <v-btn
          color="primary"
          variant="elevated"
          :loading="loading"
          @click="processUpload"
          :disabled="!canUpload"
        >
          {{ tab === 'merge' ? 'Merge & Upload' : 'Upload' }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, computed } from 'vue'
import api from '@/services/api'
import { useRouter } from 'vue-router'
import { PDFDocument } from 'pdf-lib' // Import Library

const router = useRouter()
const loading = ref(false)
const snackbar = ref({
  show: false,
  text: '',
  color: 'success'
})

const showSuccess = (msg) => {
  snackbar.value = { show: true, text: msg, color: 'success' }
}

const showError = (msg) => {
  snackbar.value = { show: true, text: msg, color: 'error' }
}

const tab = ref('single')
const title = ref('')

// State untuk Single
const singleFile = ref(null)

// State untuk Multiple
const multipleFiles = ref([]) // Raw input dari v-file-input
const filesList = ref([])     // Array file yang bisa dimanipulasi (hapus/urutkan)

// Logic: Saat user memilih file di mode multiple
const handleFilesSelected = (files) => {
  if (files && files.length > 0) {
    // Tambahkan file baru ke list yang sudah ada (spread operator)
    filesList.value = [...filesList.value, ...files]
    // Reset input agar bisa nambah lagi kalau mau
    multipleFiles.value = [] 
  }
}

const removeFile = (index) => {
  filesList.value.splice(index, 1)
}

// Validasi Tombol Upload
const canUpload = computed(() => {
  // SINGLE → tidak perlu title
  if (tab.value === 'single') {
    return !!singleFile.value
  }

  // MERGE → wajib title + minimal 1 file
  if (tab.value === 'merge') {
    return !!title.value && filesList.value.length > 0
  }

  return false
})


// --- LOGIC UTAMA ---
const processUpload = async () => {
  loading.value = true
  
  try {
    let finalFile = null

    if (tab.value === 'single') {
      finalFile = Array.isArray(singleFile.value) ? singleFile.value[0] : singleFile.value
    } 
    else {
      finalFile = await mergePdfs(filesList.value)
    }

    if (!finalFile) throw new Error("File processing failed")

    const form = new FormData()
    form.append('title', title.value || finalFile.name)
    form.append('file', finalFile)

    await api.post('/documents', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })

    // 🔔 tampilkan sukses
    showSuccess('Document uploaded successfully')

    // reset form
    singleFile.value = null
    multipleFiles.value = []
    filesList.value = []
    title.value = ''

    // pindah halaman setelah user sempat lihat notif
    setTimeout(() => {
      router.push({ name: 'documents-all' })
    }, 900)

  } catch (err) {
    console.error('Upload error:', err)

    const message =
      err?.response?.data?.message ||
      err.message ||
      'Upload failed'

    showError(message)
  } finally {
    loading.value = false
  }
}


// --- FUNGSI MERGE PDF (FRONTEND SIDE) ---
const mergePdfs = async (files) => {
  try {
    // 1. Buat Dokumen Kosong Baru
    const mergedPdf = await PDFDocument.create()

    // 2. Loop setiap file yang dipilih
    for (const file of files) {
      // Baca file sebagai ArrayBuffer
      const arrayBuffer = await file.arrayBuffer()
      
      // Load PDF tersebut
      const pdf = await PDFDocument.load(arrayBuffer)
      
      // Copy seluruh halaman dari PDF sumber ke PDF baru
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices())
      
      // Tempel halaman ke PDF baru
      copiedPages.forEach((page) => mergedPdf.addPage(page))
    }

    // 3. Simpan PDF baru sebagai Bytes
    const mergedPdfBytes = await mergedPdf.save()

    // 4. Convert Bytes kembali menjadi File Object agar bisa diupload via FormData
    const mergedFileName = `${title.value.replace(/\s+/g, '_')}_merged.pdf`
    
    return new File([mergedPdfBytes], mergedFileName, { type: 'application/pdf' })

  } catch (error) {
    console.error("Error merging PDFs:", error)
    alert("Gagal menggabungkan PDF. Pastikan semua file adalah PDF valid/tidak terenkripsi.")
    return null
  }
}
</script>