<template>
  <v-container>
    <v-card elevation="2">
      <v-card-item class="py-4">
        <div class="d-flex justify-space-between align-center">
          <span class="text-h6 font-weight-bold">Kelola Roles</span>
          <v-btn color="primary" prepend-icon="mdi-plus" @click="openDialog()">
            Tambah Role
          </v-btn>
        </div>
      </v-card-item>

      <v-divider />

      <v-data-table
        :headers="headers"
        :items="rolesStore.items"
        :loading="rolesStore.loading"
        item-key="id"
        hover
      >
        <template v-slot:item.is_active="{ item }">
          <v-chip
            size="small"
            :color="item.is_active ? 'success' : 'grey'"
            variant="flat"
          >
            {{ item.is_active ? 'Active' : 'Inactive' }}
          </v-chip>
        </template>

        <template v-slot:item.actions="{ item }">
          <v-tooltip text="Edit" location="top">
            <template v-slot:activator="{ props }">
              <v-btn 
                icon 
                size="small" 
                variant="text" 
                color="blue" 
                v-bind="props" 
                @click="openDialog(item)"
              >
                <v-icon>mdi-pencil</v-icon>
              </v-btn>
            </template>
          </v-tooltip>

          <v-tooltip text="Hapus" location="top">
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

    <v-dialog v-model="dialog" max-width="500" persistent>
      <v-card>
        <v-card-title class="text-h6 pa-4 bg-primary text-white">
          {{ isEdit ? "Edit Role" : "Tambah Role Baru" }}
        </v-card-title>

        <v-card-text class="pt-4">
          <v-form @submit.prevent="submit">
            <v-text-field
              label="Kode Role (Unik)"
              v-model="form.code"
              variant="outlined"
              density="compact"
              color="primary"
              placeholder="Contoh: ADMIN, STAFF_IT"
              hint="Kode harus unik dan tidak boleh kosong"
              persistent-hint
              required
              class="mb-2"
            />

            <v-text-field
              label="Nama Role"
              v-model="form.name"
              variant="outlined"
              density="compact"
              color="primary"
              required
              class="mb-2"
            />

            <v-textarea
              label="Deskripsi"
              v-model="form.description"
              variant="outlined"
              density="compact"
              color="primary"
              rows="3"
            />

            <v-switch
              v-if="isEdit"
              v-model="form.is_active"
              label="Status Active"
              color="success"
              hide-details
            ></v-switch>
          </v-form>
        </v-card-text>

        <v-divider></v-divider>

        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="outlined" color="grey" @click="closeDialog">Batal</v-btn>
          <v-btn color="primary" variant="flat" :loading="rolesStore.loading" @click="submit">
            Simpan
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRolesStore } from "@/stores/roles.store.js"; // Pastikan path benar

const rolesStore = useRolesStore();

const dialog = ref(false);
const isEdit = ref(false);
const selectedId = ref(null);

// State Form (Ditambah field code & is_active)
const form = ref({
  code: "", 
  name: "",
  description: "",
  is_active: true
});

// Headers Table (Ditambah Kode & Status)
const headers = [
  { title: "Kode", key: "code", align: 'start' },
  { title: "Nama Role", key: "name" },
  { title: "Deskripsi", key: "description" },
  { title: "Status", key: "is_active" },
  { title: "Aksi", key: "actions", sortable: false, align: 'end' }
];

onMounted(() => {
  rolesStore.fetchRoles();
});

/* ================================
   OPEN DIALOG
================================ */
const openDialog = (role = null) => {
  if (role) {
    isEdit.value = true;
    selectedId.value = role.id;

    // Load data ke form
    form.value = {
      code: role.code,
      name: role.name,
      description: role.description,
      is_active: role.is_active
    };
  } else {
    resetForm();
  }
  dialog.value = true;
};

/* ================================
   CLOSE + RESET
================================ */
const closeDialog = () => {
  dialog.value = false;
  setTimeout(() => resetForm(), 300); // Delay sedikit biar animasi dialog smooth
};

const resetForm = () => {
  isEdit.value = false;
  selectedId.value = null;
  form.value = {
    code: "",
    name: "",
    description: "",
    is_active: true
  };
};

/* ================================
   SUBMIT
================================ */
const submit = async () => {
  // Validasi sederhana
  if (!form.value.code || !form.value.name) {
    alert("Kode dan Nama Role wajib diisi!");
    return;
  }

  try {
    if (isEdit.value) {
      // Pastikan store punya action updateRole
      await rolesStore.updateRole(selectedId.value, form.value);
    } else {
      // Pastikan store punya action createRole
      await rolesStore.createRole(form.value);
    }
    closeDialog();
    // Refresh data agar tabel update
    await rolesStore.fetchRoles(); 
  } catch (error) {
    console.error("Gagal menyimpan role", error);
    alert("Gagal menyimpan data.");
  }
};

/* ================================
   DELETE
================================ */
const confirmDelete = async (item) => {
  if (confirm(`Hapus role "${item.name}"?`)) {
    try {
      // Pastikan store punya action deleteRole
      await rolesStore.deleteRole(item.id);
      await rolesStore.fetchRoles(); // Refresh
    } catch (error) {
      alert("Gagal menghapus role. Mungkin sedang digunakan oleh user.");
    }
  }
};
</script>