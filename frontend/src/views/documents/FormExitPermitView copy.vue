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
                readonly ></v-text-field>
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

          <v-alert type="info" variant="tonal" class="mt-2" icon="mdi-pen">
            Dokumen ini akan otomatis ditandatangani secara digital oleh <strong>{{ formData.employeeName }}</strong> pada saat submit.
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

// 1. Ambil data user login saat mounted
onMounted(async () => {
  try {
    const { data } = await api.get('/auth/me')
    const user = data.data
    formData.value.employeeName = user.full_name || user.name
    formData.value.employeeNo = user.nik || '-'
    // Tambahkan Dept jika ada di user object: user.division?.name
  } catch (e) {
    console.error(e)
  }
})

// 2. Fungsi Membuat PDF (Core Logic)
const generatePDF = async () => {
  // Buat dokumen PDF baru
  const pdfDoc = await PDFDocument.create()
  const page = pdfDoc.addPage([600, 300]) // Ukuran landscape kecil seperti kartu/slip
  const { width, height } = page.getSize()
  
  // Embed Font Standar
  const fontBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold)
  const fontRegular = await pdfDoc.embedFont(StandardFonts.TimesRoman)

  // --- HEADER (Logo & Judul) ---
  // Kita gambar teks manual agar mirip gambar referensi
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
  const labelX = 180 // Posisi titik dua (:)

  const drawField = (label, value, index) => {
    const yPos = startY - (index * lineHeight)
    
    // Label
    page.drawText(label, { x: startX, y: yPos, size: 10, font: fontRegular })
    page.drawText(':', { x: labelX, y: yPos, size: 10, font: fontRegular })
    
    // Value (Garis bawah titik-titik diganti value text)
    if (value) {
      page.drawText(value, { x: labelX + 15, y: yPos, size: 10, font: fontRegular })
    }
    
    // Garis Bawah (Underline visual)
    page.drawLine({
      start: { x: labelX + 10, y: yPos - 2 },
      end: { x: width - 50, y: yPos - 2 },
      thickness: 0.5,
      color: rgb(0.7, 0.7, 0.7)
    })
  }

  // Render Data
  drawField('Employee', formData.value.employeeName, 0)
  drawField('Employee no/Dept', formData.value.employeeNo, 1)
  
  // Format Tanggal/Jam agar rapi
  const exitStr = formData.value.exitTime.replace('T', ' ')
  const returnStr = formData.value.returnTime.replace('T', ' ')
  drawField('Exit / Return Time', `${exitStr}  s/d  ${returnStr}`, 2)
  
  drawField('Destination', formData.value.destination, 3)
  drawField('Reason', formData.value.reason, 4)

  // --- AREA TANDA TANGAN ---
  const sigY = 50
  
  // Label Kolom
  page.drawText('Supervisor / Director', { x: 50, y: sigY + 40, size: 10, font: fontRegular })
  page.drawText('Security', { x: 250, y: sigY + 40, size: 10, font: fontRegular })
  
  // Lokasi & Tanggal
  const today = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric'})
  page.drawText(`Bekasi, ${today}`, { x: 450, y: sigY + 60, size: 10, font: fontRegular })
  page.drawText('Employee', { x: 450, y: sigY + 40, size: 10, font: fontRegular })

  // Tanda Tangan Employee (Otomatis Text Nama)
  page.drawText(`( Signed Digital )`, { 
    x: 450, y: sigY + 15, size: 8, font: fontRegular, color: rgb(0.5, 0.5, 0.5) 
  })
  page.drawText(formData.value.employeeName, { 
    x: 450, y: sigY, size: 10, font: fontBold 
  })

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

  // Footer Note
  page.drawText('*For Business assignment, please attached related documents if any', {
    x: 40, y: 20, size: 8, font: fontRegular, color: rgb(0.3, 0.3, 0.3, )
  })

  // Serialize ke Bytes
  const pdfBytes = await pdfDoc.save()
  return pdfBytes
}

// 3. Submit ke Backend
const submitForm = async () => {
  const { valid: isValid } = await formRef.value.validate()
  if (!isValid) return

  loading.value = true
  try {
    // A. Generate PDF di Browser
    const pdfBytes = await generatePDF()
    
    // B. Convert Bytes ke File Object
    // Nama file: ExitPermit_Nama_Timestamp.pdf
    const filename = `ExitPermit_${formData.value.employeeName.replace(/\s+/g, '_')}_${Date.now()}.pdf`
    const file = new File([pdfBytes], filename, { type: 'application/pdf' })

    // C. Siapkan FormData (Sama seperti Upload Manual)
    const payload = new FormData()
    payload.append('title', `Exit Permit - ${formData.value.destination}`)
    payload.append('file', file) // <--- File hasil generate dikirim di sini
    
    // Opsional: Kirim metadata lain jika backend support (misal type='exit_permit')
    // payload.append('type', 'exit_permit')

    // D. Kirim ke API yang sudah ada
    await api.post('/documents', payload, {
      headers: { "Content-Type": "multipart/form-data" },
    })

    alert('Exit Permit berhasil dibuat dan disubmit!')
    router.push('/documents') // Kembali ke list dokumen

  } catch (err) {
    console.error(err)
    alert(err.response?.data?.message || 'Gagal membuat dokumen')
  } finally {
    loading.value = false
  }
}
</script>