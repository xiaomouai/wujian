export type PatientSource = 'manual' | 'his' | 'qrcode' | 'wechat' | 'campus'

export interface Patient {
  id: string
  name: string
  idCard: string
  phone: string
  gender?: string
  age?: number
  source: PatientSource
  createdAt: string
}

export interface HisPatient {
  hisId: string
  name: string
  idCard: string
  phone: string
  department: string
  visitNo: string
  visitDate: string
}

export type ExamStatus = 'draft' | 'screening' | 'concluded'

export type ScreeningType = '院内初筛' | '院内复筛'

export const DEFAULT_SCREENING_TYPE: ScreeningType = '院内初筛'

export const SCREENING_TYPE_OPTIONS: { label: ScreeningType; value: ScreeningType }[] = [
  { label: '院内初筛', value: '院内初筛' },
  { label: '院内复筛', value: '院内复筛' },
]

export function normalizeScreeningType(type?: string): ScreeningType {
  if (type === '院内复筛' || type === '五健复筛') return '院内复筛'
  if (type === '院内初筛' || type === '院内体检' || type === '校内初筛') return '院内初筛'
  return DEFAULT_SCREENING_TYPE
}

export type ScreeningCategory = 'weight' | 'vision' | 'oral' | 'bone' | 'mental'

export interface ScreeningField {
  key: string
  label: string
  value: string | number
  category: ScreeningCategory
  unit?: string
  normalRange?: string
  type: 'number' | 'select' | 'text'
  options?: { label: string; value: string }[]
  readonly?: boolean
  precision?: number
  step?: number
  span?: number
}

export const SCREENING_CATEGORY_LABELS: Record<ScreeningCategory, string> = {
  weight: '体重健康',
  vision: '视力健康',
  oral: '口腔健康',
  bone: '骨骼健康',
  mental: '心理健康',
}

export interface ConclusionItem {
  indicator: string
  tag?: string
  result: string
  suggestion: string
  level: 'normal' | 'positive' | 'critical'
}

export type ReportType = 'comprehensive' | 'vision' | 'oral' | 'nutrition' | 'bone' | 'mental'

export interface GeneratedReportMeta {
  generatedAt: string
}

export const REPORT_TYPE_OPTIONS: { value: ReportType; label: string; department: string }[] = [
  { value: 'comprehensive', label: '综合报告', department: '全科' },
  { value: 'vision', label: '眼科报告', department: '眼科' },
  { value: 'oral', label: '口腔科报告', department: '口腔科' },
  { value: 'nutrition', label: '营养科报告', department: '营养科' },
  { value: 'bone', label: '骨科报告', department: '骨科' },
  { value: 'mental', label: '心理科报告', department: '心理科' },
]

export interface ExamRecord {
  id: string
  patientId: string
  patientName: string
  patientIdCard: string
  patientGender?: string
  patientAge?: number
  patientPhone: string
  visitDate: string
  screeningType: ScreeningType
  department: string
  status: ExamStatus
  screeningFields: ScreeningField[]
  conclusions: ConclusionItem[]
  reportGenerated: boolean
  reportGeneratedAt?: string
  generatedReports?: Partial<Record<ReportType, GeneratedReportMeta>>
  createdAt: string
  updatedAt: string
}

export interface QrPatientPayload {
  name: string
  idCard: string
  phone: string
  visitNo?: string
}

export type WeChatSubmissionStatus = 'pending' | 'confirmed' | 'rejected'

export interface WeChatSubmission {
  id: string
  name: string
  idCard: string
  phone: string
  guardianName?: string
  address?: string
  submittedAt: string
  status: WeChatSubmissionStatus
}
