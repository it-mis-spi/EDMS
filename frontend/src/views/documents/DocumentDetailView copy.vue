<template>
  <v-container fluid>
    <h2>{{ doc?.title }}</h2>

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

      <!-- SIGNATURE BOX -->
      <div
        v-if="userSignatureUrl"
        ref="signature"
        class="signature-box"
        :style="{
          left: sigX + 'px',
          top: sigY + 'px',
          width: sigWidth + 'px'
        }"
        @mousedown="startDrag"
      >
        <img :src="userSignatureUrl" />

        <!-- resize handle -->
        <div
          class="resize-handle"
          @mousedown.stop="startResize"
        />
      </div>


    </div>

    <v-btn
      color="primary"
      class="mt-4"
      :disabled="!userSignatureUrl"
      @click="signDocument"
    >
      Sign Document
    </v-btn>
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

/* ===============================
 * STATE
 * =============================== */
const doc = ref(null)
const loading = ref(false)
const pdfBlobUrl = ref(null)

const pdfWrapper = ref(null)
const signature = ref(null)

const userSignatureUrl = ref(null)
const sigHeight = ref(0) // auto by ratio


/* posisi signature (awal) */
const sigX = ref(120)
const sigY = ref(120)

/* drag helper */
let startX = 0
let startY = 0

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

/* ===============================
 * DRAG LOGIC
 * =============================== */
const startDrag = (e) => {
  startX = e.clientX - sigX.value
  startY = e.clientY - sigY.value

  window.addEventListener('mousemove', onDrag)
  window.addEventListener('mouseup', stopDrag)
}

const onDrag = (e) => {
  sigX.value = e.clientX - startX
  sigY.value = e.clientY - startY
}

const stopDrag = () => {
  window.removeEventListener('mousemove', onDrag)
  window.removeEventListener('mouseup', stopDrag)
}

/* ===============================
 * SIGN DOCUMENT
 * =============================== */
const getPdfCanvas = () => {
  return pdfWrapper.value?.querySelector('canvas')
}

const signDocument = async () => {
  const canvas = getPdfCanvas()
  const sigEl = signature.value

  if (!canvas || !sigEl) {
    alert('PDF or signature not ready')
    return
  }

  const canvasRect = canvas.getBoundingClientRect()
  const sigRect = sigEl.getBoundingClientRect()

  const xRelative = sigRect.left - canvasRect.left
  const yRelative = sigRect.top - canvasRect.top

  const xRatio = xRelative / canvasRect.width
  const yRatio = yRelative / canvasRect.height
  const widthRatio = sigRect.width / canvasRect.width

  if (
    xRatio < 0 || xRatio > 1 ||
    yRatio < 0 || yRatio > 1
  ) {
    alert('Signature outside document area')
    return
  }

  await api.post(`/signatures/${route.params.id}/sign`, {
    page: 1,
    xRatio,
    yRatio,
    widthRatio,
  })

  await fetchPdf()
  alert('Document signed successfully')
}



const sigWidth = ref(160)
let startResizeX = 0
let startWidth = 0

const startResize = (e) => {
  startResizeX = e.clientX
  startWidth = sigWidth.value

  window.addEventListener('mousemove', onResize)
  window.addEventListener('mouseup', stopResize)
}

const onResize = (e) => {
  const delta = e.clientX - startResizeX
  sigWidth.value = Math.max(80, startWidth + delta)
}

const stopResize = () => {
  window.removeEventListener('mousemove', onResize)
  window.removeEventListener('mouseup', stopResize)
}

</script>

<style scoped>
.pdf-wrapper {
  position: relative;
}

.signature-box {
  position: absolute;
  cursor: move;
  user-select: none;
  border: 2px dashed red;
  background: rgba(255, 0, 0, 0.08);
  box-sizing: border-box;
}

.signature-box img {
  width: 100%;
  height: auto;
  display: block;
  pointer-events: none;
}

/* resize corner */
.resize-handle {
  position: absolute;
  right: -6px;
  bottom: -6px;
  width: 14px;
  height: 14px;
  background: red;
  cursor: se-resize;
}




</style>
