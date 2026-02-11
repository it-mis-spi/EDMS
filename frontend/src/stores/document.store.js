// src/stores/document.store.js
import { defineStore } from 'pinia'
import api from '@/services/api'

export const useDocumentStore = defineStore('document', {
  state: () => ({
    needSignCount: 0,
    pendingCount: 0,
    inProgressCount: 0,
    signedCount: 0,
    rejectedCount: 0,
    historyCount: 0 // ⬅️ hitung signed + rejected
  }),
  
  actions: {
    async fetchNeedSignCount() {
      try {
        const { data } = await api.get('documents/need-sign-count')
        if (data.success) this.needSignCount = data.count
      } catch (error) { console.error(error) }
    },

    async fetchDraftCount() {
      try {
        const { data } = await api.get('documents/count?status=draft')
        if (data.success) this.draftCount = data.count
      } catch (error) { console.error(error) }
    },

    async fetchPendingCount() {
      try {
        const { data } = await api.get('documents/count?status=pending')
        if (data.success) this.pendingCount = data.count
      } catch (error) { console.error(error) }
    },

    async fetchInProgressCount() {
      try {
        const { data } = await api.get('documents/count?status=in_progress')
        if (data.success) this.inProgressCount = data.count
      } catch (error) { console.error(error) }
    },

    async fetchSignedCount() {
      try {
        const { data } = await api.get('documents/count?status=signed')
        if (data.success) this.signedCount = data.count
      } catch (error) { console.error(error) }
    },

    async fetchRejectedCount() {
      try {
        const { data } = await api.get('documents/count?status=rejected')
        if (data.success) this.rejectedCount = data.count
      } catch (error) { console.error(error) }
    },

    // Hitung history sebagai signed + rejected
    updateHistoryCount() {
      this.historyCount = this.signedCount + this.rejectedCount
    },


    // Panggil semua sekaligus
    async refreshAllCounts() {
      await Promise.all([
        this.fetchNeedSignCount(),
        this.fetchPendingCount(),
        this.fetchDraftCount(),
        this.fetchInProgressCount(),
        this.fetchSignedCount(),
        this.fetchRejectedCount()
      ])
      // update historyCount setelah signed + rejected terupdate
      this.updateHistoryCount()
    }
  }
})
