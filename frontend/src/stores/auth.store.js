import { defineStore } from 'pinia'
import api from '@/services/api'

const TOKEN_KEY = 'token'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: null,
    initialized: false,
  }),

  getters: {
    isAuthenticated: (state) => Boolean(state.token),
    currentUser: (state) => state.user,
  },

  actions: {
    /**
     * Initialize auth state from localStorage
     */
    async init() {
      const token = localStorage.getItem(TOKEN_KEY)

      if (token) {
        this.token = token

        try {
          const { data } = await api.get('/auth/me')
          this.user = data.data
        } catch {
          // token invalid / expired
          this.logout()
        }
      }

      this.initialized = true
    },

    /**
     * Login user
     */
    async login(payload) {
      const { data } = await api.post('/auth/login', payload)

      this.token = data.data.token
      this.user = data.data.user

      localStorage.setItem(TOKEN_KEY, this.token)

      await this.init()
    },
  

    /**
     * Logout user
     */
    logout() {
      this.user = null
      this.token = null
      this.initialized = true
      localStorage.removeItem(TOKEN_KEY)
    },
  },
})
