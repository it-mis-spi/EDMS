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
        class="pa-3 d-flex flex-column align-center" 
        width="120"
        @mousedown.stop 
      >
        <div 
          class="text-caption font-weight-bold mb-2" 
          style="width: 100%; text-align: center; background: #f5f5f5; border-radius: 4px; padding: 4px;"
          @mousedown="startDragToolbox"
        >
          <v-icon size="small">mdi-drag</v-icon> TOOLS
        </div>
        
        <v-btn
          :color="activeTool === 'signature' ? 'orange' : '#BDBDBD'"
          icon="mdi-fountain-pen"
          class="mb-2"
          @click="selectTool('signature')"
          :disabled="isPlacing"
        ></v-btn>

        <v-btn
          :color="activeTool === 'signature2' ? 'orange' : '#BDBDBD'"
          icon="mdi-fountain-pen-tip"
          class="mb-2"
          @click="selectTool('signature2')"
          :disabled="isPlacing"
        ></v-btn>

        <v-btn
          :color="activeTool === 'name' ? 'orange' : '#BDBDBD'"
          icon="mdi-account-edit"
          class="mb-2"
          @click="selectTool('name')"
          :disabled="isPlacing"
        />

        <v-btn
          :color="activeTool === 'date' ? 'orange' : '#BDBDBD'"
          icon="mdi-calendar-today"
          class="mb-2"
          @click="selectTool('date')"
          :disabled="isPlacing"
        />

        <v-btn
          :color="activeTool === 'text' ? 'orange' : '#BDBDBD'"
          icon="mdi-format-text"
          class="mb-2"
          @click="selectTool('text')"
          :disabled="isPlacing"
        ></v-btn>

        <div class="mt-2 w-100">
          <div class="text-caption text-center">Font: {{ globalFontSize }}px</div>
          <v-number-input
            v-model="globalFontSize"
            :min="8"
            :max="40"
            :step="1"
            control-variant="stacked"
            hide-details
            color="#BDBDBD"
          />
        </div>
        
        <v-divider class="my-4 w-100"></v-divider>

        <v-btn
          color="primary"
          block
          :disabled="placedElements.length === 0 || isPlacing"
          @click="saveAllElements"
          class="text-none"
        >
          SAVE ({{ placedElements.length }})
        </v-btn>
      </v-card>
    </div>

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
        :class="{ 'text-type': ['text', 'name', 'date'].includes(activeTool) }"
        :style="{ 
          left: tempX + 'px', 
          top: tempY + 'px', 
          width: tempWidth + 'px',
          fontSize: globalFontSize + 'px' 
        }"
      >
        <img v-if="activeTool === 'signature'" :src="userSignatureUrl" />
        <img v-else-if="activeTool === 'signature2'" :src="userSignature2Url" />
        <div v-else-if="activeTool === 'name'" class="text-content">{{ userName }}</div>
        <div v-else-if="activeTool === 'date'" class="text-content">{{ getTodayFormatted() }}</div>
        <div v-else class="text-content">Type text here...</div>
      </div>

      <div
        v-for="(el, index) in placedElements"
        :key="index"
        class="element-box placed"
        :class="{ 'text-type': ['text', 'name', 'date'].includes(el.type) }"
        :style="{ 
          left: el.x + 'px', 
          top: el.y + 'px', 
          width: el.width + 'px',
          fontSize: el.fontSize + 'px' 
        }"
        @mousedown="startDrag($event, index)"
      >
        <div class="sig-floating-actions">
          <v-btn color="error" icon="mdi-delete" size="x-small" @click.stop="removeElement(index)"></v-btn>
        </div>

        <img v-if="el.type === 'signature'" :src="userSignatureUrl" />
        <img v-else-if="el.type === 'signature2'" :src="userSignature2Url" />
        
        <div
          v-else
          class="text-content"
          :class="{ 'editable-text': el.type === 'text' }"
          :contenteditable="el.type === 'text'"
          v-editable="el.content"
          @input="updateText($event, index)"
          @mousedown.stop
          :data-placeholder="'Type text here...'"
        ></div>
        
        <div class="resize-handle" @mousedown.stop="startResize($event, index)" />
      </div>
    </div>
  </v-container>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useDocumentStore } from '@/stores/document.store' // <--- Import Store
import { useRoute } from 'vue-router'
import PdfEmbed from 'vue-pdf-embed'
import api from '@/services/api'
import router from '@/router'

// --- CUSTOM DIRECTIVE UNTUK MEMPERBAIKI MASALAH TEKS TERBALIK ---
// Directive ini memastikan DOM hanya di-update jika teksnya benar-benar berubah dari luar
// sehingga posisi kursor tidak di-reset saat user mengetik.
const vEditable = {
  mounted(el, binding) {
    el.innerText = binding.value || ''
  },
  updated(el, binding) {
    // Hanya update DOM jika value berbeda dengan teks yang ada di elemen saat ini
    if (el.innerText !== binding.value) {
      el.innerText = binding.value || ''
    }
  }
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
const userName = ref('')
const pdfWrapper = ref(null)

// State Mode & Tools
const activeTool = ref(null)
const isPlacing = ref(false)
const globalFontSize = ref(8)

const placedElements = ref([])
const tempX = ref(0)
const tempY = ref(0)
const tempWidth = ref(150)

const canSign = computed(() => ['draft', 'pending', 'in_progress'].includes(doc.value?.status))

const selectTool = (tool) => {
  activeTool.value = tool
  isPlacing.value = true
  tempWidth.value = ['text', 'date'].includes(tool) ? 180 : 160
}


const handleMouseMove = (e) => {
  if (!isPlacing.value || !pdfWrapper.value) return
  const rect = pdfWrapper.value.getBoundingClientRect()
  tempX.value = e.clientX - rect.left - (tempWidth.value / 2)
  tempY.value = e.clientY - rect.top - 20
}

const placeToDraft = () => {
  if (!isPlacing.value) return

  placedElements.value.push({
    type: activeTool.value,
    content:
      activeTool.value === 'name'
        ? userName.value
        : activeTool.value === 'date'
          ? getTodayFormatted()   // ✅ AUTO DATE
          : activeTool.value === 'text'
            ? ''
            : null,
    x: tempX.value,
    y: tempY.value,
    width: tempWidth.value,
    fontSize: globalFontSize.value
  })

  isPlacing.value = false
  activeTool.value = null
}



const updateText = (e, index) => {
  // Kita update state, tapi directive v-editable akan mencegah
  // re-render DOM yang memaksa kursor kembali ke awal
  placedElements.value[index].content = e.target.innerText
}

const removeElement = (index) => {
  placedElements.value.splice(index, 1)
}

/* ================= DRAG & RESIZE ================= */
let dragIdx = -1, startMouseX = 0, startMouseY = 0, startElX = 0, startElY = 0
const startDrag = (e, index) => {
  dragIdx = index
  startMouseX = e.clientX
  startMouseY = e.clientY
  startElX = placedElements.value[index].x
  startElY = placedElements.value[index].y
  window.addEventListener('mousemove', onDrag)
  window.addEventListener('mouseup', stopDrag)
}
const onDrag = (e) => {
  if (dragIdx === -1) return
  placedElements.value[dragIdx].x = startElX + (e.clientX - startMouseX)
  placedElements.value[dragIdx].y = startElY + (e.clientY - startMouseY)
}
const stopDrag = () => { dragIdx = -1; window.removeEventListener('mousemove', onDrag) }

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
    
    // Perbaikan: Definisi variabel 'c'
    const c = target.rect

    payload.push({
      page: target.pageNumber,
      xRatio: (rect.left - c.left) / c.width,
      yRatio: (rect.top - c.top) / c.height,
      widthRatio: rect.width / c.width,
      type: placedElements.value[i].type,
      content: placedElements.value[i].content,
      fontSize: placedElements.value[i].fontSize
    })
  }

  try {
    await api.post(`/signatures/${route.params.id}/bulk-sign`, { elements: payload })
    alert('Dokumen berhasil disimpan!')
    placedElements.value = []
    await docStore.refreshAllCounts()
    placedElements.value = []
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
    
    if (data.data?.sign) {
      const apiBase = import.meta.env.VITE_BASE_URL
      const serverBase = apiBase.replace('/api', '')
      userSignatureUrl.value = `${serverBase}/${data.data.sign}`
      userSignature2Url.value = `${serverBase}/${data.data.sign2}`
      userName.value = data.data?.name || ''
    }
    
  } catch(e) { console.error(e) }
}

onMounted(() => {
  loading.value = true
  Promise.all([fetchDocument(), fetchPdf(), fetchUserSignature()]).finally(() => loading.value = false)
})


// ... import dan kode state yang sudah ada sebelumnya ...

// === LOGIKA DRAG TOOLBOX (FLOATING) ===
const toolboxPosition = ref({ x: 300, y: 100 }) // Posisi awal
const isToolboxDragging = ref(false)
let dragOffset = { x: 0, y: 0 }

const startDragToolbox = (e) => {
  isToolboxDragging.value = true
  
  // Hitung jarak cursor dari pojok kiri-atas elemen toolbox
  // Ini mencegah elemen "lompat" ke tengah mouse saat mulai digeser
  dragOffset.x = e.clientX - toolboxPosition.value.x
  dragOffset.y = e.clientY - toolboxPosition.value.y

  // Attach event listener ke window agar tidak lepas saat mouse gerak cepat
  window.addEventListener('mousemove', onDragToolbox)
  window.addEventListener('mouseup', stopDragToolbox)
}

const onDragToolbox = (e) => {
  if (!isToolboxDragging.value) return
  
  // Update posisi berdasarkan pergerakan mouse dikurangi offset awal
  toolboxPosition.value.x = e.clientX - dragOffset.x
  toolboxPosition.value.y = e.clientY - dragOffset.y
}

const stopDragToolbox = () => {
  isToolboxDragging.value = false
  window.removeEventListener('mousemove', onDragToolbox)
  window.removeEventListener('mouseup', stopDragToolbox)
}
// ======================================

// ... Sisa kode Anda (fetchDocument, dll) ...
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

.element-box.text-type {
  width: auto !important;
  min-width: fit-content;
  border-color: #2b2b2b;
  background: rgba(156, 39, 176, 0.05);
  min-height: 1.5em;
  display: flex;
  align-items: center;
}


.text-content {
  width: 100%;
  outline: none;
  font-family: 'Arial', sans-serif;
  padding: 2px 5px;
  word-wrap: break-word;
}

/* Placeholder Logic */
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