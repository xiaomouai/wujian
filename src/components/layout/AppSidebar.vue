<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as Icons from '@element-plus/icons-vue'
import { menuConfig } from '../../config/menu'

defineProps<{
  collapsed: boolean
}>()

const route = useRoute()
const router = useRouter()

const activeMenu = computed(() => route.path)

const defaultOpeneds = ['in-hospital']

function getIcon(name: string) {
  return (Icons as Record<string, unknown>)[name]
}

function handleSelect(path: string) {
  if (path) router.push(path)
}
</script>

<template>
  <aside class="app-sidebar" :class="{ collapsed }">
    <div class="sidebar-logo" @click="router.push('/exam/in-hospital/archive')">
      <el-icon :size="28" color="#fff"><FirstAidKit /></el-icon>
      <span v-show="!collapsed" class="logo-text">五健筛查管理平台</span>
    </div>

    <el-menu
      :default-active="activeMenu"
      :default-openeds="defaultOpeneds"
      :collapse="collapsed"
      background-color="transparent"
      text-color="#fff"
      active-text-color="#fff"
      :collapse-transition="false"
      class="sidebar-menu"
      @select="handleSelect"
    >
      <template v-for="item in menuConfig" :key="item.key">
        <el-sub-menu v-if="item.children?.length" :index="item.key">
          <template #title>
            <el-icon><component :is="getIcon(item.icon)" /></el-icon>
            <span>{{ item.title }}</span>
          </template>
          <el-menu-item
            v-for="child in item.children"
            :key="child.key"
            :index="child.path!"
          >
            <el-icon><component :is="getIcon(child.icon)" /></el-icon>
            <span>{{ child.title }}</span>
          </el-menu-item>
        </el-sub-menu>

        <el-menu-item v-else :index="item.path!">
          <el-icon><component :is="getIcon(item.icon)" /></el-icon>
          <span>{{ item.title }}</span>
        </el-menu-item>
      </template>
    </el-menu>
  </aside>
</template>

<style scoped>
.app-sidebar {
  width: 220px;
  height: 100vh;
  background-color: #57b9b9;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  transition: width 0.3s;
  overflow: hidden;
}

.app-sidebar.collapsed {
  width: 64px;
}

.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 20px 16px;
  white-space: nowrap;
  cursor: pointer;
}

.logo-text {
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.sidebar-menu {
  border-right: none;
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}

.sidebar-menu:not(.el-menu--collapse) {
  width: 220px;
}

:deep(.el-sub-menu__title),
:deep(.el-menu-item) {
  height: 48px;
  line-height: 48px;
  background-color: transparent !important;
}

:deep(.el-menu-item.is-active) {
  background-color: rgba(0, 0, 0, 0.28) !important;
}

:deep(.el-sub-menu__title:hover),
:deep(.el-menu-item:hover) {
  background-color: transparent !important;
}

:deep(.el-menu-item.is-active:hover) {
  background-color: rgba(0, 0, 0, 0.28) !important;
}

:deep(.el-sub-menu .el-menu) {
  background-color: transparent !important;
}

:deep(.el-sub-menu__icon-arrow) {
  color: rgba(255, 255, 255, 0.7);
}
</style>
