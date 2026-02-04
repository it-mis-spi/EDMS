<template>
  <v-navigation-drawer
    v-model="ui.sidebarOpen"
    app
    permanent
    elevation="2"
  >
    <v-list-item class="py-4">
      <v-list-item-title class="text-h6 font-weight-bold">
        EDMS
      </v-list-item-title>
    </v-list-item>

    <v-divider />

    <v-list nav density="compact">
     <!-- v-list-item
        to="/dashboard"
        prepend-icon="mdi-view-dashboard"
        title="Dashboard"
      />-->
      
      <v-list-group
        value="documents"
        prepend-icon="mdi-file-document-outline"
      >
        <template #activator="{ props }">
          <v-list-item v-bind="props" title="Documents" />
        </template>

        <v-list-item
          to="/documents"
          title="All Documents"
          prepend-icon="mdi-file-multiple-outline"
        />

        <v-list-item
          to="/documents/pending"
          title="Pending"
          prepend-icon="mdi-file-clock-outline"
        >
          <template #append>
            <v-chip
              v-if="pendingCount > 0"
              size="x-small"
              color="warning"
              variant="flat"
              class="font-weight-bold"
            >
              {{ pendingCount }}
            </v-chip>
          </template>
        </v-list-item>

        <v-list-item
          to="/documents/in_progress"
          title="In Progress"
          prepend-icon="mdi-progress-clock"
        >
          <template #append>
            <v-chip
              v-if="inProgressCount > 0"
              size="x-small"
              color="info"
              variant="flat"
              class="font-weight-bold"
            >
              {{ inProgressCount }}
            </v-chip>
          </template>
        </v-list-item>

        <v-list-item
          to="/documents/signed"
          title="Signed"
          prepend-icon="mdi-file-check-outline"
        >
          <template #append>
            <v-chip
              v-if="signedCount > 0"
              size="x-small"
              color="success"
              variant="flat"
              class="font-weight-bold"
            >
              {{ signedCount }}
            </v-chip>
          </template>
        </v-list-item>
        <v-list-item
          to="/documents/rejected"
          title="Rejected"
          prepend-icon="mdi-file-remove-outline"
        >
          <template #append>
            <v-chip
              v-if="rejectedCount > 0"
              size="x-small"
              color="error"
              variant="flat"
              class="font-weight-bold"
            >
              {{ rejectedCount }}
            </v-chip>
          </template>
        </v-list-item>

        <v-list-item
          to="/documents/history"
          title="History"
          prepend-icon="mdi-history"
        >
          <template #append>
            <v-chip
              v-if="historyCount > 0"
              size="x-small"
              color="grey"
              variant="flat"
              class="font-weight-bold"
            >
              {{ historyCount }}
            </v-chip>
          </template>
        </v-list-item>

        <v-divider class="my-2" />
        <v-list-item
          to="/documents/upload"
          title="Upload Document"
          prepend-icon="mdi-upload-outline"
        />
        <v-list-item
          to="/documents/form-exit-permit"
          title="Form Exit Permit"
          prepend-icon="mdi-file-document-outline"
        />
      </v-list-group>

      <v-list-item
        to="/list-sign/all"
        prepend-icon="mdi-fountain-pen"
        title="Need Sign"
      >
        <template v-slot:append>
          <v-badge
            v-if="needSignCount > 0"
            :content="needSignCount"
            color="error"
            inline
          ></v-badge>
        </template>
      </v-list-item>
    </v-list>

    <v-divider />

    <v-list nav density="compact">
      <v-list-item
        to="/profile"
        prepend-icon="mdi-account-circle-outline"
        title="Profile"
      />

      <v-list-item
        prepend-icon="mdi-logout"
        title="Logout"
        @click="logout"
      />
    </v-list>
  </v-navigation-drawer>
</template>

<script setup>
import { useUiStore } from '@/stores/ui.store'
import { useAuthStore } from '@/stores/auth.store'
import { useDocumentStore } from '@/stores/document.store' 
import { useRouter } from 'vue-router'
import { onMounted, computed } from 'vue'

const ui = useUiStore()
const authStore = useAuthStore()
const docStore = useDocumentStore()
const router = useRouter()

const logout = () => {
  authStore.logout()
  router.replace('/login')
}

// === MAPPING STATE KE STORE ===
// Pastikan nama state di store Anda sesuai (pendingCount, approvedCount)
const needSignCount = computed(() => docStore.needSignCount)
const pendingCount = computed(() => docStore.pendingCount)
const signedCount = computed(() => docStore.signedCount)
const inProgressCount = computed(() => docStore.inProgressCount)
const rejectedCount = computed(() => docStore.rejectedCount)
const historyCount = computed(() => docStore.historyCount)

// Load semua data saat sidebar muncul
onMounted(() => {
  docStore.refreshAllCounts()
})
</script>