import * as XLSX from 'xlsx'
import type { RiskLevel } from '../types/push'

export interface PushImportRow {
  rowNo: number
  name: string
  idCard: string
  phone: string
  school: string
  gradeClass: string
  positiveIndicators: string
  riskLevel: RiskLevel | ''
  error?: string
}

const HEADER_ALIASES: Record<keyof Omit<PushImportRow, 'rowNo' | 'error'>, string[]> = {
  name: ['姓名', '名字', 'name'],
  idCard: ['身份证号', '身份证', '证件号', 'idcard', 'id'],
  phone: ['联系电话', '电话', '手机号', '手机', 'phone'],
  school: ['学校', 'school'],
  gradeClass: ['班级/年级', '班级', '年级', '班级年级'],
  positiveIndicators: ['阳性指征', '阳性指标', '指征'],
  riskLevel: ['分级', '风险分级', '风险等级'],
}

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
}

function resolveColumnMap(headers: unknown[]): Partial<Record<keyof typeof HEADER_ALIASES, number>> {
  const map: Partial<Record<keyof typeof HEADER_ALIASES, number>> = {}
  headers.forEach((header, index) => {
    const normalized = normalizeHeader(header)
    for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [
      keyof typeof HEADER_ALIASES,
      string[],
    ][]) {
      if (map[field] !== undefined) continue
      if (aliases.some((alias) => normalizeHeader(alias) === normalized)) {
        map[field] = index
      }
    }
  })
  return map
}

function cellText(row: unknown[], index: number | undefined): string {
  if (index === undefined) return ''
  const value = row[index]
  if (value == null) return ''
  return String(value).trim()
}

function normalizeIdCard(raw: string): string {
  return raw.replace(/\s+/g, '').toUpperCase()
}

function normalizeRiskLevel(raw: string): RiskLevel | '' {
  const text = raw.trim()
  if (text === '高危' || text === '中危' || text === '低危') return text
  return ''
}

export function createPushImportTemplate(): Blob {
  const sheet = XLSX.utils.aoa_to_sheet([
    ['姓名', '身份证号', '联系电话', '学校', '班级/年级', '阳性指征', '分级'],
    ['张三', '110101201603120011', '13800000001', '实验小学', '三年级1班', '右眼裸眼视力 4.6', '中危'],
    ['李四', '110101201701080022', '13800000002', '实验小学', '三年级2班', '左眼裸眼视力 4.7', '低危'],
  ])
  sheet['!cols'] = [
    { wch: 10 },
    { wch: 20 },
    { wch: 14 },
    { wch: 14 },
    { wch: 12 },
    { wch: 24 },
    { wch: 8 },
  ]
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, '推送人员')
  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

export function downloadPushImportTemplate() {
  const blob = createPushImportTemplate()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = '推送人员导入模板.xlsx'
  link.click()
  URL.revokeObjectURL(url)
}

export async function parsePushImportFile(file: File): Promise<PushImportRow[]> {
  const data = await file.arrayBuffer()
  const workbook = XLSX.read(data, { type: 'array' })
  const firstSheetName = workbook.SheetNames[0]
  if (!firstSheetName) throw new Error('Excel 文件中没有可用工作表')

  const sheet = workbook.Sheets[firstSheetName]
  const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, {
    header: 1,
    defval: '',
    raw: false,
  })

  if (!rows.length) throw new Error('Excel 内容为空')

  const headerRow = rows[0] ?? []
  const columnMap = resolveColumnMap(headerRow)
  if (columnMap.name === undefined || columnMap.idCard === undefined) {
    throw new Error('缺少必填列：姓名、身份证号')
  }

  const result: PushImportRow[] = []
  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i] ?? []
    const name = cellText(row, columnMap.name)
    const idCard = normalizeIdCard(cellText(row, columnMap.idCard))
    const phone = cellText(row, columnMap.phone)
    const school = cellText(row, columnMap.school)
    const gradeClass = cellText(row, columnMap.gradeClass)
    const positiveIndicators = cellText(row, columnMap.positiveIndicators)
    const riskLevelRaw = cellText(row, columnMap.riskLevel)
    const riskLevel = normalizeRiskLevel(riskLevelRaw)

    if (!name && !idCard && !phone && !school && !gradeClass && !positiveIndicators && !riskLevelRaw) {
      continue
    }

    const item: PushImportRow = {
      rowNo: i + 1,
      name,
      idCard,
      phone,
      school,
      gradeClass,
      positiveIndicators,
      riskLevel,
    }

    if (!name) item.error = '姓名不能为空'
    else if (!/^\d{17}[\dXx]$/.test(idCard)) item.error = '身份证号格式不正确'
    else if (riskLevelRaw && !riskLevel) item.error = '分级仅支持：高危/中危/低危'

    result.push(item)
  }

  if (!result.length) throw new Error('未解析到有效数据行')
  return result
}
