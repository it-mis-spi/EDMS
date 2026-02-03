// src/router/modules/users.js
export default {
  path: 'users', // Parent path (relative to /)
  meta: { requiresAuth: true }, // Hanya admin/auth user
  children: [
    {
      path: '',
      name: 'users-list',
      component: () => import('@/views/users/UserListView.vue'),
    },
    {
      path: 'create',
      name: 'users-create',
      component: () => import('@/views/users/CreateUserView.vue'),
    },
    // {
      // path: ':id/edit',
     // name: 'users-edit',
     // component: () => import('@/views/users/EditUserView.vue'), // (Opsional: Jika nanti dibuat)
    //},
  ],
}