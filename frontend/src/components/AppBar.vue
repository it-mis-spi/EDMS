<template>
  <v-app-bar
    app
    color="primary"
    dark
    elevation="1"
  >
    <!-- TOGGLE SIDEBAR -->
    <v-btn
      icon
      @click="ui.toggleSidebar"
    >
      <v-icon>mdi-menu</v-icon>
    </v-btn>

    <v-app-bar-title>
      EDMS
    </v-app-bar-title>

    <v-spacer />

    <!-- ADMIN SETTINGS MENU -->
    <v-menu v-if="isAdmin" location="bottom end">
      <template #activator="{ props }">
        <v-btn icon v-bind="props">
          <v-icon>mdi-cog</v-icon>
        </v-btn>
      </template>

      <v-list density="compact">
        <v-list-item
          v-for="menu in settingsMenus"
          :key="menu.path"
          :title="menu.title"
          :prepend-icon="menu.icon"
          @click="goTo(menu.path)"
        />
      </v-list>
    </v-menu>

    <!-- USER MENU -->
    <v-menu offset-y>
      <template #activator="{ props }">
        <v-btn v-bind="props" variant="text">
          <v-avatar size="32" class="mr-2">
            <v-icon>mdi-account-circle</v-icon>
          </v-avatar>
          {{ userName }}
          <v-icon size="18" class="ml-1">mdi-chevron-down</v-icon>
        </v-btn>
      </template>

      <v-list density="compact">
        <!-- Profil ditambahkan di atas Logout -->
        <v-list-item
          prepend-icon="mdi-account-circle-outline"
          title="Profile"
          @click="goTo('/profile')"
        />

        <v-list-item
          prepend-icon="mdi-logout"
          title="Logout"
          @click="logout"
        />
      </v-list>
    </v-menu>
  </v-app-bar>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useUiStore } from '@/stores/ui.store'

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()

const userName = computed(() => auth.user?.name || 'User')
const isAdmin = computed(() => auth.user?.role === 'Administrator')

const goTo = (path) => {
  router.push(path)
}

const settingsMenus = [
  {
    title: "Users",
    icon: "mdi-account",
    path: "/users",
    roles: ["admin"],
  },
  {
    title: "Roles",
    icon: "mdi-shield-account",
    path: "/roles",
    roles: ["admin"],
  },
  {
    title: "Divisions",
    icon: "mdi-account-group",
    path: "/divisions",
    roles: ["admin"],
  },
]

const logout = () => {
  auth.logout()
  router.replace('/login')
}
</script>
