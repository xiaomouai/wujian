<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useExamStore } from '../../../stores/exam'
import { getScreeningFieldCatalog } from '../../../utils/screening'
import { SCREENING_CATEGORY_LABELS, type ScreeningCategory } from '../../../types/exam'

const store = useExamStore()
const catalog = getScreeningFieldCatalog()
const enabledKeys = ref<string[]>([])

const categories: ScreeningCategory[] = ['weight', 'vision', 'oral', 'bone', 'mental']

const groupedCatalog = computed(() =>
  categories.map((category) => ({
    category,
    title: SCREENING_CATEGORY_LABELS[category],
    fields: catalog.filter((f) => f.category === category),
  })),
)

onMounted(() => {
  enabledKeys.value = [...store.getEnabledFieldKeys()]
})

function isEnabled(key: string) {
  return enabledKeys.value.includes(key)
}

function toggleField(key: string, checked: boolean) {
  if (checked) {
    if (!enabledKeys.value.includes(key)) enabledKeys.value.push(key)
  } else {
    enabledKeys.value = enabledKeys.value.filter((k) => k !== key)
  }
}

function toggleCategory(category: ScreeningCategory, checked: boolean) {
  const keys = catalog.filter((f) => f.category === category).map((f) => f.key)
  if (checked) {
    const set = new Set([...enabledKeys.value, ...keys])
    enabledKeys.value = [...set]
  } else {
    enabledKeys.value = enabledKeys.value.filter((k) => !keys.includes(k))
  }
}

function isCategoryAllChecked(category: ScreeningCategory) {
  const keys = catalog.filter((f) => f.category === category).map((f) => f.key)
  return keys.length > 0 && keys.every((k) => enabledKeys.value.includes(k))
}

function isCategoryIndeterminate(category: ScreeningCategory) {
  const keys = catalog.filter((f) => f.category === category).map((f) => f.key)
  const checked = keys.filter((k) => enabledKeys.value.includes(k)).length
  return checked > 0 && checked < keys.length
}

function handleSelectAll() {
  enabledKeys.value = catalog.map((f) => f.key)
}

function handleClearAll() {
  enabledKeys.value = []
}

function handleReset() {
  enabledKeys.value = [...store.getEnabledFieldKeys()]
}

function handleSave() {
  if (!enabledKeys.value.length) {
    ElMessage.warning('请至少勾选一个筛查项目')
    return
  }
  store.setEnabledFieldKeys(enabledKeys.value)
  ElMessage.success('体检项目配置已保存')
}
</script>

<template>
  <div class="in-hospital-page">
    <div class="item-config-page">
    <div class="page-header">
      <h2>体检项目配置</h2>
      <p>勾选需要在「筛查信息登记」页面展示的筛查项目，取消勾选的项目将不在登记页面显示</p>
    </div>

    <div class="toolbar">
      <div class="toolbar-left">
        <el-button @click="handleSelectAll">全选</el-button>
        <el-button @click="handleClearAll">全不选</el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>
      <el-button type="primary" @click="handleSave">保存配置</el-button>
    </div>

    <div class="config-sections">
      <section v-for="group in groupedCatalog" :key="group.category" class="config-section">
        <div class="section-header">
          <el-checkbox
            :model-value="isCategoryAllChecked(group.category)"
            :indeterminate="isCategoryIndeterminate(group.category)"
            @change="(val: string | number | boolean) => toggleCategory(group.category, Boolean(val))"
          >
            {{ group.title }}
          </el-checkbox>
          <span class="section-count">
            {{ group.fields.filter((f) => isEnabled(f.key)).length }}/{{ group.fields.length }}
          </span>
        </div>

        <div class="field-grid">
          <el-checkbox
            v-for="field in group.fields"
            :key="field.key"
            :model-value="isEnabled(field.key)"
            class="field-checkbox"
            @change="(val: string | number | boolean) => toggleField(field.key, Boolean(val))"
          >
            <span class="field-label">{{ field.label }}</span>
            <span v-if="field.unit" class="field-meta">（{{ field.unit }}）</span>
            <el-tag v-if="field.readonly" size="small" type="info" class="field-tag">自动计算</el-tag>
          </el-checkbox>
        </div>
      </section>
    </div>
    </div>
  </div>
</template>

<style scoped>
.in-hospital-page {
  padding: 0 20px 20px;
  height: 100%;
  overflow: auto;
  background: #fff;
}

.item-config-page {
  padding-top: 8px;
}

.page-header {
  margin-bottom: 20px;
}

.page-header h2 {
  font-size: 20px;
  color: #303133;
  margin-bottom: 6px;
}

.page-header p {
  font-size: 14px;
  color: #909399;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 12px;
}

.toolbar-left {
  display: flex;
  gap: 8px;
}

.config-sections {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.config-section {
  border: 1px solid #ebeef5;
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: #f5f7fa;
  border-bottom: 1px solid #ebeef5;
}

.section-header :deep(.el-checkbox__label) {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.section-count {
  font-size: 13px;
  color: #909399;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px 16px;
  padding: 16px;
}

.field-checkbox {
  margin-right: 0;
  height: auto;
  align-items: flex-start;
}

.field-checkbox :deep(.el-checkbox__label) {
  white-space: normal;
  line-height: 1.4;
}

.field-label {
  color: #303133;
}

.field-meta {
  color: #909399;
  font-size: 12px;
}

.field-tag {
  margin-left: 4px;
  vertical-align: middle;
}

@media (max-width: 1200px) {
  .field-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 768px) {
  .field-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
