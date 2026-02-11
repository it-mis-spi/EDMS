<template>
  <v-container fluid>

    <!-- HEADER -->
    <div class="d-flex align-center justify-space-between mb-4">
      <div>
        <h2 class="text-h5 font-weight-bold">Draft Documents</h2>
        <div class="text-caption text-medium-emphasis">
          Documents that are not yet sent for signing
        </div>
      </div>

      <v-btn color="primary" prepend-icon="mdi-upload" to="/documents/upload">
        Upload
      </v-btn>
    </div>

    <!-- TABLE -->
    <v-card elevation="2">
      <v-data-table :headers="headers" :items="documents" :loading="loading" item-value="id">

        <template #item.created_at="{ item }">
          {{ formatDate(item.created_at) }}
        </template>

        <template #item.actions="{ item }">
          <div class="d-flex ga-1">

            <v-btn icon variant="text" @click="openDetail(item.id)">
              <v-icon>mdi-eye</v-icon>
            </v-btn>

            <v-btn icon variant="text" color="primary" @click="download(item.id)">
              <v-icon>mdi-download</v-icon>
            </v-btn>

            <!-- SEND WITH DIALOG -->
            <v-tooltip location="top" text="Send Request">
              <template #activator="{ props }">
                <v-btn icon variant="text" color="primary" v-bind="props" @click.stop="openSendDialog(item)">
                  <v-icon>mdi-send</v-icon>
                </v-btn>
              </template>
            </v-tooltip>

            <v-tooltip location="top" text="Delete">
              <template #activator="{ props }">
                <v-btn icon variant="text" color="error" v-bind="props" @click.stop="deleteDocument(item.id)">
                  <v-icon>mdi-delete</v-icon>
                </v-btn>
              </template>
            </v-tooltip>

          </div>
        </template>

        <template #no-data>
          <div class="py-8 text-center text-medium-emphasis">No draft documents found</div>
        </template>

      </v-data-table>
    </v-card>

    <!-- SEND DIALOG -->
    <v-dialog v-model="sendDialog.visible" max-width="420">
      <v-card>
        <v-card-title class="text-h6">Select Signers</v-card-title>

        <v-tabs v-model="activeTab" color="primary" grow>
          <br>
          <v-tab value="schema">Schema</v-tab>
          <br>
          <v-tab value="user">User</v-tab>
        </v-tabs>

        <v-card-text class="pt-6">
          <v-window v-model="activeTab">

            <v-window-item value="schema">
              <div class="d-flex flex-column ga-4">
                <br>
                <v-autocomplete
                  v-model="sendDialog.selectedSchema"
                  :items="schemaOptions"
                  item-title="name"
                  item-value="id"
                  label="Select schema"
                  variant="outlined"
                  clearable
                />

                <v-text-field label="Signer order" readonly :model-value="signerDisplay" />
              </div>
            </v-window-item>

            <v-window-item value="user">
              <br>
              <v-autocomplete
                v-model="sendDialog.selectedUsers"
                v-model:search="userSearch"
                :items="filteredUsers"
                item-title="name"
                return-object
                label="Select users"
                multiple
                chips
                closable-chips
                variant="outlined"
                clearable
                hide-no-data
              />
            </v-window-item>

          </v-window>
        </v-card-text>

        <v-card-actions class="px-6 pb-4">
          <v-spacer />
          <v-btn variant="text" @click="sendDialog.visible=false">Cancel</v-btn>
          <v-btn color="primary" variant="elevated" @click="confirmSend">Send</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- DELETE DIALOG -->
    <v-dialog v-model="deleteDialog" width="420">
      <v-card>
        <v-card-title class="text-h6">Delete Document</v-card-title>
        <v-card-text>Document will be permanently deleted.</v-card-text>
        <v-card-actions class="justify-end">
          <v-btn variant="text" @click="deleteDialog=false">Cancel</v-btn>
          <v-btn color="error" :loading="deleteLoading" @click="confirmDelete">Delete</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" location="top right" timeout="3000">
      {{ snackbar.text }}
    </v-snackbar>

  </v-container>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/services/api'

const router = useRouter()

const loading = ref(false)
const documents = ref([])
const users = ref([])

const snackbar = ref({ show:false, text:'', color:'success' })
const notify=(t,c='success')=>{snackbar.value={show:true,text:t,color:c}}

const headers=[
  {title:'Title',key:'title'},
  {title:'Created At',key:'created_at'},
  {title:'Actions',key:'actions',sortable:false}
]

/* SEND DIALOG */
const activeTab=ref('schema')
const sendDialog=reactive({visible:false,docId:null,selectedSchema:null,selectedUsers:[]})
const userSearch=ref('')

const schemaOptions=[
  {id:'po_material',name:'PO Material'},
  {id:'product_master_circulation',name:'Product Master Circulation'}
]

const SCHEMA_SIGNER_MAP={
  po_material:[{id:13,name:'Irfan'},{id:14,name:'Kamal'},{id:15,name:'Sakatomo'}],
  product_master_circulation:[{id:4,name:'Budi'},{id:6,name:'Andi'}]
}

watch(()=>sendDialog.selectedSchema,(schema)=>{
  sendDialog.selectedUsers=[]
  if(schema&&SCHEMA_SIGNER_MAP[schema]) sendDialog.selectedUsers=[...SCHEMA_SIGNER_MAP[schema]]
})

const filteredUsers=computed(()=>{
  if(!userSearch.value) return []
  return users.value.filter(u=>u.name.toLowerCase().includes(userSearch.value.toLowerCase()))
})

const signerDisplay=computed(()=>sendDialog.selectedUsers.map((u,i)=>`${i+1}. ${u.name}`).join(' → '))

/* API */
const fetchDrafts=async()=>{
  loading.value=true
  try{const r=await api.get('/documents/draft');documents.value=r.data?.data||[]}catch(e){notify('Failed load draft','error')}finally{loading.value=false}
}

const fetchUsers=async()=>{const r=await api.get('/users');users.value=r.data?.data||[]}

/* ACTIONS */
const openDetail=id=>router.push(`/documents/${id}`)
const download=id=>window.open(import.meta.env.VITE_BASE_URL+`/documents/${id}/download`,'_blank')

const openSendDialog=doc=>{sendDialog.visible=true;sendDialog.docId=doc.id;sendDialog.selectedSchema=null;sendDialog.selectedUsers=[];activeTab.value='schema'}

const confirmSend=async()=>{
  if(!sendDialog.selectedUsers.length){notify('Select signer','error');return}
  const payload={schema:sendDialog.selectedSchema,signers:sendDialog.selectedUsers.map((u,i)=>({user_id:u.id,order:i+1}))}
  try{await api.post(`/documents/${sendDialog.docId}/send`,payload);notify('Document sent');sendDialog.visible=false;fetchDrafts()}catch(e){notify(e.response?.data?.message||'Send failed','error')}
}

const deleteDialog=ref(false)
const deleteLoading=ref(false)
const selectedId=ref(null)
const deleteDocument=id=>{selectedId.value=id;deleteDialog.value=true}
const confirmDelete=async()=>{deleteLoading.value=true;try{await api.delete(`/documents/${selectedId.value}`);notify('Deleted');deleteDialog.value=false;fetchDrafts()}catch(e){notify('Delete failed','error')}finally{deleteLoading.value=false}}

const formatDate=d=>{if(!d)return'-';const x=new Date(d);if(isNaN(x))return'-';return x.toLocaleString('id-ID',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}

onMounted(()=>{fetchDrafts();fetchUsers()})
</script>
