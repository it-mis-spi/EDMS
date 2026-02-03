// src/stores/document.store.js
import { defineStore } from 'pinia'
import api from '@/services/api'

export const useDocumentStore = defineStore('document', {
  state: () => ({
    needSignCount: 0,
    pendingCount: 0,
    signedCount: 0, // <--- Tambahkan state ini
    inProgressCount: 0 // <--- Tambahkan state ini
  }),
  
  actions: {
    async fetchNeedSignCount() {
      try {
        const { data } = await api.get('documents/need-sign-count')
        if (data.success) this.needSignCount = data.count
      } catch (error) { console.error(error) }
    },

    async fetchPendingCount() {
      try {
        // Asumsi endpoint untuk hitung dokumen yang statusnya 'pending' / 'in_progress'
        // Dokumen yg SAYA kirim dan belum selesai
        const { data } = await api.get('documents/count?status=pending') 
        if (data.success) this.pendingCount = data.count
      } catch (error) { console.error(error) }
    },

    async fetchInProgressCount() {
      try {
        // Asumsi endpoint untuk hitung dokumen yang statusnya 'pending' / 'in_progress'
        // Dokumen yg SAYA kirim dan belum selesai
        const { data } = await api.get('documents/count?status=in_progress') 
        if (data.success) this.inProgressCount = data.count
      } catch (error) { console.error(error) }
    },

    async fetchSignedCount() {
      try {
        // Asumsi endpoint untuk hitung dokumen 'signed'
        const { data } = await api.get('documents/count?status=signed')
        if (data.success) this.signedCount = data.count
      } catch (error) { console.error(error) }
    },

        async fetchRejectedCount() {
      try {
        // Asumsi endpoint untuk hitung dokumen 'rejected'
        const { data } = await api.get('documents/count?status=rejected')
        if (data.success) this.rejectedCount = data.count
      } catch (error) { console.error(error) }
    },

    // Panggil semua sekaligus
    async refreshAllCounts() {
      await Promise.all([
        this.fetchNeedSignCount(),
        this.fetchPendingCount(),
        this.fetchSignedCount(),
        this.fetchInProgressCount(),
        this.fetchRejectedCount()
      ])
    }
  }
})