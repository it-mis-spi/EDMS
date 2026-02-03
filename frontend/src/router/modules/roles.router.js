// src/router/modules/roles.js
export default {
  path: 'roles',
  meta: { requiresAuth: true }, // Tambahkan isAdmin: true jika perlu
  children: [
    {
      path: '',
      name: 'roles-list',
      component: () => import('@/views/roles/RolesView.vue'),
    },
  ],
}