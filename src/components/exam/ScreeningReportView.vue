<script setup lang="ts">
import { computed } from 'vue'
import type { ExamRecord, ReportType } from '../../types/exam'
import { buildScreeningReportData } from '../../utils/report'

const props = defineProps<{
  record: ExamRecord
  reportType?: ReportType
}>()

const report = computed(() => buildScreeningReportData(props.record, props.reportType ?? 'comprehensive'))
</script>

<template>
  <div class="screening-report">
    <h1 class="report-title">{{ report.hospitalName }}{{ report.reportTitle }}</h1>

    <div class="meta-row">
      <span>就诊卡号：{{ report.cardNo }}</span>
      <span>体检日期：{{ report.examDate }}</span>
      <span>报告日期：{{ report.reportDate }}</span>
    </div>

    <div class="patient-box">
      <div class="patient-info">
        <div class="patient-row">
          <div class="patient-cell">姓名：{{ report.patientName }}</div>
          <div class="patient-cell">性别：{{ report.gender }}</div>
        </div>
        <div class="patient-row">
          <div class="patient-cell">年龄：{{ report.age }}</div>
          <div class="patient-cell">出生日期：{{ report.birthDate }}</div>
        </div>
      </div>
      <div class="qr-box">二维码</div>
    </div>

    <table v-for="section in report.sections" :key="section.title" class="section-table">
      <tr>
        <td colspan="4" class="section-title">{{ section.title }}</td>
      </tr>
      <tr v-for="(row, idx) in section.rows" :key="idx">
        <td class="field-label">{{ row.cells[0]?.label }}</td>
        <td class="field-value">{{ row.cells[0]?.value }}</td>
        <td class="field-label">{{ row.cells[1]?.label }}</td>
        <td class="field-value">{{ row.cells[1]?.value }}</td>
      </tr>
      <tr class="eval-row">
        <td class="eval-label">评价</td>
        <td colspan="3">{{ section.evaluation }}</td>
      </tr>
    </table>

    <div class="summary-box">
      <span class="summary-label">检查结果：</span>{{ report.summary }}
    </div>

    <div class="footer">{{ report.hospitalName }}</div>
  </div>
</template>

<style scoped>
.screening-report {
  max-width: 794px;
  margin: 0 auto;
  padding: 24px 32px 32px;
  background: #fff;
  color: #000;
  font-family: 'SimSun', 'PingFang SC', 'Microsoft YaHei', serif;
  border: 1px solid #dcdfe6;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.report-title {
  text-align: center;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 1px;
  margin-bottom: 16px;
  line-height: 1.4;
}

.meta-row {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  margin-bottom: 12px;
  padding: 0 4px;
}

.patient-box {
  display: flex;
  border: 1px solid #000;
  margin-bottom: 0;
}

.patient-info {
  flex: 1;
  font-size: 13px;
}

.patient-row {
  display: flex;
  border-bottom: 1px solid #000;
}

.patient-row:last-child {
  border-bottom: none;
}

.patient-cell {
  flex: 1;
  padding: 8px 12px;
  border-right: 1px solid #000;
}

.patient-cell:last-child {
  border-right: none;
}

.qr-box {
  width: 88px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-left: 1px solid #000;
  font-size: 12px;
  color: #666;
}

.section-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.section-table + .section-table {
  margin-top: -1px;
}

.section-table td {
  border: 1px solid #000;
  padding: 6px 10px;
  vertical-align: middle;
}

.section-title {
  text-align: center;
  font-weight: 700;
  background: #fff;
}

.field-label {
  width: 22%;
  white-space: nowrap;
}

.field-value {
  width: 28%;
}

.eval-row td {
  padding: 8px 10px;
  line-height: 1.6;
}

.eval-label {
  font-weight: 700;
  width: 48px;
  white-space: nowrap;
}

.summary-box {
  border: 1px solid #000;
  border-top: none;
  margin-top: -1px;
  padding: 10px 12px;
  font-size: 13px;
  line-height: 1.8;
  min-height: 56px;
}

.summary-label {
  font-weight: 700;
}

.footer {
  text-align: right;
  margin-top: 20px;
  font-size: 14px;
  font-weight: 600;
}
</style>
