<template>
  <v-container fluid>
    <div class="d-flex align-center mb-4">
      <h2 class="mr-4">{{ doc?.title }}</h2>
      <v-chip :color="canSign ? 'orange' : 'green'" label>Status: {{ doc?.status }}</v-chip>
    </div>

    <div 
      v-if="canSign" 
      class="pdf-toolbox"
      @mousedown="startDragToolbox"
      :style="{ 
        top: toolboxPosition.y + 'px', 
        left: toolboxPosition.x + 'px',
        cursor: isToolboxDragging ? 'grabbing' : 'grab',
        position: 'fixed',
        zIndex: 1000,
        userSelect: 'none' 
      }"
    >
      <v-card 
        elevation="4" 
        class="pa-2 d-flex flex-column align-center gap-1" 
        width="120" 
        rounded="lg"
        @mousedown.stop 
      >
        <div 
          class="drag-handle mb-2 bg-grey-lighten-3 w-100 text-center rounded py-1" 
          style="cursor: grab;"
          @mousedown="startDragToolbox"
        >
          <v-icon size="small">mdi-drag</v-icon>
        </div>
        
        <v-tooltip location="right" text="Sign Utama">
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              :color="activeTool === 'signature' ? 'orange' : 'blue-grey-lighten-4'"
              icon
              size="small"
              rounded="lg"
              class="mb-1"
              @click="selectTool('signature')"
              :disabled="isPlacing || !userSignatureUrl"
            >
              <v-icon color="blue-grey-darken-3">mdi-fountain-pen-tip</v-icon>
            </v-btn>
          </template>
        </v-tooltip>

        <v-tooltip location="right" text="Sign 2 / Paraf">
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              :color="activeTool === 'signature2' ? 'orange' : 'blue-grey-lighten-4'"
              icon
              size="small"
              rounded="lg"
              class="mb-1"
              @click="selectTool('signature2')"
              :disabled="isPlacing || !userSignature2Url"
            >
              <v-icon color="blue-grey-darken-3">mdi-draw</v-icon>
            </v-btn>
          </template>
        </v-tooltip>

        <v-tooltip location="right" text="Stamp">
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              :color="activeTool === 'stamp' ? 'orange' : 'blue-grey-lighten-4'"
              icon
              size="small"
              rounded="lg"
              class="mb-1"
              @click="selectTool('stamp')"
              :disabled="isPlacing || !userStampUrl"
            >
              <v-icon color="blue-darken-2">mdi-seal</v-icon>
            </v-btn>
          </template>
        </v-tooltip>

        <v-tooltip location="right" text="Reject Stamp">
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              :color="activeTool === 'reject_stamp' ? 'red' : 'red-lighten-4'"
              icon
              size="small"
              rounded="lg"
              class="mb-1"
              @click="openRejectDialog"
              :disabled="isPlacing"
            >
              <v-icon color="red-darken-4">mdi-alert-octagon</v-icon>
            </v-btn>
          </template>
        </v-tooltip>

        <v-divider class="w-100 my-1"></v-divider>

        <v-tooltip location="right" text="Insert Name">
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              :color="activeTool === 'name' ? 'orange' : 'blue-grey-lighten-5'"
              icon
              size="small"
              rounded="lg"
              class="mb-1"
              @click="selectTool('name')"
              :disabled="isPlacing"
            >
              <v-icon color="blue-darken-2">mdi-account</v-icon>
            </v-btn>
          </template>
        </v-tooltip>

        <v-tooltip location="right" text="Insert Date">
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              :color="activeTool === 'date' ? 'orange' : 'blue-grey-lighten-5'"
              icon
              size="small"
              rounded="lg"
              class="mb-1"
              @click="selectTool('date')"
              :disabled="isPlacing"
            >
              <v-icon color="green-darken-2">mdi-calendar-today</v-icon>
            </v-btn>
          </template>
        </v-tooltip>

        <v-tooltip location="right" text="Manual Text">
           <template #activator="{ props }">
             <v-btn
              v-bind="props"
              :color="activeTool === 'text' ? 'orange' : 'blue-grey-lighten-5'"
              icon
              size="small"
              rounded="lg"
              class="mb-1"
              @click="selectTool('text')"
              :disabled="isPlacing"
            >
              <v-icon color="purple-darken-2">mdi-format-text</v-icon>
            </v-btn>
           </template>
        </v-tooltip>

        <v-divider class="w-100 my-1"></v-divider>

        <div class="w-100 px-1">
          <div class="text-caption text-center font-weight-bold mb-1" style="font-size: 10px;">SIZE: {{ globalFontSize }}</div>
          <v-number-input
            v-model="globalFontSize"
            :min="8"
            :max="30"
            :step="1"
            control-variant="stacked"
            hide-details
            color="#BDBDBD"
          />
        </div>
        
        <v-divider class="my-2 w-100"></v-divider>

        <v-btn
          color="primary"
          block
          size="small"
          :disabled="placedElements.length === 0 || isPlacing"
          @click="saveAllElements"
          class="text-none font-weight-bold"
        >
          SAVE
          <v-badge
             v-if="placedElements.length > 0"
             :content="placedElements.length"
             color="white"
             text-color="primary"
             inline
             class="ml-1"
          />
        </v-btn>
      </v-card>
    </div>

    <v-dialog v-model="rejectDialog" max-width="400">
      <v-card>
        <v-card-title class="bg-red text-white">Reject Document</v-card-title>
        <v-card-text class="pt-4">
          <p class="mb-2 text-body-2">Masukkan alasan penolakan:</p>
          <v-textarea
          v-model="rejectNote"
          label="Reason / Note"
          variant="outlined"
          rows="3"
          auto-grow
          counter="99"
          maxlength="99"
          :rules="[v => v.length <= 99 || 'Maksimal 99 karakter']"
        ></v-textarea>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn variant="text" @click="rejectDialog = false">Cancel</v-btn>
          <v-btn color="red" variant="elevated" @click="confirmReject">Create Stamp</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <div
      v-if="pdfBlobUrl"
      ref="pdfWrapper"
      class="pdf-wrapper"
      :class="{ 'cursor-stamp': isPlacing }"
      @mousemove="handleMouseMove"
      @click="placeToDraft"
    >
      <PdfEmbed :source="pdfBlobUrl" :render-text-layer="false" />

      <div
        v-if="isPlacing"
        class="element-box ghost-mode"
        :class="{ 
            'text-type': ['text', 'name', 'date'].includes(activeTool),
            'reject-type': activeTool === 'reject_stamp' 
        }"
        :style="{ 
          left: tempX + 'px', 
          top: tempY + 'px', 
          width: tempWidth + 'px',
          fontSize: globalFontSize + 'px' 
        }"
      >
        <img v-if="activeTool === 'signature'" :src="userSignatureUrl" />
        <img v-else-if="activeTool === 'signature2'" :src="userSignature2Url" />
        <img v-else-if="activeTool === 'stamp'" :src="userStampUrl" />
        
        <div v-else-if="activeTool === 'reject_stamp'" class="reject-content">
           <div class="reject-header">REJECTED</div>
           <div class="reject-body">{{ tempTextContent }}</div>
        </div>

        <div v-else-if="activeTool === 'name'" class="text-content">{{ userFull_Name }}</div>
        <div v-else-if="activeTool === 'date'" class="text-content">{{ getTodayFormatted() }}</div>
        <div v-else class="text-content">Type here...</div>
      </div>

      <div
        v-for="(el, index) in placedElements"
        :key="index"
        class="element-box placed"
        :class="{ 
            'text-type': ['text', 'name', 'date'].includes(el.type),
            'reject-type': el.type === 'reject_stamp' 
        }"
        :style="{ 
          left: el.x + 'px', 
          top: el.y + 'px', 
          width: el.width + 'px',
          fontSize: el.fontSize + 'px' 
        }"
        @mousedown.capture="prepareDrag($event, index)"

      >
        <div class="sig-floating-actions">
          <v-btn color="error" icon="mdi-delete" size="x-small" @click.stop="removeElement(index)"></v-btn>
        </div>

        <img v-if="el.type === 'signature'" :src="userSignatureUrl" />
        <img v-else-if="el.type === 'signature2'" :src="userSignature2Url" />
        <img v-else-if="el.type === 'stamp'" :src="userStampUrl" />
        
        <div v-else-if="el.type === 'reject_stamp'" class="reject-content">
           <div class="reject-header">REJECTED</div>
           <div class="reject-body" style="white-space: pre-wrap;">{{ el.content }}</div>
        </div>

        <div 
          v-else 
          class="text-content"
          :class="{ 'editable-text': el.type === 'text' }"
          :contenteditable="el.type === 'text'"
          v-editable="el.content"
          @input="updateText($event, index)"
          :data-placeholder="el.type === 'text' ? 'Type text here...' : ''"
        >
        </div>
        
        <div v-if="['signature','signature2','stamp','reject_stamp'].includes(el.type)" class="resize-handle" @mousedown.stop="startResize($event, index)"></div>
      </div>
    </div>
  </v-container>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useDocumentStore } from '@/stores/document.store' 
import { useRoute } from 'vue-router'
import PdfEmbed from 'vue-pdf-embed'
import api from '@/services/api'

// Directive v-editable
const vEditable = {
  mounted(el, binding) { el.innerText = binding.value || '' },
  updated(el, binding) { if (el.innerText !== binding.value) el.innerText = binding.value || '' }
}

const getTodayFormatted = () => {
  const d = new Date()
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  return `${day}/${month}/${year}`
}

const route = useRoute()
const doc = ref(null)
const loading = ref(false)
const docStore = useDocumentStore()
const pdfBlobUrl = ref(null)
const userSignatureUrl = ref(null)
const userSignature2Url = ref(null)
const userStampUrl = ref(null)
const userName = ref('')
const userFull_Name = ref('')
const pdfWrapper = ref(null)

// --- STATE ---
const activeTool = ref(null)
const isPlacing = ref(false)
const globalFontSize = ref(12) // Default font size
const placedElements = ref([])
const tempTextContent = ref('') // Untuk menyimpan teks reject yang sudah diformat

// Drag & Drop Preview State
const tempX = ref(0)
const tempY = ref(0)
const tempWidth = ref(150)

// Reject State
const rejectDialog = ref(false)
const rejectNote = ref('')

const canSign = computed(() => ['draft', 'pending', 'in_progress'].includes(doc.value?.status))


// --- REJECT LOGIC ---
const openRejectDialog = () => {
  if (isPlacing.value) return
  rejectNote.value = ''
  rejectDialog.value = true
}

const confirmReject = () => {
  if (!rejectNote.value.trim()) {
    alert('Please enter a note')
    return
  }

  const today = getTodayFormatted()
  // Format Stamp: By: Name [Enter] Date: DD/MM/YYYY [Enter] Note: ...
  const stampContent = `By: ${userFull_Name.value}\nDate: ${today}\nNote: ${rejectNote.value}`

  activeTool.value = 'reject_stamp'
  tempTextContent.value = stampContent
  
  isPlacing.value = true
  tempWidth.value = 220 
  rejectDialog.value = false
}

// --- TOOL SELECTION ---
const selectTool = (tool) => {
  activeTool.value = tool
  isPlacing.value = true
  // Atur lebar default
  if (tool === 'reject_stamp') tempWidth.value = 220
  else if (['text', 'date', 'name'].includes(tool)) tempWidth.value = 180
  else if (tool === 'stamp') tempWidth.value = 120
  else tempWidth.value = 160
}

const handleMouseMove = (e) => {
  if (!isPlacing.value || !pdfWrapper.value) return
  const rect = pdfWrapper.value.getBoundingClientRect()
  tempX.value = e.clientX - rect.left - (tempWidth.value / 2)
  tempY.value = e.clientY - rect.top - 20
}

const placeToDraft = () => {
  if (!isPlacing.value) return

  let contentToSave = null
  
  if (activeTool.value === 'reject_stamp') {
    contentToSave = tempTextContent.value
  } else if (activeTool.value === 'name') {
    contentToSave = userFull_Name.value
  } else if (activeTool.value === 'date') {
    contentToSave = getTodayFormatted()
  } else if (activeTool.value === 'text') {
    contentToSave = ''
  } else if (activeTool.value === 'stamp') {
    contentToSave = userStampUrl.value
  }

  placedElements.value.push({
    type: activeTool.value,
    content: contentToSave,
    x: tempX.value,
    y: tempY.value,
    width: tempWidth.value,
    fontSize: globalFontSize.value
  })

  isPlacing.value = false
  activeTool.value = null
  tempTextContent.value = ''
}

const updateText = (e, index) => {
  placedElements.value[index].content = e.target.innerText
}

const removeElement = (index) => {
  placedElements.value.splice(index, 1)
}

/* ================= DRAG & RESIZE ================= */
let dragIdx = -1
let startMouseX = 0
let startMouseY = 0
let startElX = 0
let startElY = 0
let isDragging = false
const DRAG_THRESHOLD = 4

const prepareDrag = (e, index) => {

  if (e.target.closest('.sig-floating-actions')) return
  if (e.target.closest('.resize-handle')) return

  dragIdx = index
  startMouseX = e.clientX
  startMouseY = e.clientY
  startElX = placedElements.value[index].x
  startElY = placedElements.value[index].y
  isDragging = false

  window.addEventListener('mousemove', detectDrag)
  window.addEventListener('mouseup', cancelPrepare)
}

const detectDrag = (e) => {
  if (dragIdx === -1) return

  const dx = Math.abs(e.clientX - startMouseX)
  const dy = Math.abs(e.clientY - startMouseY)

  if (!isDragging && dx < DRAG_THRESHOLD && dy < DRAG_THRESHOLD) return

  if (!isDragging) {
    isDragging = true
    window.removeEventListener('mousemove', detectDrag)
    window.addEventListener('mousemove', onDrag)
    window.addEventListener('mouseup', stopDrag)
  }
}

const onDrag = (e) => {
  if (dragIdx === -1) return

  placedElements.value[dragIdx].x = startElX + (e.clientX - startMouseX)
  placedElements.value[dragIdx].y = startElY + (e.clientY - startMouseY)
}

const cancelPrepare = () => {
  window.removeEventListener('mousemove', detectDrag)
  window.removeEventListener('mouseup', cancelPrepare)
  dragIdx = -1
}

const stopDrag = () => {
  window.removeEventListener('mousemove', onDrag)
  window.removeEventListener('mouseup', stopDrag)
  dragIdx = -1
}


let resizeIdx = -1, startRMouseX = 0, startWidth = 0
const startResize = (e, index) => {
  resizeIdx = index
  startRMouseX = e.clientX
  startWidth = placedElements.value[index].width
  window.addEventListener('mousemove', onResize)
  window.addEventListener('mouseup', stopResize)
}
const onResize = (e) => {
  if (resizeIdx === -1) return
  placedElements.value[resizeIdx].width = Math.max(50, startWidth + (e.clientX - startRMouseX))
}
const stopResize = () => { resizeIdx = -1; window.removeEventListener('mousemove', onResize) }

/* ================= SAVE ALL ================= */
const findTargetCanvas = (elRect) => {
  const canvases = pdfWrapper.value.querySelectorAll('canvas')
  const centerY = elRect.top + (elRect.height / 2)
  for (let i = 0; i < canvases.length; i++) {
    const cRect = canvases[i].getBoundingClientRect()
    if (centerY >= cRect.top && centerY <= cRect.bottom) {
      return { pageNumber: i + 1, rect: cRect }
    }
  }
  return null
}

const saveAllElements = async () => {
  loading.value = true
  const elementNodes = pdfWrapper.value.querySelectorAll('.element-box.placed')
  const payload = []
  
for (let i = 0; i < placedElements.value.length; i++) {
    const node = elementNodes[i]
    const rect = node.getBoundingClientRect()
    const target = findTargetCanvas(rect)

    if (!target) continue
    const c = target.rect

    // --- PERBAIKAN DI SINI ---
    // Hitung Rasio Font terhadap Lebar Halaman yang tampil di layar
    // Contoh: Font 10px pada layar lebar 1000px = 0.01 (1%)
    const fontRatio = placedElements.value[i].fontSize / c.width

    payload.push({
      page: target.pageNumber,
      xRatio: (rect.left - c.left) / c.width,
      yRatio: (rect.top - c.top) / c.height,
      widthRatio: rect.width / c.width,
      type: placedElements.value[i].type, 
      content: placedElements.value[i].content,
      
      // Kirim RATIO, bukan pixel mentah
      fontSize: fontRatio 
    })
  }

  try {
    await api.post(`/signatures/${route.params.id}/bulk-sign`, { elements: payload })
    alert('Dokumen berhasil disimpan!')
    placedElements.value = []
    await docStore.refreshAllCounts()
    await fetchPdf()
  } catch (error) {
    console.error(error)
    alert('Gagal menyimpan dokumen')
  } finally { loading.value = false }
}

/* ================= FETCH INITIAL ================= */
const fetchDocument = async () => { 
  try {
    const { data } = await api.get(`/documents/${route.params.id}`)
    doc.value = data.data 
  } catch(e) { console.error(e) }
}
const fetchPdf = async () => { 
  try {
    const res = await api.get(`/documents/${route.params.id}/file`, { responseType: 'arraybuffer' })
    pdfBlobUrl.value = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' })) 
  } catch(e) { console.error(e) }
}
const fetchUserSignature = async () => {
  try {
    const { data } = await api.get('/auth/me')
    if (data.data) {
       // Setup Base URL untuk gambar
       const apiBase = import.meta.env.VITE_BASE_URL
       const serverBase = apiBase.replace('/api', '')
       
       if (data.data.sign) userSignatureUrl.value = `${serverBase}/${data.data.sign}`
       if (data.data.sign2) userSignature2Url.value = `${serverBase}/${data.data.sign2}`
       if (data.data.stamp) userStampUrl.value = `${serverBase}/${data.data.stamp}`
       
       userName.value = data.data.name || ''
       userFull_Name.value = data.data.full_name || ''
    }
  } catch(e) { console.error(e) }
}



onMounted(() => {
  loading.value = true
  Promise.all([fetchDocument(), fetchPdf(), fetchUserSignature()]).finally(() => loading.value = false)
})

// === LOGIKA DRAG TOOLBOX (FLOATING) ===
const toolboxPosition = ref({ x: 300, y: 100 })
const isToolboxDragging = ref(false)
let dragOffset = { x: 0, y: 0 }

const startDragToolbox = (e) => {
  isToolboxDragging.value = true
  dragOffset.x = e.clientX - toolboxPosition.value.x
  dragOffset.y = e.clientY - toolboxPosition.value.y
  window.addEventListener('mousemove', onDragToolbox)
  window.addEventListener('mouseup', stopDragToolbox)
}
const onDragToolbox = (e) => {
  if (!isToolboxDragging.value) return
  toolboxPosition.value.x = e.clientX - dragOffset.x
  toolboxPosition.value.y = e.clientY - dragOffset.y
}
const stopDragToolbox = () => {
  isToolboxDragging.value = false
  window.removeEventListener('mousemove', onDragToolbox)
  window.removeEventListener('mouseup', stopDragToolbox)
}
</script>

<style scoped>
.pdf-toolbox {
  position: fixed;
  left: 300px;
  top: 50%;
  z-index: 1000;
  cursor: move;
  user-select: none;
}

.pdf-wrapper {
  position: relative;
  display: inline-block;
  min-width: 100%;
  padding: 40px;
  background: #525659;
}

.element-box {
  position: absolute;
  border: 2px dashed #2b2b2b;
  background: rgba(33, 150, 243, 0.1);
  z-index: 100;
  box-sizing: border-box;
}

/* Style khusus Text Elements */
.element-box.text-type {
  width: auto !important;
  min-width: fit-content;
  border-color: #2b2b2b;
  background: rgba(156, 39, 176, 0.05);
  min-height: 1.5em;
  display: flex;
  align-items: center;
}

/* Style KHUSUS REJECT STAMP */
.element-box.reject-type {
  border: 3px solid #ff0000;
  color: #ff0000;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 8px;
  text-align: center;
  font-family: 'Courier New', Courier, monospace;
  font-weight: bold;
}

.reject-content {
  width: 100%;
  pointer-events: none;
}

.reject-header {
  font-size: 1.2em;
  border-bottom: 2px solid #ff0000;
  margin-bottom: 5px;
  width: 100%;
  text-align: center;
  text-transform: uppercase;
  letter-spacing: 2px;
}

.reject-body {
  font-size: 0.8em;
  line-height: 1.3;
  text-align: left;
  width: 100%;
}

/* TEXT EDITOR CONTENT — FORCE PURE BLACK */
.text-content,
.text-content * {
  color: #000000 !important;
  -webkit-text-fill-color: #000000 !important; /* Safari & Chromium fix */
  opacity: 1 !important;
}

/* cegah dark theme override */
.text-content {
  width: 100%;
  outline: none;
  font-family: Arial, sans-serif;
  padding: 2px 5px;
  word-wrap: break-word;

  /* putus hubungan dengan vuetify theme vars */
  --v-theme-on-surface: 0,0,0 !important;
  --v-theme-on-background: 0,0,0 !important;
  --v-high-emphasis-opacity: 1 !important;
  --v-medium-emphasis-opacity: 1 !important;
  --v-disabled-opacity: 1 !important;
}

/* khusus jika dipakai di v-text-field / v-card / v-dialog */
.v-theme--dark .text-content,
.v-theme--light .text-content {
  color: #000 !important;
}


.editable-text:empty:before {
  content: attr(data-placeholder);
  color: rgba(0,0,0,0.3);
  font-style: italic;
  display: block;
}

.ghost-mode {
  pointer-events: none;
  opacity: 0.5;
}

.sig-floating-actions {
  position: absolute;
  top: -30px;
  right: 0;
}

.element-box img { width: 100%; display: block; pointer-events: none; }

.resize-handle {
  position: absolute;
  right: -6px;
  bottom: -6px;
  width: 12px;
  height: 12px;
  background: #2196F3;
  cursor: se-resize;
  border-radius: 50%;
}
</style>