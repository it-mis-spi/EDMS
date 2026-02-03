<template>
  <v-container class="py-10">
    <v-card elevation="2">
      <v-card-item class="py-4">
        <div class="d-flex justify-space-between align-center">
          <div>
            <h2 class="text-h5 font-weight-bold">User Management</h2>
            <div class="text-caption text-medium-emphasis">Manage system users, roles, and divisions</div>
          </div>
          
          <v-btn
            color="primary"
            prepend-icon="mdi-plus"
            @click="goToCreate"
          >
            Add New User
          </v-btn>
        </div>
      </v-card-item>

      <v-divider></v-divider>

      <v-card-text class="pb-0">
        <v-text-field
          v-model="search"
          prepend-inner-icon="mdi-magnify"
          label="Search user by Name or NIK..."
          variant="outlined"
          density="compact"
          single-line
          hide-details
          class="mb-4"
          style="max-width: 400px;"
        ></v-text-field>
      </v-card-text>

      <v-data-table
        :headers="headers"
        :items="users"
        :search="search"
        :loading="loading"
        hover
      >
        <template v-slot:item.role_id="{ item }">
          <v-chip size="small" color="primary">
            {{ item.role_name || '-' }}
          </v-chip>
        </template>

        <template v-slot:item.division_id="{ item }">
          {{ item.division_name || '-' }}
        </template>

        <template v-slot:item.actions="{ item }">
          <v-tooltip text="Edit User" location="top">
            <template v-slot:activator="{ props }">
              <v-btn
                icon
                size="small"
                variant="text"
                color="blue"
                v-bind="props"
                @click="editUser(item)"
              >
                <v-icon>mdi-pencil</v-icon>
              </v-btn>
            </template>
          </v-tooltip>

          <v-tooltip text="Delete User" location="top">
            <template v-slot:activator="{ props }">
              <v-btn
                icon
                size="small"
                variant="text"
                color="red"
                v-bind="props"
                @click="confirmDelete(item)"
              >
                <v-icon>mdi-delete</v-icon>
              </v-btn>
            </template>
          </v-tooltip>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="deleteDialog" max-width="400">
      <v-card>
        <v-card-title class="text-h6">Confirm Delete</v-card-title>
        <v-card-text>
          Are you sure you want to delete user <strong>{{ userToDelete?.name }}</strong>?
          This action cannot be undone.
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="grey-darken-1" variant="text" @click="deleteDialog = false">Cancel</v-btn>
          <v-btn color="red" variant="text" :loading="deleteLoading" @click="deleteUser">Delete</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, onMounted, computed } from "vue"
import { useRouter } from "vue-router"
import api from '@/services/api'


const router = useRouter()


// State
const users = ref([])
const loading = ref(false)
const search = ref("")

// Delete State
const deleteDialog = ref(false)
const userToDelete = ref(null)
const deleteLoading = ref(false)

// Table Headers
const headers = [
  { title: 'NIK', key: 'nik', align: 'start' },
  { title: 'Username', key: 'name' },
  { title: 'Full Name', key: 'full_name' },
  { title: 'Division', key: 'division_id' },
  { title: 'Role', key: 'role_id' },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' },
]

// --- API ACTIONS ---

const fetchUsers = async () => {
  loading.value = true
  try {
    const { data } = await api.get('/users')
    // Sesuaikan dengan struktur response API Anda (misal: data.data atau data saja)
    users.value = data.data || data 
  } catch (error) {
    console.error("Failed to fetch users:", error)
  } finally {
    loading.value = false
  }
}

// --- HELPER FUNCTIONS (MAPPING ID -> NAME) ---

const getRoleName = (id) => {
  const role = rolesStore.items.find(r => r.id === id)
  return role ? role.name : '-'
}

const getRoleColor = (id) => {
  // Logic warna sederhana berdasarkan nama role (opsional)
  const name = getRoleName(id).toLowerCase()
  if (name.includes('admin')) return 'purple'
  if (name.includes('manager')) return 'orange'
  return 'grey'
}


// --- NAVIGATION & ACTIONS ---

const goToCreate = () => {
  router.push({ name: 'users-create' })
}

const editUser = (user) => {
  // Asumsi Anda akan membuat halaman edit nanti
  router.push({ name: 'users-edit', params: { id: user.id } })
}

const confirmDelete = (user) => {
  userToDelete.value = user
  deleteDialog.value = true
}

const deleteUser = async () => {
  if (!userToDelete.value) return
  
  deleteLoading.value = true
  try {
    await api.delete(`/users/${userToDelete.value.id}`)
    
    // Hapus dari list local agar tidak perlu fetch ulang (lebih cepat UX-nya)
    users.value = users.value.filter(u => u.id !== userToDelete.value.id)
    
    deleteDialog.value = false
    userToDelete.value = null
  } catch (error) {
    console.error("Failed to delete user:", error)
    alert("Gagal menghapus user")
  } finally {
    deleteLoading.value = false
  }
}

// --- LIFECYCLE ---

onMounted(async () => {
  // Fetch master data dulu agar mapping nama role/divisi berhasil
  await fetchUsers()
})
</script>