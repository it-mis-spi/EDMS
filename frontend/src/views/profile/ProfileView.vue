<template>
  <v-container>
    <div class="mb-4">
      <h2>My Profile</h2>
      <div class="text-caption text-grey">Manage your account settings and signatures</div>
    </div>

    <v-row>
      <v-col cols="12" md="4">
        <v-card class="text-center pa-6">
          <v-avatar size="120" color="grey-lighten-2">
            <v-icon size="60" color="grey-darken-2">mdi-account</v-icon>
            </v-avatar>
          <h3 class="mt-4">{{ formData.full_name }}</h3>
          <div class="text-grey">{{ formData.division || 'No Division' }}</div>
          <v-chip size="small" color="primary" class="mt-2" variant="flat">
            {{ formData.role || 'User' }}
          </v-chip>
        </v-card>
      </v-col>

      <v-col cols="12" md="8">
        <v-card>
          <v-tabs v-model="tab" color="primary">
            <v-tab value="general"><v-icon start>mdi-account-details</v-icon> General</v-tab>
            <v-tab value="signatures"><v-icon start>mdi-draw</v-icon> Signatures</v-tab>
            <v-tab value="security"><v-icon start>mdi-lock</v-icon> Security</v-tab>
          </v-tabs>

          <v-card-text>
            <v-window v-model="tab">
              <v-window-item value="general">
                <v-form ref="generalForm">
                  <v-row class="pt-2">
                    <v-col cols="12" md="6">
                        <v-text-field
                        v-model="formData.name"
                        label="Name"
                        variant="outlined"
                        density="comfortable"
                        prepend-inner-icon="mdi-account-box"
                        />
                    </v-col>
                    <v-col cols="12" md="6">
                        <v-text-field
                        v-model="formData.full_name"
                        label="Full Name"
                        variant="outlined"
                        density="comfortable"
                        prepend-inner-icon="mdi-card-account-details"
                        />
                    </v-col>
                    <v-col cols="12">
                      <v-text-field
                        readonly
                        v-model="formData.division"
                        label="Division"
                        variant="outlined"
                        prepend-inner-icon="mdi-domain"
                        placeholder="e.g. IT, HR, Finance"
                      ></v-text-field>
                    </v-col>
                  </v-row>
                  <v-btn color="primary" class="mt-2" @click="saveGeneral" :loading="loading">
                    Save Changes
                  </v-btn>
                </v-form>
              </v-window-item>

              <v-window-item value="signatures">
                <v-alert type="info" variant="tonal" class="mb-4" density="compact">
                  Upload format PNG transparan agar hasil di dokumen lebih bagus.
                </v-alert>

                <v-row>
                  <v-col cols="12" md="6">
                    <v-card border flat class="pa-2">
                      <div class="text-subtitle-2 mb-2">Primary Signature</div>
                      
                      <div class="d-flex justify-center align-center bg-grey-lighten-4 rounded mb-2" style="height: 120px;">
                        <img 
                          v-if="previews.sign" 
                          :src="previews.sign" 
                          style="max-height: 100px; max-width: 100%; object-fit: contain;" 
                        />
                        <span v-else class="text-caption text-grey">No Signature</span>
                      </div>

                      <v-file-input
                        v-model="files.sign"
                        label="Upload Sign 1"
                        accept="image/png, image/jpeg"
                        variant="outlined"
                        density="compact"
                        prepend-icon=""
                        prepend-inner-icon="mdi-camera"
                        @update:modelValue="onFileChange($event, 'sign')"
                      ></v-file-input>
                    </v-card>
                  </v-col>

                  <v-col cols="12" md="6">
                    <v-card border flat class="pa-2">
                      <div class="text-subtitle-2 mb-2">Secondary Signature / Paraf</div>
                      
                      <div class="d-flex justify-center align-center bg-grey-lighten-4 rounded mb-2" style="height: 120px;">
                        <img 
                          v-if="previews.sign2" 
                          :src="previews.sign2" 
                          style="max-height: 100px; max-width: 100%; object-fit: contain;" 
                        />
                        <span v-else class="text-caption text-grey">No Paraf</span>
                      </div>

                      <v-file-input
                        v-model="files.sign2"
                        label="Upload Sign 2"
                        accept="image/png, image/jpeg"
                        variant="outlined"
                        density="compact"
                        prepend-icon=""
                        prepend-inner-icon="mdi-camera"
                        @update:modelValue="onFileChange($event, 'sign2')"
                      ></v-file-input>
                    </v-card>
                  </v-col>
                </v-row>
                
                <v-btn color="primary" class="mt-4" @click="saveSignatures" :loading="loading">
                  Update Signatures
                </v-btn>
              </v-window-item>

              <v-window-item value="security">
                <div><br>
                <v-form ref="passwordForm">
                  <v-text-field
                    v-model="passwords.new"
                    label="New Password"
                    type="password"
                    variant="outlined"
                    prepend-inner-icon="mdi-lock-outline"
                  ></v-text-field>
                  
                  <v-text-field
                    v-model="passwords.confirm"
                    label="Confirm New Password"
                    type="password"
                    variant="outlined"
                    prepend-inner-icon="mdi-lock-check-outline"
                    :rules="[v => v === passwords.new || 'Passwords do not match']"
                  ></v-text-field>
                  
                  <v-btn color="primary" class="mt-2" @click="savePassword" :loading="loading">
                    Change Password
                  </v-btn>
                </v-form>
                </div>
              </v-window-item>

            </v-window>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" location="top right">
       {{ snackbar.message }}
       <template #actions>
         <v-btn variant="text" @click="snackbar.show = false">Close</v-btn>
       </template>
    </v-snackbar>

  </v-container>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '@/services/api'

const tab = ref('general')
const loading = ref(false)

const formData = ref({
  name: '',
  full_name: '',
  division: '',
  role: ''
})

const files = ref({
  sign: null,
  sign2: null
})

const previews = ref({
  sign: null,
  sign2: null
})

const passwords = ref({
  new: '',
  confirm: ''
})

const snackbar = ref({
  show: false,
  message: '',
  color: 'success'
})

const showMsg = (msg, color = 'success') => {
  snackbar.value = { show: true, message: msg, color }
}

// 1. Fetch Profile Data
const fetchProfile = async () => {
  try {
    const { data } = await api.get('/auth/me')
    const user = data.data
    
    // Fill Form
    formData.value = {
      name: user.name,
      full_name: user.full_name,
      division: user.division,
      role: user.role
    }

    // Fill Previews (jika ada di server)
    const apiBase = import.meta.env.VITE_BASE_URL.replace('/api', '')
    if (user.sign) previews.value.sign = `${apiBase}/${user.sign}`
    if (user.sign2) previews.value.sign2 = `${apiBase}/${user.sign2}`

  } catch (err) {
    console.error(err)
  }
}

// 2. Logic Preview Image saat Upload
const onFileChange = (fileOrArray, type) => {
  // Vuetify 3 file input mengembalikan array atau single object tergantung config
  const file = Array.isArray(fileOrArray) ? fileOrArray[0] : fileOrArray
  
  if (file) {
    previews.value[type] = URL.createObjectURL(file)
  }
}

// 3. Save General Info
const saveGeneral = async () => {
  loading.value = true
  try {
    await api.put('/profile', {
      name: formData.value.name,
      full_name: formData.value.full_name,
      division: formData.value.division
    })
    showMsg('Profile information updated!')
    await fetchProfile() // Refresh data
  } catch (err) {
    showMsg(err.response?.data?.message || 'Failed to update profile', 'error')
  } finally {
    loading.value = false
  }
}

// 4. Save Signatures
const saveSignatures = async () => {
  // Cek apakah ada file yg diupload
  if (!files.value.sign && !files.value.sign2) {
    return showMsg('No new signature selected', 'warning')
  }

  loading.value = true
  try {
    const payload = new FormData()
    
    // Perhatikan: Vuetify v-model file input bisa array
    if (files.value.sign) {
       const f = Array.isArray(files.value.sign) ? files.value.sign[0] : files.value.sign
       payload.append('sign', f)
    }
    if (files.value.sign2) {
       const f = Array.isArray(files.value.sign2) ? files.value.sign2[0] : files.value.sign2
       payload.append('sign2', f)
    }

    await api.put('/profile/signatures', payload, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })

    showMsg('Signatures updated successfully!')
    // Reset input file
    files.value.sign = null
    files.value.sign2 = null
    await fetchProfile() // Refresh preview dari server URL
  } catch (err) {
    console.error(err)
    showMsg('Failed to update signatures', 'error')
  } finally {
    loading.value = false
  }
}

// 5. Save Password
const savePassword = async () => {
  if (!passwords.value.new) return
  if (passwords.value.new !== passwords.value.confirm) {
    return showMsg('Passwords do not match', 'error')
  }

  loading.value = true
  try {
    await api.put('/profile/password', {
      password: passwords.value.new
    })
    showMsg('Password changed successfully!')
    passwords.value.new = ''
    passwords.value.confirm = ''
  } catch (err) {
    showMsg('Failed to change password', 'error')
  } finally {
    loading.value = false
  }
}

onMounted(fetchProfile)
</script>