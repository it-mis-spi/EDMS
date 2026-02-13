// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'

// Layouts
import MainLayout from '@/layouts/MainLayout.vue'

// Views (Eager Loading untuk Dashboard agar cepat)
import DashboardView from '@/views/DashboardView.vue'

// Modules Imports
import authRoutes from './modules/auth.router.js'
import documentRoutes from './modules/documents.router.js'
import signatureRoutes from './modules/signatures.router.js'
import userRoutes from './modules/users.router.js'
import divisionRoutes from './modules/division.router.js'
import roleRoutes from './modules/roles.router.js'
import profileRoutes from './modules/profile.router.js'

import schemasRoute from './modules/schemas.router.js'   // ← baru

const routes = [
  /* ===============================
   * 1. AUTH ROUTES (Login, etc)
   * =============================== */
  authRoutes,

  /* ===============================
   * 2. MAIN APP ROUTES (Protected)
   * =============================== */
  {
    path: '/',
    component: MainLayout,
    meta: { requiresAuth: true },
    children: [
      // Dashboard (Langsung di sini karena home page)
      {
        path: 'dashboard',
        name: 'dashboard',
        component: DashboardView,
      },
      
      // Inject Module Routes di sini
      documentRoutes,
      signatureRoutes,
      userRoutes,
      divisionRoutes,
      roleRoutes,
      profileRoutes,
      schemasRoute,   // ← baru
    ],
  },

  /* ===============================
   * 3. FALLBACK
   * =============================== */
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
  },
]


const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

/* ===============================
 * GLOBAL AUTH GUARD
 * =============================== */
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')

  // Cek apakah route tujuan butuh auth (termasuk cek meta parent)
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const isGuest = to.matched.some(record => record.meta.guest)

  if (requiresAuth && !token) {
    next('/login')
  } else if (isGuest && token) {
    next('/dashboard')
  } else {
    next()
  }
})



export default router