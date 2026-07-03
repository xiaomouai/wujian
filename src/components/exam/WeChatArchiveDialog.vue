<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import type { WeChatSubmission } from '../../types/exam'
import { useExamStore } from '../../stores/exam'
import { maskIdCard } from '../../utils/desensitize'

const visible = defineModel<boolean>('visible', { default: false })
const emit = defineEmits<{ created: [] }>()

const store = useExamStore()
const keyword = ref('')
const selected = ref<WeChatSubmission | null>(null)

const pendingList = computed(() =>
  store.state.wechatSubmissions.filter((s) => s.status === 'pending'),
)

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return pendingList.value
  return pendingList.value.filter(
    (s) =>
      s.name.includes(kw) ||
      s.idCard.includes(kw) ||
      s.phone.includes(kw) ||
      s.guardianName?.includes(kw),
  )
})

function handleSelect(row: WeChatSubmission | undefined) {
  selected.value = row ?? null
}

function handleConfirm() {
  if (!selected.value) return
  const result = store.confirmWeChatSubmission(selected.value.id)
  if (result.success) {
    ElMessage.success('微信建档信息已确认，档案创建成功')
    emit('created')
    visible.value = false
    reset()
  } else {
    ElMessage.warning(result.message!)
  }
}

function handleReject() {
  if (!selected.value) return
  store.rejectWeChatSubmission(selected.value.id)
  ElMessage.info('已驳回该建档申请')
  selected.value = null
}

function reset() {
  selected.value = null
  keyword.value = ''
}

function handleClose() {
  reset()
}
</script>

<template>
  <el-dialog
    v-model="visible"
    title="微信建档确认"
    width="760px"
    destroy-on-close
    @close="handleClose"
  >
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="以下为患者通过微信提交的建档信息，请核对后确认建档"
      style="margin-bottom: 16px"
    />

    <el-input
      v-model="keyword"
      placeholder="搜索姓名、身份证号、电话、监护人"
      :prefix-icon="Search"
      clearable
      style="margin-bottom: 16px"
    />

    <el-table
      :data="filtered"
      highlight-current-row
      max-height="240"
      @current-change="handleSelect"
    >
      <el-table-column type="index" width="50" />
      <el-table-column prop="name" label="姓名" width="90" />
      <el-table-column label="身份证号" min-width="170">
        <template #default="{ row }">{{ maskIdCard(row.idCard) }}</template>
      </el-table-column>
      <el-table-column prop="phone" label="电话" width="120" />
      <el-table-column prop="guardianName" label="监护人" width="90" />
      <el-table-column prop="submittedAt" label="提交时间" width="160" />
    </el-table>

    <el-empty v-if="!filtered.length" description="暂无待确认的微信建档申请" />

    <el-card v-if="selected" shadow="never" class="detail-card">
      <template #header>
        <span>建档信息详情</span>
        <el-tag type="warning" size="small" style="margin-left: 8px">待确认</el-tag>
      </template>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="姓名">{{ selected.name }}</el-descriptions-item>
        <el-descriptions-item label="身份证号">{{ selected.idCard }}</el-descriptions-item>
        <el-descriptions-item label="联系电话">{{ selected.phone }}</el-descriptions-item>
        <el-descriptions-item label="监护人">{{ selected.guardianName || '-' }}</el-descriptions-item>
        <el-descriptions-item label="联系地址" :span="2">{{ selected.address || '-' }}</el-descriptions-item>
        <el-descriptions-item label="提交时间" :span="2">{{ selected.submittedAt }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button :disabled="!selected" @click="handleReject">驳回</el-button>
      <el-button type="primary" :disabled="!selected" @click="handleConfirm">
        确认建档
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.detail-card {
  margin-top: 16px;
}
</style>
