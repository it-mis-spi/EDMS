// src/stores/document.store.js
import { defineStore } from 'pinia'
import api from '@/services/api'

export const useDocumentStore = defineStore('document', {
  state: () => ({
    needSignCount: 0,
    draftCount: 0,
    pendingCount: 0,
    inProgressCount: 0,
    signedCount: 0,
    rejectedCount: 0
  }),

  // 🔥 reactive otomatis tanpa refresh
  getters: {
    historyCount: (state) => state.signedCount + state.rejectedCount
  },

  actions: {

    async fetchNeedSignCount() {
      try {
        const { data } = await api.get('documents/need-sign-count')
        this.needSignCount = data?.success ? data.count : 0
      } catch (error) {
        console.error(error)
        this.needSignCount = 0
      }
    },

    async fetchDraftCount() {
      try {
        const { data } = await api.get('documents/count?status=draft')
        this.draftCount = data?.success ? data.count : 0
      } catch (error) {
        console.error(error)
        this.draftCount = 0
      }
    },

    async fetchPendingCount() {
      try {
        const { data } = await api.get('documents/count?status=pending')
        this.pendingCount = data?.success ? data.count : 0
      } catch (error) {
        console.error(error)
        this.pendingCount = 0
      }
    },

    async fetchInProgressCount() {
      try {
        const { data } = await api.get('documents/count?status=in_progress')
        this.inProgressCount = data?.success ? data.count : 0
      } catch (error) {
        console.error(error)
        this.inProgressCount = 0
      }
    },

    async fetchSignedCount() {
      try {
        const { data } = await api.get('documents/count?status=signed')
        this.signedCount = data?.success ? data.count : 0
      } catch (error) {
        console.error(error)
        this.signedCount = 0
      }
    },

    async fetchRejectedCount() {
      try {
        const { data } = await api.get('documents/count?status=rejected')
        this.rejectedCount = data?.success ? data.count : 0
      } catch (error) {
        console.error(error)
        this.rejectedCount = 0
      }
    },

    // 🔥 dipanggil setelah sign / approve / reject / upload
    async refreshAllCounts() {
      await Promise.all([
        this.fetchNeedSignCount(),
        this.fetchDraftCount(),
        this.fetchPendingCount(),
        this.fetchInProgressCount(),
        this.fetchSignedCount(),
        this.fetchRejectedCount()
      ])
    }
  }
})
