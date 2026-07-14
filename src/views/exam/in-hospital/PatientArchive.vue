<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Plus, Connection, ChatDotRound, Search, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import {
  DEFAULT_SCREENING_TYPE,
  SCREENING_TYPE_OPTIONS,
  type PatientSource,
  type ScreeningType,
} from '../../../types/exam'
import { useExamStore } from '../../../stores/exam'
import { validateIdCard, validatePhone } from '../../../utils/screening'
import { maskIdCard } from '../../../utils/desensitize'
import { parseIdCardGenderValue, parseIdCardAgeValue, displayGender, displayAge } from '../../../utils/idCard'
import HisSyncDialog from '../../../components/exam/HisSyncDialog.vue'
import WeChatArchiveDialog from '../../../components/exam/WeChatArchiveDialog.vue'

const router = useRouter()
const store = useExamStore()

const keyword = ref('')
const dateRange = ref<[Date, Date] | null>(null)
const sourceFilter = ref<PatientSource | null>(null)
const showHisDialog = ref(false)
const showWeChatDialog = ref(false)
const showManualDialog = ref(false)
const showScreeningTypeDialog = ref(false)
const pendingPatientId = ref('')
const pendingPatientName = ref('')
const selectedScreeningType = ref<ScreeningType>(DEFAULT_SCREENING_TYPE)
const formRef = ref<FormInstance>()

const form = ref({
  name: '',
  idCard: '',
  phone: '',
  gender: '' as '' | '男' | '女',
  age: undefined as number | undefined,
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  idCard: [
    { required: true, message: '请输入身份证号', trigger: 'blur' },
    {
      validator: (_r, v, cb) => (validateIdCard(v) ? cb() : cb(new Error('身份证号格式不正确'))),
      trigger: 'blur',
    },
  ],
  gender: [{ required: true, message: '请选择性别', trigger: 'change' }],
  age: [{ required: true, message: '请输入年龄', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入电话', trigger: 'blur' },
    {
      validator: (_r, v, cb) => (validatePhone(v) ? cb() : cb(new Error('手机号格式不正确'))),
      trigger: 'blur',
    },
  ],
}

const sourceMap: Record<PatientSource, string> = {
  manual: '手动建档',
  his: 'HIS同步',
  qrcode: '扫码建档',
  wechat: '微信建档',
  campus: '校园建档',
}

const sourceOptions: { label: string; value: PatientSource }[] = [
  { label: '手动建档', value: 'manual' },
  { label: 'HIS同步', value: 'his' },
  { label: '微信建档', value: 'wechat' },
  { label: '校园建档', value: 'campus' },
]

function isCreatedInRange(createdAt: string, range: [Date, Date]): boolean {
  const d = new Date(createdAt)
  if (isNaN(d.getTime())) return false
  const [start, end] = range
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate())
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59, 999)
  return d >= startDay && d <= endDay
}

const filteredPatients = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return store.state.patients.filter((p) => {
    if (sourceFilter.value && p.source !== sourceFilter.value) return false
    if (dateRange.value && !isCreatedInRange(p.createdAt, dateRange.value)) return false
    if (!kw) return true
    return (
      p.name.toLowerCase().includes(kw) ||
      p.idCard.includes(kw) ||
      p.phone.includes(kw)
    )
  })
})

function handleResetFilters() {
  keyword.value = ''
  dateRange.value = null
  sourceFilter.value = null
}

function sourceTagType(source: string): '' | 'success' | 'warning' | 'info' | 'danger' {
  const map: Record<string, '' | 'success' | 'warning' | 'info' | 'danger'> = {
    manual: '',
    his: 'success',
    qrcode: 'warning',
    wechat: 'info',
    campus: 'danger',
  }
  return map[source] ?? ''
}

function openManualDialog() {
  form.value = { name: '', idCard: '', phone: '', gender: '', age: undefined }
  showManualDialog.value = true
}

function onIdCardChange() {
  const idCard = form.value.idCard.trim()
  if (!validateIdCard(idCard)) return
  const gender = parseIdCardGenderValue(idCard)
  const age = parseIdCardAgeValue(idCard)
  if (gender) form.value.gender = gender
  if (age !== undefined) form.value.age = age
}

async function handleManualSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  const result = store.addPatient({
    name: form.value.name,
    idCard: form.value.idCard,
    phone: form.value.phone,
    gender: form.value.gender,
    age: form.value.age,
    source: 'manual',
  })
  if (result.success) {
    ElMessage.success('建档成功')
    showManualDialog.value = false
  } else {
    ElMessage.warning(result.message)
  }
}

async function handleDelete(id: string) {
  await ElMessageBox.confirm('确定删除该患者档案？', '提示', { type: 'warning' })
  const result = store.deletePatient(id)
  if (result.success) ElMessage.success('删除成功')
  else ElMessage.warning(result.message!)
}

function handleCreateRecord(patientId: string) {
  const patient = store.state.patients.find((p) => p.id === patientId)
  pendingPatientId.value = patientId
  pendingPatientName.value = patient?.name ?? ''
  selectedScreeningType.value = DEFAULT_SCREENING_TYPE
  showScreeningTypeDialog.value = true
}

async function confirmCreateRecord() {
  const patientId = pendingPatientId.value
  const screeningType = selectedScreeningType.value
  if (!patientId) return

  const existing = store.findTodayExamRecord(patientId, screeningType)
  if (existing) {
    try {
      await ElMessageBox.confirm(
        `患者「${pendingPatientName.value}」今日已创建「${screeningType}」体检记录，同一类型同一天仅可创建一条。`,
        '提示',
        {
          confirmButtonText: '查看',
          cancelButtonText: '取消',
          type: 'warning',
        },
      )
      showScreeningTypeDialog.value = false
      router.push(`/exam/in-hospital/records/${existing.id}`)
    } catch {
      // 点击取消，保持弹窗
    }
    return
  }

  const record = store.createExamRecord(patientId, screeningType)
  if (record) {
    showScreeningTypeDialog.value = false
    ElMessage.success(`已创建「${screeningType}」体检记录`)
    router.push(`/exam/in-hospital/records/${record.id}`)
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('zh-CN')
}
</script>

<template>
  <div class="archive-page">
    <div class="page-header">
      <h2>患者建档</h2>
      <p>支持手动新增、HIS 系统同步、微信提交确认三种建档方式</p>
    </div>

    <div class="action-bar">
      <el-button type="primary" size="large" :icon="Plus" @click="openManualDialog">手动新增</el-button>
      <el-button size="large" :icon="Connection" @click="showHisDialog = true">HIS 同步建档</el-button>
      <el-button size="large" :icon="ChatDotRound" @click="showWeChatDialog = true">微信建档</el-button>
    </div>

    <div class="toolbar">
      <el-input
        v-model="keyword"
        placeholder="搜索姓名、身份证号、电话"
        :prefix-icon="Search"
        clearable
        class="toolbar-item keyword-input"
      />
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        range-separator="至"
        start-placeholder="建档开始日期"
        end-placeholder="建档结束日期"
        class="toolbar-item date-range"
        clearable
      />
      <el-select
        v-model="sourceFilter"
        placeholder="建档方式"
        clearable
        class="toolbar-item source-select"
      >
        <el-option
          v-for="item in sourceOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
      <el-button @click="handleResetFilters">重置</el-button>
    </div>

    <el-table :data="filteredPatients" stripe>
      <el-table-column type="index" label="#" width="50" />
      <el-table-column prop="name" label="姓名" width="100" />
      <el-table-column label="身份证号" min-width="180">
        <template #default="{ row }">{{ maskIdCard(row.idCard) }}</template>
      </el-table-column>
      <el-table-column label="性别" width="70" align="center">
        <template #default="{ row }">{{ displayGender(row) }}</template>
      </el-table-column>
      <el-table-column label="年龄" width="70" align="center">
        <template #default="{ row }">{{ displayAge(row) }}</template>
      </el-table-column>
      <el-table-column prop="phone" label="电话" width="130" />
      <el-table-column label="建档方式" width="120">
        <template #default="{ row }">
          <el-tag size="small" :type="sourceTagType(row.source)">
            {{ sourceMap[row.source as keyof typeof sourceMap] }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="建档时间" width="170">
        <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="handleCreateRecord(row.id)">新建体检</el-button>
          <el-button link type="danger" :icon="Delete" @click="handleDelete(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-empty v-if="!filteredPatients.length" description="暂无符合条件的患者档案" />

    <el-dialog v-model="showScreeningTypeDialog" title="选择筛查类型" width="440px" destroy-on-close>
      <div class="screening-type-dialog-body">
        <p class="screening-type-tip">同一患者同一天同一筛查类型仅可创建一条体检记录</p>
        <el-radio-group v-model="selectedScreeningType" class="screening-type-group">
          <el-radio
            v-for="opt in SCREENING_TYPE_OPTIONS"
            :key="opt.value"
            :value="opt.value"
          >
            {{ opt.label }}
          </el-radio>
        </el-radio-group>
      </div>
      <template #footer>
        <el-button @click="showScreeningTypeDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmCreateRecord">确认创建</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showManualDialog" title="手动新增患者" width="520px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" placeholder="请输入患者姓名" />
        </el-form-item>
        <el-form-item label="身份证号" prop="idCard">
          <el-input
            v-model="form.idCard"
            placeholder="请输入18位身份证号"
            maxlength="18"
            @input="onIdCardChange"
            @blur="onIdCardChange"
          />
        </el-form-item>
        <el-form-item label="性别" prop="gender">
          <el-radio-group v-model="form.gender">
            <el-radio label="男">男</el-radio>
            <el-radio label="女">女</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="年龄" prop="age">
          <el-input-number
            v-model="form.age"
            :min="0"
            :max="150"
            controls-position="right"
            placeholder="请输入年龄"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="电话" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入手机号" maxlength="11" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showManualDialog = false">取消</el-button>
        <el-button type="primary" @click="handleManualSubmit">确认建档</el-button>
      </template>
    </el-dialog>

    <HisSyncDialog v-model:visible="showHisDialog" />
    <WeChatArchiveDialog v-model:visible="showWeChatDialog" />
  </div>
</template>

<style scoped>
.archive-page {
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

.action-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  flex-wrap: wrap;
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

.source-select {
  width: 140px;
}

.screening-type-dialog-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.screening-type-tip {
  margin-bottom: 16px;
  font-size: 14px;
  color: #909399;
  line-height: 1.5;
}

.screening-type-group {
  display: flex;
  justify-content: center;
  gap: 24px;
}
</style>
