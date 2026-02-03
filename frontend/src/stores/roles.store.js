import { defineStore } from 'pinia'
import api from '@/services/api'

export const useRolesStore = defineStore('roles', {
  state: () => ({
    items: [], // Menyimpan list role
    loading: false,
    error: null
  }),

  actions: {
    /* ============================
       FETCH (GET)
    ============================ */
    async fetchRoles() {
      // Hapus pengecekan "if (this.items.length > 0)" 
      // agar data selalu fresh saat dipanggil (penting untuk CRUD)
      
      this.loading = true
      this.error = null
      
      try {
        const { data } = await api.get('/roles')
        this.items = data.data || data 
      } catch (err) {
        console.error('Fetch Roles Error:', err)
        this.error = err.response?.data?.message || 'Gagal mengambil data roles'
      } finally {
        this.loading = false
      }
    },

    /* ============================
       CREATE (POST)
    ============================ */
    async createRole(formData) {
      this.loading = true
      this.error = null
      try {
        await api.post('/roles', formData)
        // Kita tidak perlu push manual ke items, 
        // karena di RolesView.vue kita memanggil fetchRoles() setelah sukses.
      } catch (err) {
        console.error('Create Role Error:', err)
        throw err // Throw error agar bisa ditangkap oleh View (alert)
      } finally {
        this.loading = false
      }
    },

    /* ============================
       UPDATE (PUT)
    ============================ */
    async updateRole(id, formData) {
      this.loading = true
      this.error = null
      try {
        await api.put(`/roles/${id}`, formData)
      } catch (err) {
        console.error('Update Role Error:', err)
        throw err
      } finally {
        this.loading = false
      }
    },

    /* ============================
       DELETE (DELETE)
    ============================ */
    async deleteRole(id) {
      this.loading = true
      this.error = null
      try {
        await api.delete(`/roles/${id}`)
      } catch (err) {
        console.error('Delete Role Error:', err)
        throw err
      } finally {
        this.loading = false
      }
    }
  }
})