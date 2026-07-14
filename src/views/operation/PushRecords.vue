<script setup lang="ts">
import { ref, computed } from 'vue'
import { Search, View, Checked, Promotion, Close, Plus, Download } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { UploadRawFile } from 'element-plus'
import { mockPushTasks } from '../../data/mockPush'
import { mockPushTemplates } from '../../data/mockPushTemplates'
import { useExamStore } from '../../stores/exam'
import { maskIdCard } from '../../utils/desensitize'
import {
  displayAge,
  displayGender,
  parseIdCardAgeValue,
  parseIdCardGenderValue,
} from '../../utils/idCard'
import {
  downloadPushImportTemplate,
  parsePushImportFile,
  type PushImportRow,
} from '../../utils/pushImport'
import {
  createPushPerson,
  formatDateTimeNow,
  isSamePushPerson,
  patientToPushPerson,
} from '../../utils/pushPerson'
import PushAudienceEditor from '../../components/operation/PushAudienceEditor.vue'
import type { Patient } from '../../types/exam'
import type {
  PushTask,
  PushTaskStatus,
  PushChannel,
  CreatePushChannel,
  PersonPushStatus,
  RiskLevel,
  PushPerson,
} from '../../types/push'

const store = useExamStore()
const tasks = ref<PushTask[]>(mockPushTasks.map((t) => structuredClone(t)))
const keyword = ref('')
const statusFilter = ref<PushTaskStatus | null>(null)

const auditVisible = ref(false)
const auditTask = ref<PushTask | null>(null)
const auditExecuteTime = ref('')

const detailVisible = ref(false)
const detailTask = ref<PushTask | null>(null)

const addPersonVisible = ref(false)
const addPersonTab = ref<'archive' | 'manual' | 'excel'>('archive')
const archiveKeyword = ref('')
const selectedArchiveIds = ref<string[]>([])
const manualForm = ref({
  name: '',
  idCard: '',
  phone: '',
})
const excelRows = ref<PushImportRow[]>([])
const excelFileName = ref('')
const excelParsing = ref(false)

const createVisible = ref(false)
const createForm = ref<{
  channels: CreatePushChannel[]
  smsTemplateId: string
  wechatTemplateId: string
  executeTime: string
}>({
  channels: ['sms'],
  smsTemplateId: '',
  wechatTemplateId: '',
  executeTime: '',
})
const createPersons = ref<PushPerson[]>([])
const audienceEditorRef = ref<InstanceType<typeof PushAudienceEditor> | null>(null)

const templates = mockPushTemplates

const smsTemplates = computed(() => templates.filter((t) => t.channel === 'sms'))
const wechatTemplates = computed(() => templates.filter((t) => t.channel === 'wechat'))

const selectedSmsTemplate = computed(() =>
  templates.find((t) => t.id === createForm.value.smsTemplateId),
)
const selectedWechatTemplate = computed(() =>
  templates.find((t) => t.id === createForm.value.wechatTemplateId),
)

const createUsesSms = computed(() => createForm.value.channels.includes('sms'))
const createUsesWechat = computed(() => createForm.value.channels.includes('wechat'))

const statusOptions: { label: string; value: PushTaskStatus }[] = [
  { label: '待审核', value: 'pending' },
  { label: '已审核', value: 'approved' },
  { label: '执行中', value: 'executing' },
  { label: '已完成', value: 'completed' },
  { label: '已终止', value: 'terminated' },
]

const statusMap: Record<
  PushTaskStatus,
  { text: string; type: 'primary' | 'success' | 'warning' | 'info' | 'danger' }
> = {
  pending: { text: '待审核', type: 'warning' },
  approved: { text: '已审核', type: 'success' },
  executing: { text: '执行中', type: 'primary' },
  completed: { text: '已完成', type: 'success' },
  terminated: { text: '已终止', type: 'info' },
}

const channelMap: Record<PushChannel, string> = {
  sms: '短信',
  wechat: '微信',
  both: '短信+微信',
}

const personStatusMap: Record<
  PersonPushStatus,
  { text: string; type: 'primary' | 'success' | 'warning' | 'info' | 'danger' }
> = {
  pending: { text: '待推送', type: 'warning' },
  sent: { text: '已发送', type: 'success' },
  cancelled: { text: '已取消', type: 'info' },
  failed: { text: '失败', type: 'danger' },
}

const riskLevelMap: Record<RiskLevel, '' | 'success' | 'warning' | 'danger'> = {
  高危: 'danger',
  中危: 'warning',
  低危: 'success',
}

const filteredTasks = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return tasks.value.filter((t) => {
    if (statusFilter.value && t.status !== statusFilter.value) return false
    if (!kw) return true
    return (
      t.followUpPlan.toLowerCase().includes(kw) ||
      t.content.toLowerCase().includes(kw) ||
      channelMap[t.channel].includes(kw)
    )
  })
})

function handleResetFilters() {
  keyword.value = ''
  statusFilter.value = null
}

function canAudit(task: PushTask) {
  return task.status === 'pending' || task.status === 'approved'
}

function openAudit(task: PushTask) {
  auditTask.value = task
  auditExecuteTime.value = task.executeTime
  auditVisible.value = true
}

async function handleApprove() {
  if (!auditTask.value) return
  const task = tasks.value.find((t) => t.id === auditTask.value!.id)
  if (!task) return
  task.executeTime = auditExecuteTime.value
  task.status = 'approved'
  ElMessage.success('审核通过，任务将按计划执行')
  auditVisible.value = false
}

async function handleTerminate() {
  if (!auditTask.value) return
  await ElMessageBox.confirm('确定终止该推送任务？终止后不可恢复。', '终止任务', {
    type: 'warning',
    confirmButtonText: '终止',
    cancelButtonText: '取消',
  })
  const task = tasks.value.find((t) => t.id === auditTask.value!.id)
  if (!task) return
  task.status = 'terminated'
  task.persons.forEach((p) => {
    if (p.pushStatus === 'pending') p.pushStatus = 'cancelled'
  })
  ElMessage.success('任务已终止')
  auditVisible.value = false
}

function openDetail(task: PushTask) {
  detailTask.value = task
  detailVisible.value = true
}

function findPerson(personId: string): PushPerson | undefined {
  return detailTask.value?.persons.find((p) => p.id === personId)
}

function syncPersonCount(task: PushTask) {
  task.personCount = task.persons.length
}

function isPersonInTask(person: { name: string; idCard?: string; phone?: string }) {
  if (!detailTask.value) return false
  return isSamePushPerson(detailTask.value.persons, person)
}

const archiveCandidates = computed(() => {
  const kw = archiveKeyword.value.trim().toLowerCase()
  const list = store.state.patients
  if (!kw) return list.slice(0, 50)
  return list.filter(
    (p) =>
      p.name.toLowerCase().includes(kw) ||
      p.idCard.includes(kw) ||
      p.phone.includes(kw),
  )
})

function openCreateTask() {
  createForm.value = {
    channels: ['sms'],
    smsTemplateId: '',
    wechatTemplateId: '',
    executeTime: '',
  }
  createPersons.value = []
  createVisible.value = true
  queueMicrotask(() => audienceEditorRef.value?.resetEditor())
}

function handleCreateChannelChange(channels: string | number | boolean | unknown[]) {
  const list = (Array.isArray(channels) ? channels : []) as CreatePushChannel[]
  if (!list.includes('sms')) createForm.value.smsTemplateId = ''
  if (!list.includes('wechat')) createForm.value.wechatTemplateId = ''
}

function resolveCreateChannel(): PushChannel | null {
  const { channels } = createForm.value
  if (!channels.length) return null
  if (channels.includes('sms') && channels.includes('wechat')) return 'both'
  if (channels.includes('sms')) return 'sms'
  if (channels.includes('wechat')) return 'wechat'
  return null
}

function confirmCreateTask() {
  const channel = resolveCreateChannel()
  if (!channel) {
    ElMessage.warning('请至少选择一种推送方式')
    return
  }

  const smsTpl = selectedSmsTemplate.value
  const wxTpl = selectedWechatTemplate.value

  if (createUsesSms.value && !smsTpl) {
    ElMessage.warning('请选择短信模板')
    return
  }
  if (createUsesWechat.value && !wxTpl) {
    ElMessage.warning('请选择微信模板')
    return
  }
  if (!createForm.value.executeTime) {
    ElMessage.warning('请选择推送时间')
    return
  }
  if (!createPersons.value.length) {
    ElMessage.warning('请添加推送人群')
    return
  }

  const contentParts: string[] = []
  const nameParts: string[] = []
  if (smsTpl) {
    contentParts.push(`【短信】${smsTpl.content}`)
    nameParts.push(smsTpl.name)
  }
  if (wxTpl) {
    contentParts.push(`【微信】${wxTpl.content}`)
    nameParts.push(wxTpl.name)
  }

  const followUpPlan = smsTpl?.planName || wxTpl?.planName || '自定义推送'

  const task: PushTask = {
    id: `push-${Date.now()}`,
    executeTime: createForm.value.executeTime,
    status: 'pending',
    personCount: createPersons.value.length,
    followUpPlan,
    channel,
    templateId: smsTpl?.id || wxTpl?.id,
    templateName: nameParts.join(' / '),
    smsTemplateId: smsTpl?.id,
    wechatTemplateId: wxTpl?.id,
    content: contentParts.join('\n'),
    createdAt: formatDateTimeNow(),
    persons: createPersons.value.map((p) => ({ ...p })),
  }
  tasks.value.unshift(task)
  ElMessage.success('推送任务已创建，待审核')
  createVisible.value = false
}

function openAddPerson() {
  if (!detailTask.value || detailTask.value.status === 'terminated') return
  addPersonTab.value = 'archive'
  archiveKeyword.value = ''
  selectedArchiveIds.value = []
  manualForm.value = { name: '', idCard: '', phone: '' }
  excelRows.value = []
  excelFileName.value = ''
  addPersonVisible.value = true
}

function handleArchiveSelectionChange(rows: Patient[]) {
  selectedArchiveIds.value = rows.map((r) => r.id)
}

function confirmAddFromArchive() {
  if (!detailTask.value) return
  if (!selectedArchiveIds.value.length) {
    ElMessage.warning('请先选择档案人员')
    return
  }

  let added = 0
  let skipped = 0
  for (const id of selectedArchiveIds.value) {
    const patient = store.state.patients.find((p) => p.id === id)
    if (!patient) continue
    if (isPersonInTask(patient)) {
      skipped += 1
      continue
    }
    detailTask.value.persons.push(patientToPushPerson(patient))
    added += 1
  }

  syncPersonCount(detailTask.value)

  if (added && skipped) {
    ElMessage.success(`已添加 ${added} 人，跳过 ${skipped} 人（已在列表中）`)
  } else if (added) {
    ElMessage.success(`已添加 ${added} 人`)
  } else {
    ElMessage.warning('所选人员均已在推送列表中')
    return
  }
  addPersonVisible.value = false
}

function confirmAddManual() {
  if (!detailTask.value) return
  const name = manualForm.value.name.trim()
  const idCard = manualForm.value.idCard.trim().toUpperCase()
  const phone = manualForm.value.phone.trim()

  if (!name) {
    ElMessage.warning('请输入姓名')
    return
  }
  if (!/^\d{17}[\dXx]$/.test(idCard)) {
    ElMessage.warning('请输入正确的18位身份证号')
    return
  }

  const gender = parseIdCardGenderValue(idCard)
  const age = parseIdCardAgeValue(idCard)
  if (!gender || age === undefined) {
    ElMessage.warning('身份证号无法解析，请检查后重试')
    return
  }

  if (isPersonInTask({ name, idCard, phone })) {
    ElMessage.warning('该人员已在推送列表中')
    return
  }

  detailTask.value.persons.push(createPushPerson({ name, idCard, phone }))
  syncPersonCount(detailTask.value)
  ElMessage.success('已新增推送人员')
  addPersonVisible.value = false
}

const excelValidRows = computed(() => excelRows.value.filter((r) => !r.error))
const excelInvalidRows = computed(() => excelRows.value.filter((r) => r.error))

async function handleExcelUpload(options: { file: UploadRawFile }) {
  excelParsing.value = true
  try {
    const rows = await parsePushImportFile(options.file)
    excelRows.value = rows.map((row) => {
      if (row.error) return row
      if (!parseIdCardGenderValue(row.idCard) || parseIdCardAgeValue(row.idCard) === undefined) {
        return { ...row, error: '身份证号无法解析' }
      }
      if (isPersonInTask(row)) {
        return { ...row, error: '已在推送列表中' }
      }
      return row
    })
    excelFileName.value = options.file.name
    if (!excelValidRows.value.length) {
      ElMessage.warning('文件已解析，但没有可导入的有效行')
    } else {
      ElMessage.success(`解析完成：可导入 ${excelValidRows.value.length} 人`)
    }
  } catch (err) {
    excelRows.value = []
    excelFileName.value = ''
    ElMessage.error(err instanceof Error ? err.message : 'Excel 解析失败')
  } finally {
    excelParsing.value = false
  }
}

function clearExcelImport() {
  excelRows.value = []
  excelFileName.value = ''
}

function confirmAddFromExcel() {
  if (!detailTask.value) return
  if (!excelValidRows.value.length) {
    ElMessage.warning('没有可导入的有效数据')
    return
  }

  const seen = new Set<string>()
  let added = 0
  let skipped = 0

  for (const row of excelValidRows.value) {
    const key = row.idCard.toUpperCase()
    if (seen.has(key) || isPersonInTask(row)) {
      skipped += 1
      continue
    }
    seen.add(key)
    detailTask.value.persons.push(
      createPushPerson({
        name: row.name,
        idCard: row.idCard,
        phone: row.phone,
        school: row.school,
        gradeClass: row.gradeClass,
        positiveIndicators: row.positiveIndicators,
        riskLevel: row.riskLevel || '低危',
      }),
    )
    added += 1
  }

  syncPersonCount(detailTask.value)

  if (!added) {
    ElMessage.warning('没有新增人员（均已存在或重复）')
    return
  }

  const tip =
    skipped > 0
      ? `成功导入 ${added} 人，跳过 ${skipped} 人`
      : `成功导入 ${added} 人`
  ElMessage.success(tip)
  addPersonVisible.value = false
}

async function handleSend(personId: string) {
  const person = findPerson(personId)
  if (!person || person.pushStatus !== 'pending') return
  await ElMessageBox.confirm(`确定向 ${person.name}（${person.phone}）发送推送？`, '发送确认', {
    type: 'info',
  })
  person.pushStatus = 'sent'
  person.pushTime = formatNow()
  ElMessage.success('已发送')
}

async function handleCancel(personId: string) {
  const person = findPerson(personId)
  if (!person || person.pushStatus !== 'pending') return
  await ElMessageBox.confirm(`确定取消对 ${person.name} 的推送？`, '取消确认', {
    type: 'warning',
  })
  person.pushStatus = 'cancelled'
  ElMessage.success('已取消推送')
}

function formatNow() {
  return formatDateTimeNow()
}

function truncate(text: string, len = 36) {
  if (text.length <= len) return text
  return `${text.slice(0, len)}…`
}

function splitIndicators(text: string): string[] {
  return text
    .split(/[/，,、|;；]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}
</script>

<template>
  <div class="push-records-page">
    <div class="page-header page-header-row">
      <div>
        <h2>推送记录</h2>
        <p>管理系统待执行的推送任务，支持审核与人员级发送控制</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openCreateTask">新建推送任务</el-button>
    </div>

    <div class="toolbar">
      <el-input
        v-model="keyword"
        placeholder="搜索随访方案、推送内容、推送方式"
        :prefix-icon="Search"
        clearable
        class="toolbar-item keyword-input"
      />
      <el-select
        v-model="statusFilter"
        placeholder="执行状态"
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

    <el-table :data="filteredTasks" stripe>
      <el-table-column type="index" label="#" width="50" />
      <el-table-column prop="executeTime" label="执行时间" width="170" />
      <el-table-column label="执行状态" width="100">
        <template #default="{ row }">
          <el-tag size="small" :type="statusMap[row.status as PushTaskStatus].type">
            {{ statusMap[row.status as PushTaskStatus].text }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="人员数量" width="100" align="center">
        <template #default="{ row }">{{ row.personCount }}</template>
      </el-table-column>
      <el-table-column prop="followUpPlan" label="随访方案" min-width="150" show-overflow-tooltip />
      <el-table-column label="推送方式" width="110">
        <template #default="{ row }">{{ channelMap[row.channel as PushChannel] }}</template>
      </el-table-column>
      <el-table-column label="推送内容" min-width="220">
        <template #default="{ row }">
          <span :title="row.content">{{ truncate(row.content) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button
            link
            type="primary"
            :icon="Checked"
            :disabled="!canAudit(row)"
            @click="openAudit(row)"
          >
            审核
          </el-button>
          <el-button link type="primary" :icon="View" @click="openDetail(row)">详情</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-empty v-if="!filteredTasks.length" description="暂无推送任务" />

    <!-- 新建推送任务 -->
    <el-dialog
      v-model="createVisible"
      title="新建推送任务"
      width="860px"
      destroy-on-close
      top="4vh"
      class="create-task-dialog"
    >
      <el-form label-width="100px" class="create-form">
        <el-form-item label="推送方式" required>
          <el-checkbox-group v-model="createForm.channels" @change="handleCreateChannelChange">
            <el-checkbox value="sms">短信</el-checkbox>
            <el-checkbox value="wechat">微信</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item v-if="createUsesSms" label="短信模板" required>
          <el-select
            v-model="createForm.smsTemplateId"
            placeholder="请选择短信模板"
            filterable
            style="width: 100%"
          >
            <el-option
              v-for="tpl in smsTemplates"
              :key="tpl.id"
              :label="tpl.name"
              :value="tpl.id"
            >
              <span>{{ tpl.name }}</span>
              <span class="tpl-plan">{{ tpl.planName }}</span>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item v-if="selectedSmsTemplate" label="短信内容">
          <el-input :model-value="selectedSmsTemplate.content" type="textarea" :rows="3" readonly />
        </el-form-item>
        <el-form-item v-if="createUsesWechat" label="微信模板" required>
          <el-select
            v-model="createForm.wechatTemplateId"
            placeholder="请选择微信模板"
            filterable
            style="width: 100%"
          >
            <el-option
              v-for="tpl in wechatTemplates"
              :key="tpl.id"
              :label="tpl.name"
              :value="tpl.id"
            >
              <span>{{ tpl.name }}</span>
              <span class="tpl-plan">{{ tpl.planName }}</span>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item v-if="selectedWechatTemplate" label="微信内容">
          <el-input
            :model-value="selectedWechatTemplate.content"
            type="textarea"
            :rows="3"
            readonly
          />
        </el-form-item>
        <el-form-item label="推送时间" required>
          <el-date-picker
            v-model="createForm.executeTime"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            placeholder="选择推送时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="推送人群" required class="audience-item">
          <PushAudienceEditor ref="audienceEditorRef" v-model="createPersons" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmCreateTask">创建任务</el-button>
      </template>
    </el-dialog>

    <!-- 审核弹窗 -->
    <el-dialog
      v-model="auditVisible"
      title="审核推送任务"
      width="560px"
      destroy-on-close
    >
      <template v-if="auditTask">
        <el-form label-width="100px">
          <el-form-item label="随访方案">
            <span>{{ auditTask.followUpPlan }}</span>
          </el-form-item>
          <el-form-item label="推送方式">
            <span>{{ channelMap[auditTask.channel] }}</span>
          </el-form-item>
          <el-form-item label="人员数量">
            <span>{{ auditTask.personCount }} 人</span>
          </el-form-item>
          <el-form-item label="推送时间">
            <el-date-picker
              v-model="auditExecuteTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="选择推送时间"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="推送内容">
            <el-input
              :model-value="auditTask.content"
              type="textarea"
              :rows="5"
              readonly
            />
          </el-form-item>
        </el-form>
      </template>
      <template #footer>
        <el-button type="danger" plain @click="handleTerminate">终止任务</el-button>
        <el-button type="primary" @click="handleApprove">审核通过</el-button>
      </template>
    </el-dialog>

    <!-- 详情侧拉：人员信息 -->
    <el-drawer
      v-model="detailVisible"
      :title="detailTask ? `人员信息 · ${detailTask.followUpPlan}` : '人员信息'"
      size="72%"
      destroy-on-close
    >
      <template v-if="detailTask">
        <div class="detail-meta">
          <el-descriptions :column="3" border size="small">
            <el-descriptions-item label="执行时间">{{ detailTask.executeTime }}</el-descriptions-item>
            <el-descriptions-item label="执行状态">
              <el-tag size="small" :type="statusMap[detailTask.status].type">
                {{ statusMap[detailTask.status].text }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="推送方式">
              {{ channelMap[detailTask.channel] }}
            </el-descriptions-item>
            <el-descriptions-item label="推送内容" :span="3">
              {{ detailTask.content }}
            </el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="person-toolbar">
          <span class="person-count">共 {{ detailTask.persons.length }} 人</span>
          <el-button
            type="primary"
            :icon="Plus"
            :disabled="detailTask.status === 'terminated'"
            @click="openAddPerson"
          >
            新增推送人员
          </el-button>
        </div>

        <el-table :data="detailTask.persons" stripe class="person-table">
          <el-table-column type="index" label="#" width="50" />
          <el-table-column prop="name" label="姓名" width="90" />
          <el-table-column prop="gender" label="性别" width="60" align="center" />
          <el-table-column prop="age" label="年龄" width="60" align="center" />
          <el-table-column prop="school" label="学校" min-width="110" show-overflow-tooltip />
          <el-table-column prop="gradeClass" label="班级/年级" width="110" />
          <el-table-column prop="phone" label="联系电话" width="120" />
          <el-table-column label="阳性指征" min-width="180">
            <template #default="{ row }">
              <div v-if="row.positiveIndicators && row.positiveIndicators !== '—'" class="indicator-tags">
                <el-tag
                  v-for="(item, idx) in splitIndicators(row.positiveIndicators)"
                  :key="`${row.id}-${idx}`"
                  size="small"
                  :type="riskLevelMap[row.riskLevel as RiskLevel]"
                >
                  {{ item }}
                </el-tag>
              </div>
              <span v-else>—</span>
            </template>
          </el-table-column>
          <el-table-column label="分级" width="80">
            <template #default="{ row }">
              <el-tag size="small" :type="riskLevelMap[row.riskLevel as RiskLevel]">
                {{ row.riskLevel }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="推送状态" width="90">
            <template #default="{ row }">
              <el-tag size="small" :type="personStatusMap[row.pushStatus as PersonPushStatus].type">
                {{ personStatusMap[row.pushStatus as PersonPushStatus].text }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="推送时间" width="170">
            <template #default="{ row }">{{ row.pushTime || '—' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <div class="op-actions">
                <el-button
                  link
                  type="primary"
                  :icon="Promotion"
                  :disabled="row.pushStatus !== 'pending' || detailTask.status === 'terminated'"
                  @click="handleSend(row.id)"
                >
                  发送
                </el-button>
                <el-button
                  link
                  type="danger"
                  :icon="Close"
                  :disabled="row.pushStatus !== 'pending' || detailTask.status === 'terminated'"
                  @click="handleCancel(row.id)"
                >
                  取消
                </el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </el-drawer>

    <!-- 新增推送人员 -->
    <el-dialog
      v-model="addPersonVisible"
      title="新增推送人员"
      width="720px"
      destroy-on-close
      append-to-body
    >
      <el-tabs v-model="addPersonTab">
        <el-tab-pane label="从档案搜索" name="archive">
          <el-input
            v-model="archiveKeyword"
            placeholder="搜索姓名、身份证号、电话"
            :prefix-icon="Search"
            clearable
            class="archive-search"
          />
          <el-table
            :data="archiveCandidates"
            stripe
            height="360"
            @selection-change="handleArchiveSelectionChange"
          >
            <el-table-column type="selection" width="45" />
            <el-table-column prop="name" label="姓名" width="100" />
            <el-table-column label="身份证号" min-width="180">
              <template #default="{ row }">{{ maskIdCard(row.idCard) }}</template>
            </el-table-column>
            <el-table-column label="性别" width="60" align="center">
              <template #default="{ row }">
                {{ displayGender({ idCard: row.idCard, gender: row.gender }) }}
              </template>
            </el-table-column>
            <el-table-column label="年龄" width="60" align="center">
              <template #default="{ row }">
                {{ displayAge({ idCard: row.idCard, age: row.age }) }}
              </template>
            </el-table-column>
            <el-table-column prop="phone" label="电话" width="130" />
          </el-table>
          <el-empty
            v-if="!archiveCandidates.length"
            description="未找到匹配档案"
            :image-size="64"
          />
        </el-tab-pane>

        <el-tab-pane label="手动录入" name="manual">
          <el-form label-width="100px" class="manual-form">
            <el-form-item label="姓名" required>
              <el-input v-model="manualForm.name" placeholder="请输入姓名" maxlength="20" />
            </el-form-item>
            <el-form-item label="身份证号" required>
              <el-input
                v-model="manualForm.idCard"
                placeholder="请输入18位身份证号"
                maxlength="18"
              />
            </el-form-item>
            <el-form-item label="联系电话">
              <el-input v-model="manualForm.phone" placeholder="选填" maxlength="11" />
            </el-form-item>
            <el-alert
              type="info"
              :closable="false"
              show-icon
              title="性别、年龄将根据身份证号自动解析"
            />
          </el-form>
        </el-tab-pane>

        <el-tab-pane label="Excel批量导入" name="excel">
          <div class="excel-actions">
            <el-button :icon="Download" @click="downloadPushImportTemplate">下载导入模板</el-button>
            <el-upload
              :show-file-list="false"
              accept=".xlsx,.xls"
              :http-request="handleExcelUpload"
            >
              <el-button type="primary" :loading="excelParsing">上传 Excel</el-button>
            </el-upload>
            <el-button v-if="excelRows.length" link type="danger" @click="clearExcelImport">
              清空
            </el-button>
          </div>
          <el-alert
            type="info"
            :closable="false"
            show-icon
            class="excel-tip"
            title="必填列：姓名、身份证号；可选列：联系电话、学校、班级/年级、阳性指征、分级（高危/中危/低危）"
          />
          <p v-if="excelFileName" class="excel-filename">已选择：{{ excelFileName }}</p>
          <div v-if="excelRows.length" class="excel-summary">
            <el-tag type="success" size="small">可导入 {{ excelValidRows.length }}</el-tag>
            <el-tag type="danger" size="small">异常 {{ excelInvalidRows.length }}</el-tag>
          </div>
          <el-table v-if="excelRows.length" :data="excelRows" stripe height="300" class="excel-table">
            <el-table-column prop="rowNo" label="行号" width="60" />
            <el-table-column prop="name" label="姓名" width="90" />
            <el-table-column label="身份证号" min-width="170">
              <template #default="{ row }">{{ maskIdCard(row.idCard) || '—' }}</template>
            </el-table-column>
            <el-table-column prop="phone" label="电话" width="120">
              <template #default="{ row }">{{ row.phone || '—' }}</template>
            </el-table-column>
            <el-table-column prop="school" label="学校" min-width="110" show-overflow-tooltip>
              <template #default="{ row }">{{ row.school || '—' }}</template>
            </el-table-column>
            <el-table-column label="状态" width="160">
              <template #default="{ row }">
                <el-tag v-if="row.error" type="danger" size="small">{{ row.error }}</el-tag>
                <el-tag v-else type="success" size="small">可导入</el-tag>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-else description="请先下载模板并上传 Excel 文件" :image-size="72" />
        </el-tab-pane>
      </el-tabs>

      <template #footer>
        <el-button @click="addPersonVisible = false">取消</el-button>
        <el-button
          v-if="addPersonTab === 'archive'"
          type="primary"
          @click="confirmAddFromArchive"
        >
          添加所选
        </el-button>
        <el-button
          v-else-if="addPersonTab === 'manual'"
          type="primary"
          @click="confirmAddManual"
        >
          确认新增
        </el-button>
        <el-button
          v-else
          type="primary"
          :disabled="!excelValidRows.length"
          @click="confirmAddFromExcel"
        >
          导入有效数据
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.push-records-page {
  padding: 20px;
  background: #fff;
  min-height: 100%;
}

.page-header {
  margin-bottom: 20px;
}

.page-header-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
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

.create-form :deep(.audience-item .el-form-item__content) {
  display: block;
  width: 100%;
}

.tpl-plan {
  float: right;
  color: #909399;
  font-size: 12px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.keyword-input {
  width: 300px;
}

.status-select {
  width: 140px;
}

.detail-meta {
  margin-bottom: 20px;
}

.person-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.person-count {
  font-size: 14px;
  color: #606266;
}

.person-table {
  width: 100%;
}

.indicator-tags {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.op-actions {
  display: inline-flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  white-space: nowrap;
}

.archive-search {
  margin-bottom: 12px;
}

.manual-form {
  padding-top: 8px;
  max-width: 480px;
}

.excel-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.excel-tip {
  margin-bottom: 12px;
}

.excel-filename {
  margin: 0 0 8px;
  font-size: 13px;
  color: #606266;
}

.excel-summary {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.excel-table {
  width: 100%;
}
</style>
