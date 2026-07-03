<script setup lang="ts">
import { SwitchButton } from '@element-plus/icons-vue'
import { useUserStore } from '../../stores/user'

const { state: user } = useUserStore()

function handleLogout() {
  // TODO: 接入登出逻辑
}
</script>

<template>
  <header class="app-header">
    <div class="header-bg" />

    <div class="header-content">
      <div class="header-left" />

      <div class="header-right">
        <el-avatar :size="36" src="https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png" />
        <span class="user-name">{{ user.name }}</span>
        <el-divider direction="vertical" />
        <el-button link class="logout-btn" @click="handleLogout">
          <el-icon :size="18"><SwitchButton /></el-icon>
        </el-button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: relative;
  height: 60px;
  flex-shrink: 0;
  overflow: hidden;
}

.header-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #e8f4fc 0%, #f0f7ff 40%, #ffffff 100%);
}

.header-bg::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    radial-gradient(ellipse at 20% 50%, rgba(87, 185, 185, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 20%, rgba(100, 180, 255, 0.1) 0%, transparent 40%);
}

.header-content {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 24px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-name {
  font-size: 14px;
  color: #333;
  font-weight: 500;
}

.logout-btn {
  color: #666;
  padding: 4px;
}

.logout-btn:hover {
  color: #57b9b9;
}
</style>
