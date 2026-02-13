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

    <v-spacer /> <!-- THEME SWITCH --> 
          <v-btn icon @click="toggleTheme" :title="isDark ? 'Light mode' : 'Dark mode'" > 
            <v-icon> {{ isDark ? 'mdi-white-balance-sunny' : 'mdi-moon-waning-crescent' }} 
            </v-icon> 
          </v-btn>

    <!-- ADMIN SETTINGS MENU -->
    <v-menu v-if="isAdmin" location="bottom end">
      <template #activator="{ props }">
        <v-btn icon v-bind="props">
          <v-icon>mdi-cog</v-icon>
        </v-btn>
      </template>

      <v-list density="compact">
        <!-- Item baru: Pilihan Schema -->
        <v-list-item
          title="Pilihan Schema"
          prepend-icon="mdi-file-sign"
          @click="goTo('/admin/schemas')"
        >
          <template #subtitle>
            Kelola template penandatangan
          </template>
        </v-list-item>

        <!-- Divider agar terpisah visual -->
        <v-divider class="my-1" />

        <!-- Menu yang sudah ada -->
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
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useTheme } from 'vuetify'
import { useAuthStore } from '@/stores/auth.store'
import { useUiStore } from '@/stores/ui.store'

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()

/* ================= THEME ================= */

const theme = useTheme()

// status dark langsung dari engine Vuetify (reactive)
const isDark = computed(() => theme.global.current.value.dark)

const setTheme = (name) => {
  theme.change(name)
  localStorage.setItem('theme', name)
}

const toggleTheme = () => {
  setTheme(isDark.value ? 'light' : 'dark')
}

onMounted(() => {
  const saved = localStorage.getItem('theme')

  if (saved) {
    setTheme(saved)
  } else {
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    setTheme(systemDark ? 'dark' : 'light')
  }
})

/* ================= USER ================= */

const userName = computed(() => auth.user?.name || 'User')
const isAdmin = computed(() => auth.user?.role === 'Administrator')

const goTo = async (path) => {
  try {
    await router.push(path)
  } catch (err) {
    console.error('Navigation failed to:', path, err)
  }
}

const settingsMenus = [
  { title: "Users", icon: "mdi-account", path: "/users" },
  { title: "Roles", icon: "mdi-shield-account", path: "/roles" },
  { title: "Divisions", icon: "mdi-account-group", path: "/divisions" },
]

const logout = () => {
  auth.logout()
  router.replace('/login')
}
</script>
