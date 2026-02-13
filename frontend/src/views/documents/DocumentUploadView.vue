<template>
  <v-container>

    <!-- SNACKBAR -->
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
        Upload single file, merge multiple files into one PDF, or upload many files at once
      </div>
    </div>

    <v-card class="mx-auto" max-width="800">

      <!-- TABS -->
      <v-tabs v-model="tab" color="primary" align-tabs="center">
        <v-tab value="single">Single File</v-tab>
        <v-tab value="merge">Merge Multiple Files</v-tab>
        <v-tab value="multiple">Multiple Upload</v-tab>
      </v-tabs>

      <v-card-text class="mt-4">
        <v-window v-model="tab">

          <!-- SINGLE -->
          <v-window-item value="single">
            <v-alert type="info" variant="tonal" class="mb-4" text="Upload file PDF." />

            <v-file-input
              v-model="singleFile"
              label="Select PDF Document"
              accept="application/pdf"
              variant="outlined"
              prepend-inner-icon="mdi-file-pdf-box"
              show-size
            />
          </v-window-item>

          <!-- MERGE -->
          <v-window-item value="merge">
            <v-alert
              type="info"
              variant="tonal"
              class="mb-4"
              text="Select multiple files. The order determines the page order in final PDF."
            />

            <v-text-field
              v-model="title"
              label="Document Title"
              variant="outlined"
              prepend-inner-icon="mdi-format-title"
              class="mb-4"
              :rules="[v => !!v || 'Title is required']"
            />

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
            />

            <v-list v-if="filesList.length > 0" border rounded class="mb-4">
              <v-list-subheader>Files to Merge (Top to Bottom)</v-list-subheader>

              <v-list-item v-for="(file, index) in filesList" :key="index">
                <template #prepend>
                  <v-chip size="small" color="primary" class="mr-2">{{ index + 1 }}</v-chip>
                </template>

                <v-list-item-title>{{ file.name }}</v-list-item-title>
                <v-list-item-subtitle>
                  {{ (file.size / 1024).toFixed(2) }} KB
                </v-list-item-subtitle>

                <template #append>
                  <v-btn icon="mdi-close" size="small" variant="text" color="error" @click="removeFile(index)" />
                </template>
              </v-list-item>
            </v-list>
          </v-window-item>

          <!-- MULTIPLE UPLOAD -->
          <v-window-item value="multiple">
            <v-alert
              type="info"
              variant="tonal"
              class="mb-4"
              text="Upload multiple files separately (no merge)."
            />

            <v-file-input
              v-model="bulkFiles"
              label="Select Many PDFs"
              accept="application/pdf"
              variant="outlined"
              prepend-inner-icon="mdi-upload-multiple"
              multiple
              chips
              show-size
            />

            <v-list v-if="bulkFiles.length" border rounded class="mt-4">
              <v-list-item v-for="(file,i) in bulkFiles" :key="i">
                <v-list-item-title>{{ file.name }}</v-list-item-title>
                <v-list-item-subtitle>
                  {{ (file.size/1024).toFixed(2) }} KB
                </v-list-item-subtitle>
              </v-list-item>
            </v-list>
          </v-window-item>

        </v-window>
      </v-card-text>

      <v-divider />

      <v-card-actions class="pa-4">
        <v-spacer />

        <!-- Cancel langsung ke Draft -->
        <v-btn variant="text" @click="goToDraft">
          Cancel
        </v-btn>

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
import { useRouter } from 'vue-router'
import api from '@/services/api'
import { PDFDocument } from 'pdf-lib'

const router = useRouter()
const loading = ref(false)

const snackbar = ref({ show: false, text: '', color: 'success' })
const showSuccess = msg => snackbar.value = { show: true, text: msg, color: 'success' }
const showError = msg => snackbar.value = { show: true, text: msg, color: 'error' }

const tab = ref('single')
const title = ref('')

/* STATES */
const singleFile = ref(null)
const multipleFiles = ref([])
const filesList = ref([])
const bulkFiles = ref([])

/* HANDLE MERGE FILES */
const handleFilesSelected = files => {
  if (files?.length) {
    filesList.value = [...filesList.value, ...files]
    multipleFiles.value = []
  }
}

const removeFile = index => filesList.value.splice(index, 1)

/* VALIDASI */
const canUpload = computed(() => {
  if (tab.value === 'single') return !!singleFile.value
  if (tab.value === 'merge') return !!title.value && filesList.value.length > 0
  if (tab.value === 'multiple') return bulkFiles.value.length > 0
  return false
})

/* HELPER UPLOAD */
const uploadSingle = (file, titleName) => {
  const form = new FormData()
  form.append('title', titleName)
  form.append('file', file)
  return api.post('/documents', form, { headers: { 'Content-Type': 'multipart/form-data' } })
}

/* MAIN PROCESS */
const processUpload = async () => {
  loading.value = true
  try {
    // SINGLE
    if (tab.value === 'single') {
      const file = Array.isArray(singleFile.value) ? singleFile.value[0] : singleFile.value
      await uploadSingle(file, file.name)
      showSuccess('Document uploaded successfully')
    }

    // MERGE
    else if (tab.value === 'merge') {
      const merged = await mergePdfs(filesList.value)
      if (!merged) throw new Error('Merge failed')
      await uploadSingle(merged, title.value)
      showSuccess('Merged document uploaded successfully')
    }

    // MULTIPLE
    else if (tab.value === 'multiple') {
      let success = 0, failed = 0
      for (const file of bulkFiles.value) {
        try { await uploadSingle(file, file.name); success++ }
        catch { failed++ }
      }
      failed === 0
        ? showSuccess(`${success} files uploaded successfully`)
        : showError(`${success} success, ${failed} failed`)
    }

    // RESET FORM
    singleFile.value = null
    multipleFiles.value = []
    filesList.value = []
    bulkFiles.value = []
    title.value = ''

    // Langsung ke halaman Draft setelah sukses
    setTimeout(() => goToDraft(), 1200)

  } catch (err) {
    showError(err?.response?.data?.message || err.message || 'Upload failed')
  } finally {
    loading.value = false
  }
}

/* MERGE PDF */
const mergePdfs = async (files) => {
  try {
    const mergedPdf = await PDFDocument.create()

    for (const file of files) {
      const arrayBuffer = await file.arrayBuffer()
      const pdf = await PDFDocument.load(arrayBuffer)
      const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices())
      pages.forEach(p => mergedPdf.addPage(p))
    }

    const bytes = await mergedPdf.save()
    return new File([bytes], `${title.value.replace(/\s+/g, '_')}_merged.pdf`, { type: 'application/pdf' })

  } catch (e) {
    showError('Gagal menggabungkan PDF. Pastikan file valid / tidak terenkripsi.')
    return null
  }
}

/* NAVIGASI KE DRAFT */
const goToDraft = () => {
  router.push('/documents/draft') // ← GANTI SESUAI ROUTE HALAMAN DRAFT KAMU
  // Contoh alternatif:
  // router.push({ name: 'DocumentDraftView' })
  // router.push('/documents/draft')
}
</script>