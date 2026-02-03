// src/router/modules/profile.js
export default {
  path: 'profile',
  meta: { requiresAuth: true },
  children: [
    {
      path: '',
      name: 'profile-view',
      component: () => import('@/views/profile/ProfileView.vue'),
    },
  ],
}