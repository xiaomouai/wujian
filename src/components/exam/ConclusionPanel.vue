<script setup lang="ts">
import { ref, computed } from 'vue'
import type { ConclusionItem, ExamRecord, ReportType } from '../../types/exam'
import { REPORT_TYPE_OPTIONS } from '../../types/exam'
import { getReportGeneratedAt, getReportTypeLabel, isReportGenerated } from '../../utils/report'
import ScreeningReportView from './ScreeningReportView.vue'

const props = defineProps<{
  record: ExamRecord
  conclusions: ConclusionItem[]
}>()

const emit = defineEmits<{
  analyze: []
  generateReport: [ReportType]
  regenerateReport: [ReportType]
  exportReport: [ReportType]
  printReport: [ReportType]
}>()

const selectedReportType = ref<ReportType>('comprehensive')
const showRegenerateDialog = ref(false)
const regenerateInput = ref('')

const reportTypeOptions = REPORT_TYPE_OPTIONS

const currentReportGenerated = computed(() => isReportGenerated(props.record, selectedReportType.value))

const currentReportGeneratedAt = computed(() =>
  getReportGeneratedAt(props.record, selectedReportType.value),
)

const canRegenerate = computed(() => regenerateInput.value === '重新生成')

function handleGenerateClick() {
  if (currentReportGenerated.value) {
    regenerateInput.value = ''
    showRegenerateDialog.value = true
  } else {
    emit('generateReport', selectedReportType.value)
  }
}

function handleRegenerateConfirm() {
  if (!canRegenerate.value) return
  showRegenerateDialog.value = false
  regenerateInput.value = ''
  emit('regenerateReport', selectedReportType.value)
}

function handleRegenerateCancel() {
  showRegenerateDialog.value = false
  regenerateInput.value = ''
}

const positiveTags = computed(() => {
  const tagMap = new Map<string, ConclusionItem>()
  for (const item of props.conclusions) {
    if (item.level === 'normal' || !item.tag) continue
    const existing = tagMap.get(item.tag)
    if (!existing || (item.level === 'critical' && existing.level !== 'critical')) {
      tagMap.set(item.tag, item)
    }
  }
  return [...tagMap.values()]
})

const hasAnalyzed = computed(() => props.conclusions.length > 0)

function tagType(level: ConclusionItem['level']) {
  if (level === 'critical') return 'danger' as const
  return 'warning' as const
}
</script>

<template>
  <div class="conclusion-panel">
    <div class="positive-row">
      <el-button type="primary" @click="emit('analyze')">
        识别阳性指征
      </el-button>
      <div v-if="hasAnalyzed" class="positive-tags-inline">
        <span class="positive-tags-label">已识别阳性指征：</span>
        <div v-if="positiveTags.length" class="positive-tags">
          <el-tag
            v-for="item in positiveTags"
            :key="item.tag"
            :type="tagType(item.level)"
            size="default"
            effect="light"
          >
            {{ item.tag }}
          </el-tag>
        </div>
        <el-tag v-else type="success" effect="light">未见阳性指征</el-tag>
      </div>
      <span v-else class="positive-hint">请先完成筛查信息登记</span>
    </div>

    <div class="report-section">
      <div class="report-type-bar">
        <span class="report-type-label">报告类型</span>
        <el-radio-group v-model="selectedReportType" size="default">
          <el-radio-button
            v-for="item in reportTypeOptions"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </el-radio-button>
        </el-radio-group>
      </div>

      <div class="report-toolbar">
        <el-button
          :type="currentReportGenerated ? 'info' : 'success'"
          :disabled="!conclusions.length"
          @click="handleGenerateClick"
        >
          {{ currentReportGenerated ? `已生成${getReportTypeLabel(selectedReportType)}` : `生成${getReportTypeLabel(selectedReportType)}` }}
        </el-button>
        <div class="report-toolbar-right">
          <el-button :disabled="!currentReportGenerated" @click="emit('exportReport', selectedReportType)">
            导出报告
          </el-button>
          <el-button :disabled="!currentReportGenerated" @click="emit('printReport', selectedReportType)">
            打印报告
          </el-button>
        </div>
      </div>

      <div v-if="currentReportGenerated" class="report-preview">
        <div class="report-preview-header">
          <span class="report-preview-title">{{ getReportTypeLabel(selectedReportType) }}预览</span>
          <span class="report-preview-time">生成时间：{{ currentReportGeneratedAt }}</span>
        </div>
        <ScreeningReportView :record="record" :report-type="selectedReportType" />
      </div>
    </div>

    <el-dialog
      v-model="showRegenerateDialog"
      :title="`重新生成${getReportTypeLabel(selectedReportType)}`"
      width="440px"
      destroy-on-close
      @close="handleRegenerateCancel"
    >
      <p class="regenerate-tip">
        {{ getReportTypeLabel(selectedReportType) }}已生成，是否作废原报告并重新生成？
      </p>
      <el-input
        v-model="regenerateInput"
        placeholder="输入'重新生成'"
        clearable
      />
      <template #footer>
        <el-button @click="handleRegenerateCancel">取消</el-button>
        <el-button type="primary" :disabled="!canRegenerate" @click="handleRegenerateConfirm">
          重新生成
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.positive-row {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  padding: 16px;
  background: #fafafa;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  margin-bottom: 16px;
}

.positive-tags-inline {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
  flex-wrap: wrap;
}

.positive-tags-label {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
  flex-shrink: 0;
}

.positive-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.positive-hint {
  font-size: 13px;
  color: #909399;
}

.report-section {
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 16px;
  background: #fff;
}

.report-type-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.report-type-label {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
  flex-shrink: 0;
}

.report-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.report-toolbar-right {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.report-preview {
  padding-top: 16px;
  border-top: 1px solid #ebeef5;
}

.report-preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.report-preview-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  padding-left: 10px;
  border-left: 4px solid #57b9b9;
}

.report-preview-time {
  font-size: 13px;
  color: #909399;
}

.regenerate-tip {
  margin-bottom: 16px;
  font-size: 14px;
  color: #606266;
  line-height: 1.6;
}
</style>
