// src/router/modules/schemas.router.js
export default {
  path: 'admin/schemas',
  name: 'DocumentSchemaView',
  component: () => import('@/views/DocumentSchemaView.vue'),
  meta: {
    requiresAuth: true,
    requiresAdmin: true,   // sesuai dengan logic isAdmin di AppBar kamu
    title: 'Pilihan Schema'   // optional, bisa dipakai untuk <title> atau breadcrumb
  }
}
