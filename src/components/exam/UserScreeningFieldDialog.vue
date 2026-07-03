<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useExamStore } from '../../stores/exam'
import { getScreeningFieldCatalog } from '../../utils/screening'
import { SCREENING_CATEGORY_LABELS, type ScreeningCategory } from '../../types/exam'

const props = defineProps<{
  userId: string
  userName: string
}>()

const visible = defineModel<boolean>('visible', { default: false })

const emit = defineEmits<{
  saved: []
}>()

const store = useExamStore()
const enabledKeys = ref<string[]>([])

const categories: ScreeningCategory[] = ['weight', 'vision', 'oral', 'bone', 'mental']

const availableCatalog = computed(() => {
  const globalKeys = new Set(store.getEnabledFieldKeys())
  return getScreeningFieldCatalog().filter((f) => globalKeys.has(f.key))
})

const groupedCatalog = computed(() =>
  categories
    .map((category) => ({
      category,
      title: SCREENING_CATEGORY_LABELS[category],
      fields: availableCatalog.value.filter((f) => f.category === category),
    }))
    .filter((g) => g.fields.length > 0),
)

watch(visible, (open) => {
  if (open) {
    enabledKeys.value = [...store.getUserScreeningFieldKeys(props.userId)]
  }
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
  const keys = availableCatalog.value.filter((f) => f.category === category).map((f) => f.key)
  if (checked) {
    enabledKeys.value = [...new Set([...enabledKeys.value, ...keys])]
  } else {
    enabledKeys.value = enabledKeys.value.filter((k) => !keys.includes(k))
  }
}

function isCategoryAllChecked(category: ScreeningCategory) {
  const keys = availableCatalog.value.filter((f) => f.category === category).map((f) => f.key)
  return keys.length > 0 && keys.every((k) => enabledKeys.value.includes(k))
}

function isCategoryIndeterminate(category: ScreeningCategory) {
  const keys = availableCatalog.value.filter((f) => f.category === category).map((f) => f.key)
  const checked = keys.filter((k) => enabledKeys.value.includes(k)).length
  return checked > 0 && checked < keys.length
}

function handleSelectAll() {
  enabledKeys.value = availableCatalog.value.map((f) => f.key)
}

function handleClearAll() {
  enabledKeys.value = []
}

function handleReset() {
  enabledKeys.value = [...store.getUserScreeningFieldKeys(props.userId)]
}

function handleSave() {
  if (!enabledKeys.value.length) {
    ElMessage.warning('请至少勾选一个筛查项目')
    return
  }
  store.setUserScreeningFieldKeys(props.userId, enabledKeys.value)
  ElMessage.success('个人字段配置已保存')
  visible.value = false
  emit('saved')
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="`${userName} · 筛查字段配置`"
    width="720px"
    destroy-on-close
    class="user-field-dialog"
  >
    <p class="dialog-desc">
      勾选您在本页面可查看和编辑的筛查项目。保存体检信息时仅会更新您负责的字段，避免覆盖其他科室已录入的数据。
    </p>

    <div class="toolbar">
      <div class="toolbar-left">
        <el-button size="small" @click="handleSelectAll">全选</el-button>
        <el-button size="small" @click="handleClearAll">全不选</el-button>
        <el-button size="small" @click="handleReset">重置</el-button>
      </div>
      <span class="toolbar-hint">可选范围由机构「体检项目配置」决定</span>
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

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="handleSave">保存配置</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.dialog-desc {
  font-size: 13px;
  color: #909399;
  margin: 0 0 16px;
  line-height: 1.5;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  flex-wrap: wrap;
  gap: 8px;
}

.toolbar-left {
  display: flex;
  gap: 8px;
}

.toolbar-hint {
  font-size: 12px;
  color: #c0c4cc;
}

.config-sections {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 52vh;
  overflow-y: auto;
}

.config-section {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  overflow: hidden;
  background: #fff;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: #f5f7fa;
  border-bottom: 1px solid #ebeef5;
}

.section-header :deep(.el-checkbox__label) {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.section-count {
  font-size: 12px;
  color: #909399;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px 14px;
  padding: 12px 14px;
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
</style>
