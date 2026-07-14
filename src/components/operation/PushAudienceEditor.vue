<script setup lang="ts">
import { ref, computed } from 'vue'
import { Search, Download, Delete } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import type { UploadRawFile } from 'element-plus'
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
  isSamePushPerson,
  patientToPushPerson,
} from '../../utils/pushPerson'
import type { Patient } from '../../types/exam'
import type { PushPerson } from '../../types/push'

const persons = defineModel<PushPerson[]>({ required: true })

const store = useExamStore()
const activeTab = ref<'archive' | 'manual' | 'excel'>('archive')
const archiveKeyword = ref('')
const selectedArchiveIds = ref<string[]>([])
const manualForm = ref({ name: '', idCard: '', phone: '' })
const excelRows = ref<PushImportRow[]>([])
const excelFileName = ref('')
const excelParsing = ref(false)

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

const excelValidRows = computed(() => excelRows.value.filter((r) => !r.error))
const excelInvalidRows = computed(() => excelRows.value.filter((r) => r.error))

function handleArchiveSelectionChange(rows: Patient[]) {
  selectedArchiveIds.value = rows.map((r) => r.id)
}

function addFromArchive() {
  if (!selectedArchiveIds.value.length) {
    ElMessage.warning('请先选择建档人群')
    return
  }
  let added = 0
  let skipped = 0
  for (const id of selectedArchiveIds.value) {
    const patient = store.state.patients.find((p) => p.id === id)
    if (!patient) continue
    if (isSamePushPerson(persons.value, patient)) {
      skipped += 1
      continue
    }
    persons.value.push(patientToPushPerson(patient))
    added += 1
  }
  if (added && skipped) ElMessage.success(`已添加 ${added} 人，跳过 ${skipped} 人`)
  else if (added) ElMessage.success(`已添加 ${added} 人`)
  else ElMessage.warning('所选人员均已在推送人群中')
}

function addManual() {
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
  if (!parseIdCardGenderValue(idCard) || parseIdCardAgeValue(idCard) === undefined) {
    ElMessage.warning('身份证号无法解析，请检查后重试')
    return
  }
  if (isSamePushPerson(persons.value, { name, idCard, phone })) {
    ElMessage.warning('该人员已在推送人群中')
    return
  }
  persons.value.push(createPushPerson({ name, idCard, phone }))
  manualForm.value = { name: '', idCard: '', phone: '' }
  ElMessage.success('已手动添加')
}

async function handleExcelUpload(options: { file: UploadRawFile }) {
  excelParsing.value = true
  try {
    const rows = await parsePushImportFile(options.file)
    excelRows.value = rows.map((row) => {
      if (row.error) return row
      if (!parseIdCardGenderValue(row.idCard) || parseIdCardAgeValue(row.idCard) === undefined) {
        return { ...row, error: '身份证号无法解析' }
      }
      if (isSamePushPerson(persons.value, row)) {
        return { ...row, error: '已在推送人群中' }
      }
      return row
    })
    excelFileName.value = options.file.name
    if (!excelValidRows.value.length) ElMessage.warning('没有可导入的有效行')
    else ElMessage.success(`解析完成：可导入 ${excelValidRows.value.length} 人`)
  } catch (err) {
    excelRows.value = []
    excelFileName.value = ''
    ElMessage.error(err instanceof Error ? err.message : 'Excel 解析失败')
  } finally {
    excelParsing.value = false
  }
}

function importExcelRows() {
  if (!excelValidRows.value.length) {
    ElMessage.warning('没有可导入的有效数据')
    return
  }
  const seen = new Set<string>()
  let added = 0
  let skipped = 0
  for (const row of excelValidRows.value) {
    const key = row.idCard.toUpperCase()
    if (seen.has(key) || isSamePushPerson(persons.value, row)) {
      skipped += 1
      continue
    }
    seen.add(key)
    persons.value.push(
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
  if (!added) {
    ElMessage.warning('没有新增人员')
    return
  }
  ElMessage.success(skipped ? `成功导入 ${added} 人，跳过 ${skipped} 人` : `成功导入 ${added} 人`)
  excelRows.value = []
  excelFileName.value = ''
}

function removePerson(id: string) {
  persons.value = persons.value.filter((p) => p.id !== id)
}

function resetEditor() {
  activeTab.value = 'archive'
  archiveKeyword.value = ''
  selectedArchiveIds.value = []
  manualForm.value = { name: '', idCard: '', phone: '' }
  excelRows.value = []
  excelFileName.value = ''
}

defineExpose({ resetEditor })
</script>

<template>
  <div class="audience-editor">
    <div class="audience-header">
      <span>推送人群（已选 {{ persons.length }} 人）</span>
    </div>

    <el-table v-if="persons.length" :data="persons" stripe size="small" max-height="180" class="selected-table">
      <el-table-column type="index" label="#" width="45" />
      <el-table-column prop="name" label="姓名" width="90" />
      <el-table-column label="身份证号" min-width="150">
        <template #default="{ row }">{{ row.idCard ? maskIdCard(row.idCard) : '—' }}</template>
      </el-table-column>
      <el-table-column prop="phone" label="电话" width="120" />
      <el-table-column label="操作" width="70" fixed="right">
        <template #default="{ row }">
          <el-button link type="danger" :icon="Delete" @click="removePerson(row.id)">移除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-empty v-else description="请通过下方方式添加推送人群" :image-size="56" />

    <el-tabs v-model="activeTab" class="add-tabs">
      <el-tab-pane label="建档人群" name="archive">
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
          size="small"
          height="240"
          @selection-change="handleArchiveSelectionChange"
        >
          <el-table-column type="selection" width="45" />
          <el-table-column prop="name" label="姓名" width="90" />
          <el-table-column label="身份证号" min-width="160">
            <template #default="{ row }">{{ maskIdCard(row.idCard) }}</template>
          </el-table-column>
          <el-table-column label="性别" width="55" align="center">
            <template #default="{ row }">
              {{ displayGender({ idCard: row.idCard, gender: row.gender }) }}
            </template>
          </el-table-column>
          <el-table-column label="年龄" width="55" align="center">
            <template #default="{ row }">
              {{ displayAge({ idCard: row.idCard, age: row.age }) }}
            </template>
          </el-table-column>
          <el-table-column prop="phone" label="电话" width="120" />
        </el-table>
        <div class="tab-actions">
          <el-button type="primary" @click="addFromArchive">添加所选</el-button>
        </div>
      </el-tab-pane>

      <el-tab-pane label="手动添加" name="manual">
        <el-form label-width="90px" class="manual-form">
          <el-form-item label="姓名" required>
            <el-input v-model="manualForm.name" placeholder="请输入姓名" maxlength="20" />
          </el-form-item>
          <el-form-item label="身份证号" required>
            <el-input v-model="manualForm.idCard" placeholder="18位身份证号" maxlength="18" />
          </el-form-item>
          <el-form-item label="联系电话">
            <el-input v-model="manualForm.phone" placeholder="选填" maxlength="11" />
          </el-form-item>
        </el-form>
        <div class="tab-actions">
          <el-button type="primary" @click="addManual">确认添加</el-button>
        </div>
      </el-tab-pane>

      <el-tab-pane label="批量导入" name="excel">
        <div class="excel-actions">
          <el-button :icon="Download" @click="downloadPushImportTemplate">下载模板</el-button>
          <el-upload :show-file-list="false" accept=".xlsx,.xls" :http-request="handleExcelUpload">
            <el-button type="primary" :loading="excelParsing">上传 Excel</el-button>
          </el-upload>
        </div>
        <el-alert
          type="info"
          :closable="false"
          show-icon
          class="excel-tip"
          title="必填：姓名、身份证号；可选：联系电话、学校、班级/年级、阳性指征、分级"
        />
        <p v-if="excelFileName" class="excel-filename">已选择：{{ excelFileName }}</p>
        <div v-if="excelRows.length" class="excel-summary">
          <el-tag type="success" size="small">可导入 {{ excelValidRows.length }}</el-tag>
          <el-tag type="danger" size="small">异常 {{ excelInvalidRows.length }}</el-tag>
        </div>
        <el-table v-if="excelRows.length" :data="excelRows" stripe size="small" height="200">
          <el-table-column prop="rowNo" label="行号" width="55" />
          <el-table-column prop="name" label="姓名" width="90" />
          <el-table-column label="身份证号" min-width="150">
            <template #default="{ row }">{{ maskIdCard(row.idCard) || '—' }}</template>
          </el-table-column>
          <el-table-column label="状态" width="140">
            <template #default="{ row }">
              <el-tag v-if="row.error" type="danger" size="small">{{ row.error }}</el-tag>
              <el-tag v-else type="success" size="small">可导入</el-tag>
            </template>
          </el-table-column>
        </el-table>
        <div class="tab-actions">
          <el-button type="primary" :disabled="!excelValidRows.length" @click="importExcelRows">
            导入有效数据
          </el-button>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style scoped>
.audience-header {
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.selected-table {
  margin-bottom: 12px;
}

.add-tabs {
  margin-top: 4px;
}

.archive-search {
  margin-bottom: 8px;
}

.manual-form {
  max-width: 420px;
}

.excel-actions {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
}

.excel-tip {
  margin-bottom: 8px;
}

.excel-filename {
  margin: 0 0 6px;
  font-size: 13px;
  color: #606266;
}

.excel-summary {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.tab-actions {
  margin-top: 12px;
  text-align: right;
}
</style>
