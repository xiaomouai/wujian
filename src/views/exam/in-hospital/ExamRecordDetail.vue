<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Setting } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useExamStore } from '../../../stores/exam'
import { useUserStore } from '../../../stores/user'
import { analyzeScreening, syncStoredScreeningFields } from '../../../utils/screening'
import { generateReportHtml, getReportDownloadName, getReportTypeLabel } from '../../../utils/report'
import { maskIdCard } from '../../../utils/desensitize'
import ScreeningForm from '../../../components/exam/ScreeningForm.vue'
import ConclusionPanel from '../../../components/exam/ConclusionPanel.vue'
import UserScreeningFieldDialog from '../../../components/exam/UserScreeningFieldDialog.vue'
import {
  DEFAULT_SCREENING_TYPE,
  SCREENING_TYPE_OPTIONS,
  type ExamRecord,
  type ReportType,
  type ScreeningField,
  type ScreeningType,
} from '../../../types/exam'

const route = useRoute()
const router = useRouter()
const store = useExamStore()
const userStore = useUserStore()

const activeTab = ref('screening')
const record = ref<ExamRecord | null>(null)
const displayScreeningFields = ref<ScreeningField[]>([])
const fieldConfigVisible = ref(false)

const recordId = computed(() => route.params.id as string)
const currentUserId = computed(() => userStore.state.id)
const currentUserName = computed(() => userStore.state.name)

const userFieldKeys = computed(() => store.getUserScreeningFieldKeys(currentUserId.value))

const screeningType = computed({
  get: () => record.value?.screeningType ?? DEFAULT_SCREENING_TYPE,
  set: (value: ScreeningType) => handleScreeningTypeChange(value),
})

function syncDisplayFieldsFromRecord() {
  if (!record.value) {
    displayScreeningFields.value = []
    return
  }
  displayScreeningFields.value = store.getUserDisplayScreeningFields(
    record.value.screeningFields,
    currentUserId.value,
  )
}

function persistDisplayFieldsToRecord() {
  if (!record.value) return
  const editableKeys = new Set(userFieldKeys.value)
  const fieldsToSync = displayScreeningFields.value.filter((f) => editableKeys.has(f.key))
  record.value.screeningFields = syncStoredScreeningFields(
    record.value.screeningFields,
    fieldsToSync,
  )
}

onMounted(() => {
  const r = store.getExamRecord(recordId.value)
  if (!r) {
    ElMessage.error('体检记录不存在')
    router.replace('/exam/in-hospital/records')
    return
  }
  record.value = r
  if (!record.value.screeningType) {
    record.value.screeningType = DEFAULT_SCREENING_TYPE
    store.updateExamRecord(record.value.id, { screeningType: DEFAULT_SCREENING_TYPE })
  }
  syncDisplayFieldsFromRecord()
})

watch(
  () => store.state.screeningFieldConfig,
  () => {
    if (!record.value) return
    persistDisplayFieldsToRecord()
    syncDisplayFieldsFromRecord()
  },
  { deep: true },
)

function handleFieldConfigSaved() {
  if (!record.value) return
  persistDisplayFieldsToRecord()
  syncDisplayFieldsFromRecord()
}

function saveScreening() {
  if (!record.value) return
  if (!userFieldKeys.value.length) {
    ElMessage.warning('请先在「字段配置」中勾选您负责的筛查项目')
    return
  }
  persistDisplayFieldsToRecord()
  const visible = displayScreeningFields.value
  const hasData = visible.some(
    (f) => !f.readonly && f.value !== '' && f.value !== 0 && f.value !== undefined,
  )
  if (!hasData) {
    ElMessage.warning('请至少填写一项筛查信息')
    return
  }
  store.updateExamRecord(record.value.id, { status: 'screening' })
  ElMessage.success('筛查信息已保存')
}

function handleAnalyze() {
  if (!record.value) return
  const conclusions = analyzeScreening(record.value.screeningFields)
  store.updateExamRecord(record.value.id, { conclusions, status: 'screening' })
  ElMessage.success(`已识别 ${conclusions.filter((c) => c.level !== 'normal').length} 项阳性指征`)
}

function doGenerateReport(reportType: ReportType, successMessage: string) {
  if (!record.value) return
  const now = new Date().toLocaleString('zh-CN')
  const generatedReports = {
    ...record.value.generatedReports,
    [reportType]: { generatedAt: now },
  }
  const patch: Partial<ExamRecord> = {
    generatedReports,
    status: 'concluded',
  }
  if (reportType === 'comprehensive') {
    patch.reportGenerated = true
    patch.reportGeneratedAt = now
  }
  store.updateExamRecord(record.value.id, patch)
  record.value.generatedReports = generatedReports
  if (reportType === 'comprehensive') {
    record.value.reportGenerated = true
    record.value.reportGeneratedAt = now
  }
  record.value.status = 'concluded'
  ElMessage.success(successMessage)
}

function handleGenerateReport(reportType: ReportType) {
  doGenerateReport(reportType, `${getReportTypeLabel(reportType)}生成成功`)
}

function handleRegenerateReport(reportType: ReportType) {
  doGenerateReport(reportType, `${getReportTypeLabel(reportType)}已重新生成`)
}

function handleExport(reportType: ReportType) {
  if (!record.value) return
  const html = generateReportHtml(record.value, reportType)
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = getReportDownloadName(record.value, reportType)
  a.click()
  URL.revokeObjectURL(url)
  ElMessage.success(`${getReportTypeLabel(reportType)}已导出`)
}

function handleScreeningTypeChange(value: ScreeningType) {
  if (!record.value) return
  store.updateExamRecord(record.value.id, { screeningType: value })
  record.value.screeningType = value
}

function handlePrint(reportType: ReportType) {
  if (!record.value) return
  const html = generateReportHtml(record.value, reportType)
  const win = window.open('', '_blank')
  if (!win) {
    ElMessage.error('无法打开打印窗口，请检查浏览器弹窗设置')
    return
  }
  win.document.write(html)
  win.document.close()
  win.onload = () => win.print()
  ElMessage.success(`${getReportTypeLabel(reportType)}已打开打印预览`)
}
</script>

<template>
  <div v-if="record" class="detail-page">
    <div class="detail-header">
      <el-button :icon="ArrowLeft" link @click="router.push('/exam/in-hospital/records')">
        返回列表
      </el-button>
      <table class="patient-info-table">
        <tbody>
          <tr>
            <th>患者</th>
            <td>{{ record.patientName }}</td>
            <th>身份证号</th>
            <td>{{ maskIdCard(record.patientIdCard) }}</td>
            <th>电话</th>
            <td>{{ record.patientPhone }}</td>
            <th>筛查类型</th>
            <td class="screening-type-cell">
              <el-radio-group v-model="screeningType" size="small">
                <el-radio-button
                  v-for="opt in SCREENING_TYPE_OPTIONS"
                  :key="opt.value"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </el-radio-button>
              </el-radio-group>
            </td>
            <th>就诊日期</th>
            <td>{{ record.visitDate }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <el-tabs v-model="activeTab" class="detail-tabs">
      <el-tab-pane label="筛查信息登记" name="screening">
        <div class="tab-content">
          <div class="screening-toolbar">
            <div class="screening-toolbar-left">
              <span class="field-scope-hint">
                当前账号可编辑 {{ userFieldKeys.length }} 项筛查字段
              </span>
            </div>
            <el-button :icon="Setting" @click="fieldConfigVisible = true">字段配置</el-button>
          </div>
          <ScreeningForm v-if="displayScreeningFields.length" v-model:fields="displayScreeningFields" />
          <el-empty
            v-else
            description="暂未配置可编辑字段，请点击「字段配置」勾选您负责的筛查项目"
          />
          <div class="tab-footer">
            <el-button type="primary" @click="saveScreening">保存筛查信息</el-button>
          </div>
        </div>
      </el-tab-pane>

      <el-tab-pane label="筛查结论管理" name="conclusion">
        <div class="tab-content">
          <ConclusionPanel
            :record="record"
            :conclusions="record.conclusions"
            @analyze="handleAnalyze"
            @generate-report="handleGenerateReport"
            @regenerate-report="handleRegenerateReport"
            @export-report="handleExport"
            @print-report="handlePrint"
          />
        </div>
      </el-tab-pane>
    </el-tabs>

    <UserScreeningFieldDialog
      v-model:visible="fieldConfigVisible"
      :user-id="currentUserId"
      :user-name="currentUserName"
      @saved="handleFieldConfigSaved"
    />
  </div>
</template>

<style scoped>
.detail-page {
  padding: 20px;
  flex: 1;
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
}

.detail-header {
  margin-bottom: 16px;
}

.patient-info-table {
  width: 100%;
  margin-top: 12px;
  border-collapse: collapse;
  font-size: 13px;
  table-layout: auto;
}

.patient-info-table th,
.patient-info-table td {
  border: 1px solid #ebeef5;
  padding: 8px 12px;
  vertical-align: middle;
}

.patient-info-table th {
  background: #fafafa;
  color: #606266;
  font-weight: 400;
  white-space: nowrap;
}

.patient-info-table td {
  color: #303133;
}

.screening-type-cell {
  min-width: 200px;
  white-space: nowrap;
}

.detail-tabs {
  flex: 1;
}

.tab-content {
  padding: 4px 0;
}

.screening-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  gap: 12px;
}

.screening-toolbar-left {
  flex: 1;
  min-width: 0;
}

.field-scope-hint {
  font-size: 13px;
  color: #909399;
}

.tab-footer {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #ebeef5;
}
</style>
