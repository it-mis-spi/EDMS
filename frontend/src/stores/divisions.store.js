import { defineStore } from 'pinia'
import api from '@/services/api'

export const useDivisiStore = defineStore('divisions', {
  state: () => ({
    items: [], // Menyimpan list divisi
    loading: false,
    error: null
  }),

  actions: {
    // --- FETCH (GET) ---
    async fetchDivisi() {
      // Hapus cache check "if (this.items.length > 0)" agar data selalu fresh saat CRUD
      this.loading = true
      this.error = null

      try {
        const { data } = await api.get('/divisions') 
        this.items = data.data || data
      } catch (err) {
        console.error('Fetch Divisi Error:', err)
        this.error = err.response?.data?.message || 'Gagal mengambil data divisi'
      } finally {
        this.loading = false
      }
    },

    // --- CREATE (POST) ---
    async createDivision(formData) {
      this.loading = true
      this.error = null
      try {
        await api.post('/divisions', formData)
      } catch (err) {
        console.error('Create Division Error:', err)
        throw err // Lempar error agar bisa ditangkap alert di View
      } finally {
        this.loading = false
      }
    },

    // --- UPDATE (PUT) ---
    async updateDivision(id, formData) {
      this.loading = true
      this.error = null
      try {
        await api.put(`/divisions/${id}`, formData)
      } catch (err) {
        console.error('Update Division Error:', err)
        throw err
      } finally {
        this.loading = false
      }
    },

    // --- DELETE (DELETE) ---
    async deleteDivision(id) {
      this.loading = true
      this.error = null
      try {
        await api.delete(`/divisions/${id}`)
      } catch (err) {
        console.error('Delete Division Error:', err)
        throw err
      } finally {
        this.loading = false
      }
    }
  }
})