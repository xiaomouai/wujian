<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { Fold, Expand } from '@element-plus/icons-vue'
import AppSidebar from '../components/layout/AppSidebar.vue'
import AppHeader from '../components/layout/AppHeader.vue'

const collapsed = ref(false)
const route = useRoute()

const pageTitle = computed(() => {
  const matched = [...route.matched].reverse().find((r) => r.meta?.title)
  return (matched?.meta?.title as string) || ''
})

function toggleSidebar() {
  collapsed.value = !collapsed.value
}
</script>

<template>
  <div class="admin-layout">
    <AppSidebar :collapsed="collapsed" />

    <div class="main-wrapper">
      <AppHeader />

      <div class="content-wrapper">
        <div class="page-bar">
          <el-button link class="toggle-btn" @click="toggleSidebar">
            <el-icon :size="20">
              <Fold v-if="!collapsed" />
              <Expand v-else />
            </el-icon>
          </el-button>
          <span class="page-title">{{ pageTitle }}</span>
        </div>

        <div class="page-content">
          <router-view />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.admin-layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.main-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: #f5f7fa;
}

.content-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.page-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 48px;
  padding: 0 16px;
  background: #fff;
  border-bottom: 1px solid #ebeef5;
  flex-shrink: 0;
}

.toggle-btn {
  color: #606266;
  padding: 4px;
}

.page-title {
  font-size: 15px;
  font-weight: 500;
  color: #303133;
}

.page-content {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 0;
}
</style>
