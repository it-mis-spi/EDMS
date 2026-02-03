<template>
  <v-container>
    <v-card class="mx-auto" max-width="800">
      <v-card-title class="text-h5 font-weight-bold">
        Form Exit Permit
      </v-card-title>
      <v-card-subtitle>
        Isi form ini untuk mengajukan izin keluar. PDF akan dibuat otomatis.
      </v-card-subtitle>

      <v-card-text class="mt-4">
        <v-form ref="formRef" v-model="valid">
          
          <v-row>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="formData.employeeName"
                label="Employee Name"
                readonly
                variant="filled"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="formData.employeeNo"
                label="Employee No / Dept"
                variant="filled"
                readonly
              ></v-text-field>
            </v-col>
          </v-row>

          <v-divider class="my-4"></v-divider>

          <v-row>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="formData.exitTime"
                label="Exit Time"
                type="datetime-local"
                variant="outlined"
                :rules="[v => !!v || 'Exit time is required']"
              ></v-text-field>
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="formData.returnTime"
                label="Return Time (Estimated)"
                type="datetime-local"
                variant="outlined"
                :rules="[v => !!v || 'Return time is required']"
              ></v-text-field>
            </v-col>
          </v-row>

          <v-text-field
            v-model="formData.destination"
            label="Destination"
            placeholder="Contoh: Bank BCA, Vendor A"
            variant="outlined"
            :rules="[v => !!v || 'Destination is required']"
          ></v-text-field>

          <v-textarea
            v-model="formData.reason"
            label="Reason"
            placeholder="Jelaskan keperluan dinas atau pribadi..."
            variant="outlined"
            rows="3"
            :rules="[v => !!v || 'Reason is required']"
          ></v-textarea>

          <div v-if="userSignatureUrl" class="mt-4 pa-4 border rounded bg-grey-lighten-4">
             <div class="text-caption font-weight-bold mb-2">Digital Signature Preview:</div>
             <img :src="userSignatureUrl" style="max-height: 60px; max-width: 150px;" />
             <div class="text-caption text-grey">Tanda tangan ini akan ditempel otomatis di PDF.</div>
          </div>
          <v-alert v-else type="warning" variant="tonal" class="mt-4" density="compact">
             Anda belum mengupload tanda tangan digital. PDF hanya akan berisi nama teks.
          </v-alert>

        </v-form>
      </v-card-text>

      <v-card-actions class="pa-4">
        <v-spacer></v-spacer>
        <v-btn variant="text" to="/documents">Cancel</v-btn>
        <v-btn 
          color="primary" 
          size="large" 
          :loading="loading" 
          @click="submitForm"
        >
          Generate & Submit
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/services/api'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

const router = useRouter()
const loading = ref(false)
const valid = ref(false)
const formRef = ref(null)

// State Data Form
const formData = ref({
  employeeName: '',
  employeeNo: '',
  exitTime: '',
  returnTime: '',
  destination: '',
  reason: ''
})

const userSignatureUrl = ref(null) // URL untuk preview di frontend
const userSignaturePath = ref(null) // Path dari backend (untuk logic download)

// 1. Ambil data user login saat mounted
onMounted(async () => {
  try {
    const { data } = await api.get('/auth/me')
    const user = data.data
    formData.value.employeeName = user.full_name || user.name
    formData.value.employeeNo = user.nik || '-'
    
    // AMBIL TANDA TANGAN USER
    if (user.sign) {
       const apiBase = import.meta.env.VITE_BASE_URL
       const serverBase = apiBase.replace('/api', '')
       userSignatureUrl.value = `${serverBase}/${user.sign}` // URL Lengkap untuk <img> tag
       userSignaturePath.value = user.sign // Path relatif untuk fetch di logic PDF
    }
  } catch (e) {
    console.error(e)
  }
})

// 2. Fungsi Membuat PDF (Core Logic)
const generatePDF = async () => {
  const pdfDoc = await PDFDocument.create()
  const page = pdfDoc.addPage([600, 300]) 
  const { width, height } = page.getSize()
  
  const fontBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold)
  const fontRegular = await pdfDoc.embedFont(StandardFonts.TimesRoman)

  // --- HEADER ---
  page.drawText('PT. SOFTPREN INDUSTRIES INDONESIA', {
    x: 150, y: height - 50, size: 14, font: fontBold, color: rgb(0, 0, 0)
  })
  page.drawText('EXIT PERMIT FORM', {
    x: 220, y: height - 75, size: 16, font: fontBold, color: rgb(0, 0, 0)
  })

  // --- ISI FORM ---
  const startX = 50
  const startY = height - 100
  const lineHeight = 17
  const labelX = 180 

  const drawField = (label, value, index) => {
    const yPos = startY - (index * lineHeight)
    page.drawText(label, { x: startX, y: yPos, size: 10, font: fontRegular })
    page.drawText(':', { x: labelX, y: yPos, size: 10, font: fontRegular })
    if (value) {
      page.drawText(value, { x: labelX + 15, y: yPos, size: 10, font: fontRegular })
    }
    page.drawLine({
      start: { x: labelX + 10, y: yPos - 2 },
      end: { x: width - 50, y: yPos - 2 },
      thickness: 0.5,
      color: rgb(0.7, 0.7, 0.7)
    })
  }

  drawField('Employee', formData.value.employeeName, 0)
  drawField('Employee no/Dept', formData.value.employeeNo, 1)
  
  const exitStr = formData.value.exitTime.replace('T', ' ')
  const returnStr = formData.value.returnTime.replace('T', ' ')
  drawField('Exit / Return Time', `${exitStr}  s/d  ${returnStr}`, 2)
  drawField('Destination', formData.value.destination, 3)
  drawField('Reason', formData.value.reason, 4)

  // --- AREA TANDA TANGAN ---
  const sigY = 50
  
  page.drawText('Supervisor / Director', { x: 50, y: sigY + 40, size: 10, font: fontRegular })
  page.drawText('Security', { x: 250, y: sigY + 40, size: 10, font: fontRegular })
  
  const today = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric'})
  page.drawText(`Bekasi, ${today}`, { x: 450, y: sigY + 60, size: 10, font: fontRegular })
  page.drawText('Employee', { x: 450, y: sigY + 40, size: 10, font: fontRegular })

  // --- LOGIC SIGNATURE IMAGE & NAME ---

  // 1. TULIS NAMA TERLEBIH DAHULU (Agar selalu muncul)
  // Kita tulis nama di posisi 'sigY' (sejajar dengan garis/titik tanda tangan)
  page.drawText(formData.value.employeeName, { 
    x: 450, 
    y: sigY, 
    size: 10, 
    font: fontRegular 
  })

  // 2. KEMUDIAN TEMPEL GAMBAR DI ATASNYA (Jika ada)
  if (userSignatureUrl.value) {
    try {
        const imageBytes = await fetch(userSignatureUrl.value).then(res => res.arrayBuffer())
        
        let embeddedImage
        if (userSignatureUrl.value.toLowerCase().endsWith('.png')) {
          embeddedImage = await pdfDoc.embedPng(imageBytes)
        } else {
          embeddedImage = await pdfDoc.embedJpg(imageBytes)
        }

        // Gunakan scaleToFit agar ukuran konsisten (max Lebar 100, max Tinggi 40)
        // Ini lebih aman daripada .scale(0.30) karena ukuran gambar user bisa beda-beda
        const sigDims = embeddedImage.scaleToFit(100, 45) 

        // Gambar di PDF
        // y: sigY + 5 agar gambar sedikit mengambang di atas nama/garis
        page.drawImage(embeddedImage, {
          x: 450, 
          y: sigY - 5, 
          width: sigDims.width,
          height: sigDims.height,
        })

    } catch (err) {
        console.error("Gagal embed signature:", err)
        // Tidak perlu fallback text di sini karena nama sudah ditulis di langkah no 1
    }
  }


  // Garis Tanda Tangan
  const drawSigLine = (x) => {
    page.drawLine({
      start: { x: x, y: sigY - 5 },
      end: { x: x + 120, y: sigY - 5 },
      thickness: 1,
      color: rgb(0, 0, 0)
    })
  }
  
  drawSigLine(40)  // Supervisor
  drawSigLine(240) // Security
  drawSigLine(440) // Employee

  page.drawText('*For Business assignment, please attached related documents if any', {
    x: 40, y: 20, size: 8, font: fontRegular, color: rgb(0.3, 0.3, 0.3, )
  })

  const pdfBytes = await pdfDoc.save()
  return pdfBytes
}

// 3. Submit ke Backend
const submitForm = async () => {
  const { valid: isValid } = await formRef.value.validate()
  if (!isValid) return

  loading.value = true
  try {
    const pdfBytes = await generatePDF()
    
    const filename = `ExitPermit_${formData.value.employeeName.replace(/\s+/g, '_')}_${Date.now()}.pdf`
    const file = new File([pdfBytes], filename, { type: 'application/pdf' })

    const payload = new FormData()
    payload.append('title', `Exit Permit - ${formData.value.destination}`)
    payload.append('file', file) 
    
    await api.post('/documents', payload, {
      headers: { "Content-Type": "multipart/form-data" },
    })

    alert('Exit Permit berhasil dibuat dan disubmit!')
    router.push('/documents')

  } catch (err) {
    console.error(err)
    alert(err.response?.data?.message || 'Gagal membuat dokumen')
  } finally {
    loading.value = false
  }
}
</script>