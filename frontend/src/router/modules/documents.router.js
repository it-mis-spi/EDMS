export default {
  path: 'documents',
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
      path: 'draft',
      name: 'documents-draft',
      component: () => import('@/views/documents/DocumentDraftView.vue'),
    },
    {
      path: 'signed',
      name: 'documents-signed',
      component: () => import('@/views/documents/DocumentSignedView.vue'),
    },
    {
      path: 'rejected',
      name: 'documents-rejected',
      component: () => import('@/views/documents/DocumentRejectView.vue'),
    },
    
    {
      path: 'history',
      name: 'documents-history',
      component: () => import('@/views/documents/DocumentHistoryView.vue'),
    },
    {
      path: 'upload',
      name: 'documents-upload',
      component: () => import('@/views/documents/DocumentUploadView.vue'),
    },
    {
      path: 'in_progress',
      name: 'documents-in_progress',
      component: () => import('@/views/documents/DocumentInProgressView.vue'),
    },
    {
      path: 'form-exit-permit',
      name: 'form-exit-permit',
      component: () => import('@/views/documents/FormExitPermitView.vue'),
    },
    {
      path: ':id',
      name: 'document-detail',
      component: () => import('@/views/documents/DocumentDetailView.vue'),
    },
  ],
}