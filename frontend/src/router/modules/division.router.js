// src/router/modules/divisions.js
export default {
  path: 'divisions',
  meta: { requiresAuth: true },
  children: [
    {
      path: '',
      name: 'divisions-list',
      component: () => import('@/views/divisions/DivisionView.vue'),
    },
  ],
}