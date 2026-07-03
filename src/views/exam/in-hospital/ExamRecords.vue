<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Search, View, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useExamStore } from '../../../stores/exam'
import { normalizeScreeningType, type ExamStatus, type ScreeningType } from '../../../types/exam'
import { maskIdCard } from '../../../utils/desensitize'
import { displayAge, displayGender } from '../../../utils/idCard'

const router = useRouter()
const store = useExamStore()
const keyword = ref('')
const dateRange = ref<[Date, Date] | null>(null)
const statusFilter = ref<ExamStatus | null>(null)

const statusOptions: { label: string; value: ExamStatus }[] = [
  { label: '待登记', value: 'draft' },
  { label: '筛查中', value: 'screening' },
  { label: '已结论', value: 'concluded' },
]

const statusMap: Record<ExamStatus, { text: string; type: '' | 'success' | 'warning' | 'info' }> = {
  draft: { text: '待登记', type: 'info' },
  screening: { text: '筛查中', type: 'warning' },
  concluded: { text: '已结论', type: 'success' },
}

const screeningTypeTagMap: Record<ScreeningType, '' | 'success' | 'warning' | 'info'> = {
  院内初筛: 'info',
  院内复筛: 'success',
}

function parseVisitDate(visitDate: string): Date | null {
  const normalized = visitDate.replace(/\./g, '/').replace(/-/g, '/')
  const d = new Date(normalized)
  return isNaN(d.getTime()) ? null : d
}

function isDateInRange(visitDate: string, range: [Date, Date]): boolean {
  const d = parseVisitDate(visitDate)
  if (!d) return false
  const [start, end] = range
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate())
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate())
  const visitDay = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  return visitDay >= startDay && visitDay <= endDay
}

const filteredRecords = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return store.state.examRecords.filter((r) => {
    if (statusFilter.value && r.status !== statusFilter.value) return false
    if (dateRange.value && !isDateInRange(r.visitDate, dateRange.value)) return false
    if (!kw) return true
    return (
      r.patientName.toLowerCase().includes(kw) ||
      r.patientIdCard.includes(kw) ||
      r.patientPhone.includes(kw)
    )
  })
})

function handleResetFilters() {
  keyword.value = ''
  dateRange.value = null
  statusFilter.value = null
}

function goDetail(id: string) {
  router.push(`/exam/in-hospital/records/${id}`)
}

async function handleDelete(id: string) {
  await ElMessageBox.confirm('确定删除该体检记录？', '提示', { type: 'warning' })
  store.deleteExamRecord(id)
  ElMessage.success('删除成功')
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('zh-CN')
}
</script>

<template>
  <div class="records-page">
    <div class="page-header">
      <h2>体检记录管理</h2>
      <p>管理患者就诊记录，进行筛查信息登记与结论报告生成</p>
    </div>

    <div class="toolbar">
      <el-input
        v-model="keyword"
        placeholder="搜索患者姓名、身份证号、电话"
        :prefix-icon="Search"
        clearable
        class="toolbar-item keyword-input"
      />
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        range-separator="至"
        start-placeholder="就诊开始日期"
        end-placeholder="就诊结束日期"
        class="toolbar-item date-range"
        clearable
      />
      <el-select
        v-model="statusFilter"
        placeholder="状态筛选"
        clearable
        class="toolbar-item status-select"
      >
        <el-option
          v-for="item in statusOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
      <el-button @click="handleResetFilters">重置</el-button>
    </div>

    <el-table :data="filteredRecords" stripe>
      <el-table-column type="index" label="#" width="50" />
      <el-table-column prop="patientName" label="患者姓名" width="100" />
      <el-table-column label="身份证号" min-width="180">
        <template #default="{ row }">{{ maskIdCard(row.patientIdCard) }}</template>
      </el-table-column>
      <el-table-column label="性别" width="60" align="center">
        <template #default="{ row }">
          {{ displayGender({ idCard: row.patientIdCard, gender: row.patientGender }) }}
        </template>
      </el-table-column>
      <el-table-column label="年龄" width="60" align="center">
        <template #default="{ row }">
          {{ displayAge({ idCard: row.patientIdCard, age: row.patientAge }) }}
        </template>
      </el-table-column>
      <el-table-column prop="patientPhone" label="电话" width="130" />
      <el-table-column prop="visitDate" label="就诊日期" width="120" />
      <el-table-column prop="department" label="科室" width="120" />
      <el-table-column label="筛查类型" width="110">
        <template #default="{ row }">
          <el-tag size="small" :type="screeningTypeTagMap[normalizeScreeningType(row.screeningType)]">
            {{ normalizeScreeningType(row.screeningType) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag size="small" :type="statusMap[row.status as ExamStatus].type">
            {{ statusMap[row.status as ExamStatus].text }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="报告" width="90">
        <template #default="{ row }">
          <el-tag v-if="row.reportGenerated" type="success" size="small">已生成</el-tag>
          <el-tag v-else type="info" size="small">未生成</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" width="170">
        <template #default="{ row }">{{ formatDate(row.updatedAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" :icon="View" @click="goDetail(row.id)">详情</el-button>
          <el-button link type="danger" :icon="Delete" @click="handleDelete(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-empty v-if="!filteredRecords.length" description="暂无符合条件的体检记录" />
  </div>
</template>

<style scoped>
.records-page {
  padding: 0 0 20px;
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
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.keyword-input {
  width: 280px;
}

.date-range {
  width: 280px;
}

.status-select {
  width: 140px;
}
</style>
