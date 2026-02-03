// src/router/modules/signatures.js
export default {
  path: 'list-sign',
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