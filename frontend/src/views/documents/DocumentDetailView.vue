<template>
  <v-container fluid>
    <h2>{{ doc?.title }}</h2>
    <div>
      <v-chip
          class="mb-2"
          :color="statusColor"
          label
          variant="flat"
        >
          Status: {{ doc?.status }}
      </v-chip>
    </div>

    <div v-if="loading">Loading PDF...</div>
    <div
      v-if="pdfBlobUrl"
      ref="pdfWrapper"
      class="pdf-wrapper"
    >
      <PdfEmbed
        :source="pdfBlobUrl"
        style="height: 80vh"
      />
    </div>

  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import PdfEmbed from 'vue-pdf-embed'
import api from '@/services/api'

/* ===============================
 * ROUTE
 * =============================== */
const route = useRoute()
const doc = ref(null)
const loading = ref(false)
const pdfBlobUrl = ref(null)


const userSignatureUrl = ref(null)

/* ===============================
 * FETCH DATA
 * =============================== */
const fetchDocument = async () => {
  const { data } = await api.get(`/documents/${route.params.id}`)
  doc.value = data.data
}

const fetchPdf = async () => {
  const response = await api.get(
    `/documents/${route.params.id}/file`,
    { responseType: 'arraybuffer' }
  )

  const blob = new Blob([response.data], {
    type: 'application/pdf',
  })

  if (pdfBlobUrl.value) {
    URL.revokeObjectURL(pdfBlobUrl.value)
  }
  pdfBlobUrl.value = URL.createObjectURL(blob)

}

const fetchUserSignature = async () => {
  const { data } = await api.get('/auth/me')

  if (!data.data?.sign) return

  // ⛔ JANGAN pakai VITE_API_URL
  userSignatureUrl.value =
    import.meta.env.VITE_BASE_URL + data.data.sign
}

/* ===============================
 * LIFECYCLE
 * =============================== */
onMounted(async () => {
  loading.value = true

  await Promise.all([
    fetchDocument(),
    fetchPdf(),
    fetchUserSignature(),
  ])

  loading.value = false
})
import { computed } from 'vue'

const statusColor = computed(() => {
  const status = doc.value?.status?.toLowerCase()

  switch (status) {
    case 'draft':
      return 'grey'
    case 'rejected':
      return 'error'
    case 'signed':
      return 'success'
    case 'pending':
      return 'warning'
    case 'in_progress':
    case 'inprogress':
      return 'primary'
    default:
      return 'grey'
  }
})


</script>

<style scoped>
.pdf-wrapper {
  position: relative;
}

</style>
