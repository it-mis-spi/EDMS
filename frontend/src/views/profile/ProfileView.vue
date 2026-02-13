<template>
  <v-container>
    <div class="mb-4">
      <h2>My Profile</h2>
      <div class="text-caption text-grey">Manage your account settings, signatures, and stamp</div>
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
            <v-tab 
              v-if="canAccessStamp" 
              value="stamp"
            >
              <v-icon start>mdi-seal</v-icon> Stamp
            </v-tab>
            <v-tab value="security"><v-icon start>mdi-lock</v-icon> Security</v-tab>
          </v-tabs>

          <v-card-text>
            <v-window v-model="tab">
              <!-- GENERAL -->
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
                      <v-select
                        v-model="formData.division"
                        :items="divisions"
                        label="Division"
                        variant="outlined"
                        density="comfortable"
                        prepend-inner-icon="mdi-domain"
                        placeholder="Select Division"
                        :loading="loadingDivisions"
                        clearable
                      ></v-select>
                    </v-col>
                  </v-row>
                  <v-btn color="primary" class="mt-2" @click="saveGeneral" :loading="loading">
                    Save Changes
                  </v-btn>
                </v-form>
              </v-window-item>

              <!-- SIGNATURES -->
              <v-window-item value="signatures">
                <v-alert type="info" variant="tonal" class="mb-4" density="compact">
                  Upload PNG format with transparent background for better document results.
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
                        label="Upload Signature 1"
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
                      <div class="text-subtitle-2 mb-2">Secondary Signature / Initial</div>
                      <div class="d-flex justify-center align-center bg-grey-lighten-4 rounded mb-2" style="height: 120px;">
                        <img 
                          v-if="previews.sign2" 
                          :src="previews.sign2" 
                          style="max-height: 100px; max-width: 100%; object-fit: contain;" 
                        />
                        <span v-else class="text-caption text-grey">No Initial</span>
                      </div>
                      <v-file-input
                        v-model="files.sign2"
                        label="Upload Signature 2"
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

              <!-- STAMP - Only for President Director, Director, Manager -->
              <v-window-item 
                v-if="canAccessStamp" 
                value="stamp"
              >
                <v-alert type="info" variant="tonal" class="mb-4" density="compact">
                  Upload official stamp (PNG transparent recommended, ideal size ~400×400 px or landscape 600×200 px)
                </v-alert>

                <v-row>
                  <v-col cols="12" md="6">
                    <v-card border flat class="pa-2">
                      <div class="text-subtitle-2 mb-2">Official Company Stamp</div>
                      
                      <div class="d-flex justify-center align-center bg-grey-lighten-4 rounded mb-2" style="height: 160px; overflow: hidden;">
                        <img 
                          v-if="previews.stamp" 
                          :src="previews.stamp" 
                          style="max-height: 140px; max-width: 100%; object-fit: contain;" 
                        />
                        <span v-else class="text-caption text-grey">No stamp uploaded</span>
                      </div>

                      <v-file-input
                        v-model="files.stamp"
                        label="Upload Stamp"
                        accept="image/png, image/jpeg"
                        variant="outlined"
                        density="compact"
                        prepend-icon=""
                        prepend-inner-icon="mdi-seal"
                        :rules="[v => !v || !v.length || v[0].size <= 3000000 || 'Maximum file size is 3 MB']"
                        @update:modelValue="onFileChange($event, 'stamp')"
                      ></v-file-input>
                    </v-card>
                  </v-col>
                </v-row>

                <v-btn 
                  color="primary" 
                  class="mt-4" 
                  @click="saveStamp" 
                  :loading="loading"
                  :disabled="!files.stamp"
                >
                  Update Stamp
                </v-btn>
              </v-window-item>

              <!-- SECURITY -->
              <v-window-item value="security">
                <v-form ref="passwordForm" @submit.prevent="savePassword">
                  <div class="mt-6">
                    <v-text-field
                      v-model="passwords.new"
                      :append-inner-icon="showNewPassword ? 'mdi-eye' : 'mdi-eye-off'"
                      :type="showNewPassword ? 'text' : 'password'"
                      label="New Password"
                      variant="outlined"
                      prepend-inner-icon="mdi-lock-outline"
                      :rules="newPasswordRules"
                      @click:append-inner="showNewPassword = !showNewPassword"
                    ></v-text-field>

                    <v-text-field
                      v-model="passwords.confirm"
                      :append-inner-icon="showConfirmPassword ? 'mdi-eye' : 'mdi-eye-off'"
                      :type="showConfirmPassword ? 'text' : 'password'"
                      label="Confirm New Password"
                      variant="outlined"
                      prepend-inner-icon="mdi-lock-check-outline"
                      :rules="confirmPasswordRules"
                      @click:append-inner="showConfirmPassword = !showConfirmPassword"
                    ></v-text-field>

                    <v-btn 
                      color="primary" 
                      class="mt-6" 
                      type="submit"
                      :loading="loading"
                      :disabled="loading"
                    >
                      Change Password
                    </v-btn>
                  </div>
                </v-form>
              </v-window-item>

            </v-window>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" location="top right" timeout="5000">
      {{ snackbar.message }}
      <template #actions>
        <v-btn variant="text" @click="snackbar.show = false">Close</v-btn>
      </template>
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import api from '@/services/api'

const tab = ref('general')
const loading = ref(false)
const loadingDivisions = ref(false)

const formData = ref({
  name: '',
  full_name: '',
  division: '',
  role: '',
  role_id: null
})

const files = ref({
  sign: null,
  sign2: null,
  stamp: null
})

const previews = ref({
  sign: null,
  sign2: null,
  stamp: null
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

// Data divisions from database
const divisions = ref([])

const showMsg = (msg, color = 'success') => {
  snackbar.value = { show: true, message: msg, color }
}

// Computed to check Stamp tab access
// Only for role: President Director, Director, Manager
const canAccessStamp = computed(() => {
  const allowedRoles = ['President Director', 'Director', 'Manager', 'Administrator'] // Administrator juga bisa akses
  return allowedRoles.includes(formData.value.role)
})

// Form ref for password validation
const passwordForm = ref(null)
const showNewPassword = ref(false)
const showConfirmPassword = ref(false)

// New password validation rules
const newPasswordRules = [
  v => !!v || 'Password is required',
  v => (v && v.length >= 8) || 'Password must be at least 8 characters',
  v => /(?=.*[a-z])/.test(v) || 'Must contain lowercase letter',
  v => /(?=.*[A-Z])/.test(v) || 'Must contain uppercase letter',
  v => /(?=.*\d)/.test(v) || 'Must contain number',
]

// Confirm password rules
const confirmPasswordRules = [
  v => !!v || 'Password confirmation is required',
  v => v === passwords.value.new || 'Passwords do not match'
]

// Fetch Divisions from database
const fetchDivisions = async () => {
  loadingDivisions.value = true
  try {
    const { data } = await api.get('/divisions')
    
    // If response is direct array
    if (Array.isArray(data)) {
      divisions.value = data
    } 
    // If response is object with 'data' property
    else if (data.data && Array.isArray(data.data)) {
      divisions.value = data.data
    }
    
  } catch (err) {
    console.error('Fetch divisions error:', err)
    showMsg('Failed to load divisions data', 'error')
    // Fallback to static data if API fails
    divisions.value = ['IT', 'HR', 'Finance', 'Marketing', 'Operations']
  } finally {
    loadingDivisions.value = false
  }
}

// Fetch Profile
const fetchProfile = async () => {
  try {
    const { data } = await api.get('/auth/me')
    const user = data.data
    
    formData.value = {
      name: user.name,
      full_name: user.full_name,
      division: user.division,
      role: user.role,
      role_id: user.role_id
    }

    const apiBase = import.meta.env.VITE_BASE_URL.replace('/api', '')
    previews.value.sign  = user.sign  ? `${apiBase}/${user.sign}`  : null
    previews.value.sign2 = user.sign2 ? `${apiBase}/${user.sign2}` : null
    previews.value.stamp = user.stamp ? `${apiBase}/${user.stamp}` : null

  } catch (err) {
    console.error('Fetch profile error:', err)
    showMsg('Failed to load profile data', 'error')
  }
}

// Preview file
const onFileChange = (fileOrArray, type) => {
  const file = Array.isArray(fileOrArray) ? fileOrArray[0] : fileOrArray
  if (file) {
    previews.value[type] = URL.createObjectURL(file)
  }
}

// Save General
const saveGeneral = async () => {
  loading.value = true
  try {
    await api.put('/profile', {
      name: formData.value.name,
      full_name: formData.value.full_name,
      division: formData.value.division
    })
    showMsg('Profile information saved successfully')
    await fetchProfile()
  } catch (err) {
    showMsg(err.response?.data?.message || 'Failed to save profile', 'error')
  } finally {
    loading.value = false
  }
}

// Save Signatures
const saveSignatures = async () => {
  if (!files.value.sign && !files.value.sign2) {
    return showMsg('No new signature selected', 'warning')
  }

  loading.value = true
  try {
    const payload = new FormData()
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

    showMsg('Signatures updated successfully')
    files.value.sign = null
    files.value.sign2 = null
    await fetchProfile()
  } catch (err) {
    showMsg('Failed to update signatures', 'error')
  } finally {
    loading.value = false
  }
}

// Save Stamp
const saveStamp = async () => {
  if (!files.value.stamp) {
    return showMsg('No stamp file selected', 'warning')
  }

  loading.value = true
  try {
    const payload = new FormData()
    const file = Array.isArray(files.value.stamp) ? files.value.stamp[0] : files.value.stamp
    payload.append('stamp', file)

    await api.put('/profile/stamp', payload, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })

    showMsg('Stamp updated successfully')
    files.value.stamp = null
    await fetchProfile()
  } catch (err) {
    showMsg(err.response?.data?.message || 'Failed to update stamp', 'error')
  } finally {
    loading.value = false
  }
}

// Save Password
const savePassword = async () => {
  const { valid } = await passwordForm.value.validate()
  
  if (!valid) {
    showMsg('Please check your password inputs', 'error')
    return
  }

  loading.value = true

  try {
    await api.put('/profile/password', {
      password: passwords.value.new,
      password_confirmation: passwords.value.confirm
    })

    showMsg('Password changed successfully!', 'success')
    
    // Reset form
    passwords.value.new = ''
    passwords.value.confirm = ''
    passwordForm.value.resetValidation()
  } catch (err) {
    console.error('Password change error:', err?.response?.data)

    let errorMessage = 'Failed to change password'

    if (err?.response?.data?.message) {
      errorMessage = err.response.data.message
    } else if (err?.response?.data?.errors) {
      const errors = err.response.data.errors
      errorMessage = Object.values(errors).flat().join(' • ')
    }

    showMsg(errorMessage, 'error')
  } finally {
    loading.value = false
  }
}

// Load data on component mounted
onMounted(async () => {
  await fetchDivisions() // Fetch divisions first
  await fetchProfile()   // Then fetch profile
})
</script>