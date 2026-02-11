<template>
  <v-navigation-drawer
    v-model="ui.sidebarOpen"
    app
    permanent
    elevation="2"
    hide-overlay
  >
    <!-- App Title -->
    <v-list-item class="py-4 px-4">
      <v-list-item-title class="text-h6 font-weight-bold primary--text">
        EDMS
      </v-list-item-title>
      <v-list-item-subtitle class="text-caption mt-1 text-grey">
        Electronic Document Management System
      </v-list-item-subtitle>
    </v-list-item>

    <v-divider />

    <!-- Main Navigation -->
    <v-list nav density="compact" class="drawer-list">
      
      <!-- Upload Document di atas Documents -->
      <v-list-item
        to="/documents/upload"
        title="Upload Document"
        prepend-icon="mdi-upload-outline"
      />

      <v-list-group
        v-model="isDocumentsGroupOpen"
        prepend-icon="mdi-file-document-outline"
        no-action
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
          to="/documents/draft"
          title="Draft"
          prepend-icon="mdi-file-document-edit-outline"
        >
          <template #append>
            <v-chip
              v-if="draftCount > 0"
              size="x-small"
              color="secondary"
              variant="flat"
              class="font-weight-bold"
            >
              {{ draftCount }}
            </v-chip>
            <v-progress-circular
              v-else-if="docStore.isLoadingCounts"
              indeterminate
              size="16"
              width="2"
              color="grey"
            />
          </template>
        </v-list-item>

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
          to="/documents/form-exit-permit"
          title="Form Exit Permit"
          prepend-icon="mdi-file-document-outline"
        />
      </v-list-group>

      <!-- Need Sign -->
      <v-list-item
        to="/list-sign/all"
        prepend-icon="mdi-fountain-pen"
        title="Need Sign"
      >
        <template #append>
          <v-badge
            v-if="needSignCount > 0"
            :content="needSignCount"
            color="error"
            inline
            overlap
          />
        </template>
      </v-list-item>

      <!-- History Sign -->
      <v-list-item
        to="/documents/history"
        prepend-icon="mdi-history"
        title="History Sign"
      />
    </v-list>

    <v-spacer />

    <v-divider />

    <!-- Bottom Section -->
    <v-list nav density="compact">
      <v-list-item
        to="/profile"
        prepend-icon="mdi-account-circle-outline"
        title="Profile"
      />

      <v-list-item
        prepend-icon="mdi-logout"
        title="Logout"
        color="error"
        @click="logout"
      />
    </v-list>
  </v-navigation-drawer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUiStore } from '@/stores/ui.store'
import { useAuthStore } from '@/stores/auth.store'
import { useDocumentStore } from '@/stores/document.store'

const router = useRouter()
const ui = useUiStore()
const authStore = useAuthStore()
const docStore = useDocumentStore()

const isDocumentsGroupOpen = ref(true)

const logout = () => {
  authStore.logout()
  router.replace('/login')
}

const draftCount = computed(() => docStore.draftCount)
const pendingCount = computed(() => docStore.pendingCount)
const inProgressCount = computed(() => docStore.inProgressCount)
const signedCount = computed(() => docStore.signedCount)
const rejectedCount = computed(() => docStore.rejectedCount)
const needSignCount = computed(() => docStore.needSignCount)

router.afterEach((to) => {
  if (to.path.includes('/documents') || to.path.includes('/list-sign')) {
    docStore.refreshAllCounts()
  }
})

docStore.refreshAllCounts()
</script>

<style scoped>
.v-list-item--active {
  background-color: rgba(25, 118, 210, 0.08) !important;
  font-weight: 500;
}

.v-list-item__title {
  font-size: 0.95rem;
}

.drawer-list {
  overflow: hidden !important; /* hilangkan scroll */
}

.v-list-group__items {
  transition: all 0.3s ease; /* animasi lebih smooth */
}
</style>
