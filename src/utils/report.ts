import type { ConclusionItem, ReportType, ScreeningField } from '../types/exam'
import { REPORT_TYPE_OPTIONS } from '../types/exam'
import { displayAge, displayGender, parseIdCardBirthDate } from './idCard'

export interface ReportTableRow {
  cells: { label: string; value: string }[]
}

export interface ReportSection {
  title: string
  rows: ReportTableRow[]
  evaluation: string
}

export interface ScreeningReportData {
  reportType: ReportType
  reportTitle: string
  hospitalName: string
  cardNo: string
  examDate: string
  reportDate: string
  patientName: string
  gender: string
  age: string
  birthDate: string
  sections: ReportSection[]
  summary: string
}

type ReportRecord = {
  id: string
  patientName: string
  patientIdCard: string
  visitDate: string
  screeningFields: ScreeningField[]
  conclusions: ConclusionItem[]
  reportGenerated?: boolean
  reportGeneratedAt?: string
  generatedReports?: Partial<Record<ReportType, { generatedAt: string }>>
}

const REPORT_TITLE_MAP: Record<ReportType, string> = {
  comprehensive: '儿童青少年"五健筛查"体检报告单',
  vision: '眼科筛查报告单',
  oral: '口腔科筛查报告单',
  nutrition: '营养科筛查报告单',
  bone: '骨科筛查报告单',
  mental: '心理科筛查报告单',
}

const REPORT_INDICATOR_MAP: Record<Exclude<ReportType, 'comprehensive'>, string> = {
  vision: '视力健康',
  oral: '口腔健康',
  nutrition: '体重健康',
  bone: '骨骼健康',
  mental: '心理健康',
}

function fieldVal(fields: ScreeningField[], key: string): string {
  const f = fields.find((x) => x.key === key)
  if (!f || f.value === '' || f.value === 0 || f.value === undefined) return ''
  return `${f.value}${f.unit || ''}`
}

function fieldNum(fields: ScreeningField[], key: string): number {
  const f = fields.find((x) => x.key === key)
  return f ? Number(f.value) : 0
}

function formatReportDate(input: string): string {
  if (!input) return formatReportDateFromDate(new Date())
  const normalized = input.replace(/\./g, '/').replace(/-/g, '/')
  const d = new Date(normalized)
  if (!isNaN(d.getTime())) return formatReportDateFromDate(d)
  return input
}

function formatReportDateFromDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}.${m}.${day}`
}

function equivSphere(sphere: number, cylinder: number): string {
  if (!sphere && !cylinder) return ''
  const val = sphere + cylinder / 2
  return `${val > 0 ? '+' : ''}${val.toFixed(2)}D`
}

function evalText(conclusions: ConclusionItem[], indicator: string, fallback = '未见明显异常'): string {
  const items = conclusions.filter((c) => c.indicator === indicator)
  const abnormal = items.filter((c) => c.level !== 'normal')
  if (abnormal.length) {
    return abnormal.map((c) => `${c.result}，${c.suggestion}`).join('；')
  }
  const normal = items.find((c) => c.level === 'normal')
  if (normal) return `${normal.result}。${normal.suggestion}`
  return fallback
}

function buildSummary(conclusions: ConclusionItem[]): string {
  const abnormal = conclusions.filter((c) => c.level !== 'normal')
  if (!abnormal.length) return '本次五健筛查各项指标均在正常范围内，请继续保持良好的生活习惯。'
  return abnormal.map((c) => c.result).join('；') + '。建议根据上述评价到相应专科门诊进一步就诊。'
}

function buildDepartmentSummary(conclusions: ConclusionItem[], indicator: string): string {
  const items = conclusions.filter((c) => c.indicator === indicator)
  const abnormal = items.filter((c) => c.level !== 'normal')
  if (abnormal.length) {
    return abnormal.map((c) => `${c.result}，${c.suggestion}`).join('；')
  }
  const normal = items.find((c) => c.level === 'normal')
  if (normal) return `${normal.result}。${normal.suggestion}`
  return '本次该维度筛查数据不足，请结合临床进一步评估。'
}

function buildAllSections(fields: ScreeningField[], conclusions: ConclusionItem[]): ReportSection[] {
  const leftSphere = fieldNum(fields, 'leftSphere')
  const rightSphere = fieldNum(fields, 'rightSphere')
  const leftCylinder = fieldNum(fields, 'leftCylinder')
  const rightCylinder = fieldNum(fields, 'rightCylinder')
  const atr = fieldVal(fields, 'atrAngle')
  const cobb = fieldVal(fields, 'cobbAngle')

  return [
    {
      title: '营养评估',
      rows: [
        {
          cells: [
            { label: '身高', value: fieldVal(fields, 'height') || '—' },
            { label: '体重', value: fieldVal(fields, 'weight') || '—' },
          ],
        },
        {
          cells: [
            { label: '身高/年龄', value: '—' },
            { label: 'BMI', value: fieldVal(fields, 'bmi') || '—' },
          ],
        },
        {
          cells: [
            { label: '体重/身高', value: '—' },
            { label: '血压', value: fieldVal(fields, 'bloodPressure') || '—' },
          ],
        },
        {
          cells: [
            { label: '胸围', value: fieldVal(fields, 'chest') || '—' },
            { label: '腰围', value: fieldVal(fields, 'waist') || '—' },
          ],
        },
        {
          cells: [
            { label: '臀围', value: fieldVal(fields, 'hip') || '—' },
            { label: '', value: '' },
          ],
        },
      ],
      evaluation: evalText(conclusions, '体重健康'),
    },
    {
      title: '心理检查',
      rows: [
        {
          cells: [
            { label: '心理健康筛查（0-6岁）', value: fieldVal(fields, 'warningSigns') || '—' },
            { label: 'PHQ-9（7-17岁）', value: fieldVal(fields, 'phq9') || '—' },
          ],
        },
        {
          cells: [
            { label: 'GAD-7', value: fieldVal(fields, 'gad7') || '—' },
            { label: '预警征象', value: fieldVal(fields, 'warningSigns') || '—' },
          ],
        },
      ],
      evaluation: evalText(conclusions, '心理健康'),
    },
    {
      title: '视力检查',
      rows: [
        {
          cells: [
            {
              label: '球镜',
              value: `左：${fieldVal(fields, 'leftSphere') || '—'}  右：${fieldVal(fields, 'rightSphere') || '—'}`,
            },
            {
              label: '柱镜',
              value: `左：${fieldVal(fields, 'leftCylinder') || '—'}  右：${fieldVal(fields, 'rightCylinder') || '—'}`,
            },
          ],
        },
        {
          cells: [
            {
              label: '轴位',
              value: `左：${fieldVal(fields, 'leftAxis') || '—'}  右：${fieldVal(fields, 'rightAxis') || '—'}`,
            },
            {
              label: '等效球镜',
              value: `左：${equivSphere(leftSphere, leftCylinder) || '—'}  右：${equivSphere(rightSphere, rightCylinder) || '—'}`,
            },
          ],
        },
        {
          cells: [
            {
              label: '裸眼视力',
              value: `左：${fieldVal(fields, 'leftNakedVision') || '—'}  右：${fieldVal(fields, 'rightNakedVision') || '—'}`,
            },
            {
              label: '戴镜视力',
              value: `左：${fieldVal(fields, 'leftCorrectedVision') || '—'}  右：${fieldVal(fields, 'rightCorrectedVision') || '—'}`,
            },
          ],
        },
      ],
      evaluation: evalText(conclusions, '视力健康'),
    },
    {
      title: '口腔检查',
      rows: [
        {
          cells: [
            { label: '龋齿数', value: fieldVal(fields, 'cariesCount') || '—' },
            { label: '口腔卫生', value: fieldVal(fields, 'oralHygiene') || '—' },
          ],
        },
        {
          cells: [
            { label: '牙齿数', value: fieldVal(fields, 'toothCount') || '—' },
            { label: '牙周情况', value: fieldVal(fields, 'periodontal') || '—' },
          ],
        },
      ],
      evaluation: evalText(conclusions, '口腔健康'),
    },
    {
      title: '脊柱筛查',
      rows: [
        {
          cells: [
            { label: '脊柱侧弯', value: cobb ? `Cobb角 ${cobb}` : '—' },
            { label: '前屈试验', value: atr ? '已完成' : '—' },
          ],
        },
        {
          cells: [
            { label: 'ATR', value: atr || '—' },
            { label: '脊柱前后弯曲', value: '—' },
          ],
        },
      ],
      evaluation: evalText(conclusions, '骨骼健康'),
    },
  ]
}

const SECTION_INDEX_BY_TYPE: Record<Exclude<ReportType, 'comprehensive'>, number> = {
  nutrition: 0,
  mental: 1,
  vision: 2,
  oral: 3,
  bone: 4,
}

export function getReportTypeLabel(type: ReportType): string {
  return REPORT_TYPE_OPTIONS.find((item) => item.value === type)?.label ?? type
}

export function isReportGenerated(record: ReportRecord, type: ReportType): boolean {
  if (record.generatedReports?.[type]?.generatedAt) return true
  if (type === 'comprehensive') return Boolean(record.reportGenerated)
  return false
}

export function getReportGeneratedAt(record: ReportRecord, type: ReportType): string | undefined {
  return record.generatedReports?.[type]?.generatedAt ?? (type === 'comprehensive' ? record.reportGeneratedAt : undefined)
}

export function buildScreeningReportData(
  record: ReportRecord,
  reportType: ReportType = 'comprehensive',
): ScreeningReportData {
  const fields = record.screeningFields
  const conclusions = record.conclusions
  const allSections = buildAllSections(fields, conclusions)

  let sections: ReportSection[]
  let summary: string

  if (reportType === 'comprehensive') {
    sections = allSections
    summary = buildSummary(conclusions)
  } else {
    const section = allSections[SECTION_INDEX_BY_TYPE[reportType]]
    sections = [section]
    summary = buildDepartmentSummary(conclusions, REPORT_INDICATOR_MAP[reportType])
  }

  const generatedAt = getReportGeneratedAt(record, reportType)

  return {
    reportType,
    reportTitle: REPORT_TITLE_MAP[reportType],
    hospitalName: '五健筛查管理平台',
    cardNo: record.id.slice(-8).toUpperCase(),
    examDate: formatReportDate(record.visitDate),
    reportDate: formatReportDate(generatedAt || new Date().toLocaleString('zh-CN')),
    patientName: record.patientName,
    gender: displayGender({ idCard: record.patientIdCard }),
    age: displayAge({ idCard: record.patientIdCard }),
    birthDate: parseIdCardBirthDate(record.patientIdCard),
    sections,
    summary,
  }
}

const REPORT_STYLES = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: "SimSun", "PingFang SC", "Microsoft YaHei", serif; color: #000; background: #fff; }
  .report { width: 794px; margin: 0 auto; padding: 24px 32px 40px; }
  .report-title { text-align: center; font-size: 22px; font-weight: 700; letter-spacing: 1px; margin-bottom: 16px; }
  .meta-row { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 12px; padding: 0 4px; }
  .patient-box { display: flex; border: 1px solid #000; margin-bottom: 0; }
  .patient-info { flex: 1; font-size: 14px; }
  .patient-row { display: flex; border-bottom: 1px solid #000; }
  .patient-row:last-child { border-bottom: none; }
  .patient-cell { flex: 1; padding: 8px 12px; border-right: 1px solid #000; }
  .patient-cell:last-child { border-right: none; }
  .qr-box { width: 90px; display: flex; align-items: center; justify-content: center; border-left: 1px solid #000; font-size: 12px; color: #666; }
  .section-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .section-table td { border: 1px solid #000; padding: 6px 10px; vertical-align: middle; }
  .section-title { text-align: center; font-weight: 700; background: #fff; }
  .field-label { color: #000; white-space: nowrap; }
  .field-value { color: #000; }
  .eval-row td { padding: 8px 10px; line-height: 1.6; }
  .eval-label { font-weight: 700; white-space: nowrap; width: 48px; }
  .summary-box { border: 1px solid #000; border-top: none; padding: 10px 12px; font-size: 13px; line-height: 1.8; min-height: 60px; }
  .summary-label { font-weight: 700; }
  .footer { text-align: right; margin-top: 24px; font-size: 14px; font-weight: 600; }
  @media print { .report { width: 100%; padding: 0; } }
`

function renderSectionHtml(section: ReportSection): string {
  const dataRows = section.rows
    .map(
      (row) => `<tr>
        <td class="field-label">${row.cells[0]?.label || ''}</td>
        <td class="field-value">${row.cells[0]?.value || ''}</td>
        <td class="field-label">${row.cells[1]?.label || ''}</td>
        <td class="field-value">${row.cells[1]?.value || ''}</td>
      </tr>`,
    )
    .join('')

  return `<table class="section-table">
    <tr><td colspan="4" class="section-title">${section.title}</td></tr>
    ${dataRows}
    <tr class="eval-row"><td class="eval-label">评价</td><td colspan="3">${section.evaluation}</td></tr>
  </table>`
}

export function generateReportHtml(
  record: ReportRecord,
  reportType: ReportType = 'comprehensive',
): string {
  const data = buildScreeningReportData(record, reportType)
  const sectionsHtml = data.sections.map(renderSectionHtml).join('')
  const typeLabel = getReportTypeLabel(reportType)

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>${typeLabel} - ${data.patientName}</title>
  <style>${REPORT_STYLES}</style>
</head>
<body>
  <div class="report">
    <h1 class="report-title">${data.hospitalName}${data.reportTitle}</h1>
    <div class="meta-row">
      <span>就诊卡号：${data.cardNo}</span>
      <span>体检日期：${data.examDate}</span>
      <span>报告日期：${data.reportDate}</span>
    </div>
    <div class="patient-box">
      <div class="patient-info">
        <div class="patient-row">
          <div class="patient-cell">姓名：${data.patientName}</div>
          <div class="patient-cell">性别：${data.gender}</div>
        </div>
        <div class="patient-row">
          <div class="patient-cell">年龄：${data.age}</div>
          <div class="patient-cell">出生日期：${data.birthDate}</div>
        </div>
      </div>
      <div class="qr-box">二维码</div>
    </div>
    ${sectionsHtml}
    <div class="summary-box"><span class="summary-label">检查结果：</span>${data.summary}</div>
    <div class="footer">${data.hospitalName}</div>
  </div>
</body>
</html>`
}

export function getReportDownloadName(
  record: { patientName: string; visitDate: string },
  reportType: ReportType,
): string {
  const label = getReportTypeLabel(reportType)
  return `${label}_${record.patientName}_${record.visitDate}.html`
}
