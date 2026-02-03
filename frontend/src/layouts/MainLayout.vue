<template>
  <v-app>
    <AppBar />
    <Sidebar />

    <v-main>
      <v-container fluid>
        <RouterView />
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
import AppBar from '@/components/AppBar.vue'
import Sidebar from '@/components/SideBar.vue'
</script>
