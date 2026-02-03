import { createRouter, createWebHistory } from 'vue-router'

import AuthLayout from '@/layouts/AuthLayout.vue'
import MainLayout from '@/layouts/MainLayout.vue'

import LoginView from '@/views/auth/LoginView.vue'
import DashboardView from '@/views/DashboardView.vue'

const routes = [
  /* ===============================
   * AUTH
   * =============================== */
  {
    path: '/login',
    component: AuthLayout,
    meta: { guest: true },
    children: [
      {
        path: '',
        name: 'login',
        component: LoginView,
      },
    ],
  },

  /* ===============================
   * MAIN APP (AUTH REQUIRED)
   * =============================== */
  {
    path: '/',
    component: MainLayout,
    meta: { requiresAuth: true },
    children: [
      /* DASHBOARD */
      {
        path: 'dashboard',
        name: 'dashboard',
        component: DashboardView,
      },
      /* ===============================
       * DOCUMENTS
       * =============================== */
      {
        path: '/documents',
        meta: { requiresAuth: true },
        children: [
          {
            path: '',
            name: 'documents-all',
            component: () => import('@/views/documents/DocumentListView.vue'),
          },
          {
            path: 'pending',
            name: 'documents-pending',
            component: () => import('@/views/documents/DocumentPendingView.vue'),
          },
          {
            path: 'signed',
            name: 'documents-signed',
            component: () => import('@/views/documents/DocumentSignedView.vue'),
          },
          {
            path: 'upload',
            name: 'documents-upload',
            component: () => import('@/views/documents/DocumentUploadView.vue'),
          },
          {
            path: ':id',
            name: 'document-detail',
            component: () => import('@/views/documents/DocumentDetailView.vue'),
          },
        ],
      },
      {
        path: '/list-sign',
        meta: { requiresAuth: true },
        children: [
          {
            path: 'all',
            name: 'sign-all',
            component: () => import('@/views/documents/DocumentListSignView.vue'),
          },
          {
            path: ':id',
            name: 'document-sign',
            component: () => import('@/views/documents/DocumentSignView.vue'),
          },
        ]
      }
    ],
  },

  /* ===============================
   * FALLBACK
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
router.beforeEach((to) => {
  const token = localStorage.getItem('token')

  if (to.meta.requiresAuth && !token) {
    return '/login'
  }

  if (to.meta.guest && token) {
    return '/dashboard'
  }

  return true
})

export default router
