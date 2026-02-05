// src/utils/ntfy.js

export const sendNtfyNotification = async (targetNik, documentTitle) => {
  // Topic dinamis berdasarkan NIK
  const topic = `notifikasi_EDMS_${targetNik}` 
  const url = `https://ntfy.sh/${topic}`

  try {
    // Fire-and-forget (tidak perlu await response agar tidak memblokir proses utama terlalu lama)
    fetch(url, {
      method: 'POST',
      body: `Dokumen baru "${documentTitle}" menunggu persetujuan Anda!`,
      headers: {
        'Title': 'EDMS - Need Sign',
        'Priority': 'high',
        'Tags': 'page_facing_up,warning',
      }
    }).then(res => {
       if(res.ok) console.log(`Notifikasi dikirim ke: ${topic}`)
    }).catch(err => console.error('Ntfy Error:', err))

  } catch (error) {
    console.error('Error constructing ntfy request:', error)
  }
}