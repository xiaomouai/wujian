<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { mockHisPatients } from '../../data/mockHis'
import type { HisPatient } from '../../types/exam'
import { useExamStore } from '../../stores/exam'
import { maskIdCard } from '../../utils/desensitize'

const visible = defineModel<boolean>('visible', { default: false })
const emit = defineEmits<{ created: [] }>()

const store = useExamStore()
const keyword = ref('')
const selected = ref<HisPatient | null>(null)

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return mockHisPatients
  return mockHisPatients.filter(
    (p) =>
      p.name.includes(kw) ||
      p.idCard.includes(kw) ||
      p.phone.includes(kw) ||
      p.visitNo.includes(kw),
  )
})

function handleSelect(row: HisPatient) {
  selected.value = row
}

function handleConfirm() {
  if (!selected.value) return
  const result = store.addPatient({
    name: selected.value.name,
    idCard: selected.value.idCard,
    phone: selected.value.phone,
    source: 'his',
  })
  if (result.success) {
    ElMessage.success('已从 HIS 同步建档成功')
    emit('created')
    visible.value = false
    selected.value = null
    keyword.value = ''
  } else {
    ElMessage.warning(result.message)
  }
}

function handleClose() {
  selected.value = null
  keyword.value = ''
}
</script>

<template>
  <el-dialog
    v-model="visible"
    title="从 HIS 系统同步建档"
    width="720px"
    destroy-on-close
    @close="handleClose"
  >
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="请从院内 HIS 系统数据中筛选并选择患者，确认后将自动创建档案"
      style="margin-bottom: 16px"
    />

    <el-input
      v-model="keyword"
      placeholder="搜索姓名、身份证号、电话、挂号单号"
      :prefix-icon="Search"
      clearable
      style="margin-bottom: 16px"
    />

    <el-table
      :data="filtered"
      highlight-current-row
      max-height="360"
      @current-change="handleSelect"
    >
      <el-table-column type="index" width="50" />
      <el-table-column prop="name" label="姓名" width="90" />
      <el-table-column label="身份证号" min-width="170">
        <template #default="{ row }">{{ maskIdCard(row.idCard) }}</template>
      </el-table-column>
      <el-table-column prop="phone" label="电话" width="120" />
      <el-table-column prop="department" label="科室" width="110" />
      <el-table-column prop="visitNo" label="挂号单号" width="140" />
      <el-table-column prop="visitDate" label="就诊日期" width="110" />
    </el-table>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :disabled="!selected" @click="handleConfirm">
        确认建档
      </el-button>
    </template>
  </el-dialog>
</template>
