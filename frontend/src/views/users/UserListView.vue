<template>
  <v-container class="py-10">
    <v-card elevation="2">

      <!-- HEADER -->
      <v-card-item class="py-4">
        <div class="d-flex justify-space-between align-center">
          <div>
            <h2 class="text-h5 font-weight-bold">User Management</h2>
            <div class="text-caption text-medium-emphasis">
              Manage system users, roles, and divisions
            </div>
          </div>

          <v-btn color="primary" prepend-icon="mdi-plus" @click="goToCreate">
            Add New User
          </v-btn>
        </div>
      </v-card-item>

      <v-divider />

      <!-- SEARCH -->
      <v-card-text class="pb-0">
        <v-text-field
          v-model="search"
          prepend-inner-icon="mdi-magnify"
          label="Search by Name, NIK, or Username..."
          variant="outlined"
          density="compact"
          hide-details
          class="mb-4"
          style="max-width:400px"
        />
      </v-card-text>

      <!-- TABLE -->
      <v-data-table
        :headers="headers"
        :items="filteredUsers"
        :loading="loading"
        item-value="id"
        hover
      >
        <template #item.role_name="{ value }">
          <v-chip size="small" color="primary">
            {{ value || '-' }}
          </v-chip>
        </template>

        <template #item.division_name="{ value }">
          {{ value || '-' }}
        </template>

        <template #item.actions="{ item }">
          <v-tooltip location="top" text="Edit User">
            <template #activator="{ props }">
              <v-btn
                icon
                size="small"
                variant="text"
                color="blue"
                v-bind="props"
                @click.stop="openEdit(item)"
              >
                <v-icon>mdi-pencil</v-icon>
              </v-btn>
            </template>
          </v-tooltip>

          <v-tooltip location="top" text="Reset Password">
            <template #activator="{ props }">
              <v-btn
                icon
                size="small"
                variant="text"
                color="orange"
                v-bind="props"
                @click.stop="confirmReset(item)"
              >
                <v-icon>mdi-key</v-icon>
              </v-btn>
            </template>
          </v-tooltip>

          <v-tooltip location="top" text="Delete User">
            <template #activator="{ props }">
              <v-btn
                icon
                size="small"
                variant="text"
                color="red"
                v-bind="props"
                @click.stop="confirmDelete(item)"
              >
                <v-icon>mdi-delete</v-icon>
              </v-btn>
            </template>
          </v-tooltip>
        </template>
      </v-data-table>

    </v-card>

    <!-- DELETE DIALOG -->
    <v-dialog v-model="deleteDialog" max-width="400">
      <v-card>
        <v-card-title class="text-h6">Confirm Delete</v-card-title>
        <v-card-text>
          Are you sure you want to delete
          <strong>{{ userToDelete?.full_name }}</strong> ?
          <br />
          <small class="text-error">This action cannot be undone.</small>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="deleteDialog = false">Cancel</v-btn>
          <v-btn
            color="red"
            :loading="deleteLoading"
            @click="deleteUser"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- RESET PASSWORD DIALOG -->
    <v-dialog v-model="resetDialog" max-width="420">
      <v-card>
        <v-card-title class="text-h6">Reset Password</v-card-title>
        <v-card-text>
          <div>
            The password for user
            <strong>{{ userToReset?.full_name }}</strong>
            ({{ userToReset?.name || userToReset?.nik || '-' }})
            will be reset to:
          </div>
          <div class="mt-4 text-center text-h5 font-weight-bold orange--text">
            spi123
          </div>
          <div class="mt-3 text-caption text-center">
            The user will be required to change the password on next login.
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="resetDialog = false">Cancel</v-btn>
          <v-btn
            color="orange"
            :loading="resetLoading"
            @click="resetPassword"
          >
            Reset Password
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- EDIT DIALOG -->
      <v-dialog v-model="editDialog" max-width="520" persistent>
        <v-card>
          <v-card-title class="text-h6">Edit User</v-card-title>

          <v-card-text>
            <v-text-field v-model="form.nik" label="NIK" class="mb-3" />
            <v-text-field v-model="form.name" label="Username" class="mb-3" />
            <v-text-field v-model="form.full_name" label="Full Name" class="mb-3" />

            <!-- Ganti menjadi dropdown -->
            <v-select
              v-model="form.division_id"
              :items="divisions"
              item-value="id"
              item-text="name"
              label="Division"
              class="mb-3"
              dense
            />

            <v-select
              v-model="form.role_id"
              :items="roles"
              item-value="id"
              item-text="name"
              label="Role"
              class="mb-3"
              dense
            />
          </v-card-text>

          <v-card-actions>
            <v-spacer />
            <v-btn variant="text" @click="editDialog = false">Cancel</v-btn>
            <v-btn
              color="primary"
              :loading="savingEdit"
              @click="updateUser"
            >
              Save Changes
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>


  </v-container>
</template>

<script setup>
import { ref, onMounted, computed } from "vue"
import { useRouter } from "vue-router"
import api from "@/services/api"

const router = useRouter()

const users = ref([])
const loading = ref(false)
const search = ref("")

const editDialog = ref(false)
const deleteDialog = ref(false)
const resetDialog = ref(false)

const resetLoading = ref(false)
const deleteLoading = ref(false)
const savingEdit = ref(false)

const userToReset = ref(null)
const userToDelete = ref(null)

const form = ref({
  id: null,
  nik: '',
  name: '',
  full_name: '',
  division_id: null,
  division_name: '',
  role_id: null,
  role_name: ''
})

const headers = [
  { title: 'NIK', key: 'nik' },
  { title: 'Username', key: 'name' },
  { title: 'Full Name', key: 'full_name' },
  { title: 'Division', key: 'division_name' },
  { title: 'Role', key: 'role_name' },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' }
]

const filteredUsers = computed(() => {
  if (!search.value.trim()) return users.value
  const s = search.value.toLowerCase().trim()
  return users.value.filter(u =>
    (u.nik || '').toLowerCase().includes(s) ||
    (u.name || '').toLowerCase().includes(s) ||
    (u.full_name || '').toLowerCase().includes(s)
  )
})

const fetchUsers = async () => {
  loading.value = true
  try {
    const res = await api.get('/users')
    let data = res.data

    if (Array.isArray(data)) {
      data = data
    } else if (Array.isArray(data.data)) {
      data = data.data
    } else if (data.data && Array.isArray(data.data.data)) {
      data = data.data.data
    } else if (Array.isArray(data.users)) {
      data = data.users
    } else {
      data = []
    }

    users.value = data.map(u => ({
      id: u.id ?? null,
      nik: u.nik ?? '',
      name: u.name ?? '',
      full_name: u.full_name ?? '',
      division_id: u.division_id ?? null,
      division_name: u.division_name ?? '-',
      role_id: u.role_id ?? null,
      role_name: u.role_name ?? '-'
    }))
  } catch (err) {
    console.error('Failed to load users:', err)
    users.value = []
  } finally {
    loading.value = false
  }
}

const confirmReset = (user) => {
  if (!user?.id) return
  userToReset.value = user
  resetDialog.value = true
}

const resetPassword = async () => {
  if (!userToReset.value?.id) return

  resetLoading.value = true

  try {
    const response = await api.patch(`/users/${userToReset.value.id}/reset-password`)

    const newPassword = response.data?.password || 'spi123'

    alert(`Password has been reset successfully!\n\nNew password: ${newPassword}\n\nPlease inform the user.`)

    resetDialog.value = false

  } catch (err) {
    console.error('RESET PASSWORD ERROR:', err)

    let message = 'Failed to reset password'

    if (err.response) {
      const { status, data } = err.response
      if (status === 404) message = 'User not found'
      else if (status === 403) message = 'You do not have permission to reset password'
      else if (data?.message) message = data.message
      else if (status >= 500) message = 'Server error. Please try again later.'
    }

    alert(message)
  } finally {
    resetLoading.value = false
  }
}

const openEdit = (user) => {
  if (!user?.id) return
  form.value = { ...user }
  editDialog.value = true
}

const updateUser = async () => {
  if (!form.value.id) return

  savingEdit.value = true

  try {
    const payload = {
      nik: form.value.nik,
      name: form.value.name,
      full_name: form.value.full_name,
    }

    await api.put(`/users/${form.value.id}`, payload)
    await fetchUsers()
    editDialog.value = false
    alert('User updated successfully')
  } catch (err) {
    console.error('UPDATE USER ERROR:', err)
    alert(err.response?.data?.message || 'Failed to update user')
  } finally {
    savingEdit.value = false
  }
}

const confirmDelete = (user) => {
  if (!user?.id) return
  userToDelete.value = user
  deleteDialog.value = true
}

const deleteUser = async () => {
  if (!userToDelete.value?.id) return

  deleteLoading.value = true

  try {
    await api.delete(`/users/${userToDelete.value.id}`)
    users.value = users.value.filter(u => u.id !== userToDelete.value.id)
    deleteDialog.value = false
    alert('User has been deleted successfully')
  } catch (err) {
    console.error('DELETE USER ERROR:', err)
    alert(err.response?.data?.message || 'Failed to delete user')
  } finally {
    deleteLoading.value = false
  }
}
const divisions = ref([])
const roles = ref([])

const fetchDropdownData = async () => {
  try {
    const [divRes, roleRes] = await Promise.all([
      api.get('/divisions'),
      api.get('/roles')
    ]);
    divisions.value = divRes.data;
    roles.value = roleRes.data;
  } catch (err) {
    console.error('Failed to fetch dropdown data', err);
  }
}

const goToCreate = () => {
  router.push({ name: 'users-create' })
}

onMounted(fetchUsers)
</script>