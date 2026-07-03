<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PatientArchive from './PatientArchive.vue'
import ExamRecords from './ExamRecords.vue'

const route = useRoute()
const router = useRouter()

const activeTab = ref('archive')

onMounted(() => {
  syncTabFromRoute()
})

watch(() => route.path, syncTabFromRoute)

function syncTabFromRoute() {
  if (route.path.includes('/records')) {
    activeTab.value = 'records'
  } else {
    activeTab.value = 'archive'
  }
}

function handleTabChange(name: string | number) {
  const tab = String(name)
  if (tab === 'archive') {
    router.replace('/exam/in-hospital/archive')
  } else {
    router.replace('/exam/in-hospital/records')
  }
}
</script>

<template>
  <div class="in-hospital-page">
    <el-tabs v-model="activeTab" class="main-tabs" @tab-change="handleTabChange">
      <el-tab-pane label="患者建档" name="archive">
        <PatientArchive />
      </el-tab-pane>
      <el-tab-pane label="体检记录管理" name="records">
        <ExamRecords />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style scoped>
.in-hospital-page {
  padding: 0 20px 20px;
  height: 100%;
  overflow: auto;
  background: #fff;
}

.main-tabs {
  height: 100%;
}

:deep(.el-tabs__header) {
  margin-bottom: 0;
  background: #fff;
  padding-top: 8px;
}

:deep(.el-tabs__item) {
  font-size: 15px;
  height: 48px;
  line-height: 48px;
}

:deep(.el-tabs__content) {
  overflow: visible;
}
</style>
