import { reactive, watch } from 'vue'
import {
  DEFAULT_SCREENING_TYPE,
  normalizeScreeningType,
  type ExamRecord,
  type Patient,
  type PatientSource,
  type ScreeningField,
  type ScreeningType,
  type WeChatSubmission,
} from '../types/exam'
import { migrateScreeningFields, getDefaultEnabledFieldKeys, mergeScreeningFieldsForDisplay } from '../utils/screening'
import { parseIdCardAgeValue, parseIdCardGenderValue } from '../utils/idCard'
import { mockWeChatSubmissions } from '../data/mockWeChat'
import { mockCampusPatients } from '../data/mockCampus'

const STORAGE_KEY = 'wujian-exam-data'

interface StoreState {
  patients: Patient[]
  examRecords: ExamRecord[]
  wechatSubmissions: WeChatSubmission[]
  screeningFieldConfig: string[]
  userScreeningFieldPrefs: Record<string, string[]>
}

function ensureCampusPatients(patients: Patient[]): Patient[] {
  const campusIds = new Set(mockCampusPatients.map((p) => p.id))
  const hasAllCampus = mockCampusPatients.every((p) => patients.some((x) => x.id === p.id))
  if (hasAllCampus) return patients
  const filtered = patients.filter((p) => !campusIds.has(p.id))
  return [...mockCampusPatients, ...filtered]
}

function ensureWeChatSubmissions(submissions: WeChatSubmission[]): WeChatSubmission[] {
  const mockIds = new Set(mockWeChatSubmissions.map((s) => s.id))
  const hasAllMock = mockWeChatSubmissions.every((s) => submissions.some((x) => x.id === s.id))
  if (hasAllMock) return submissions
  const extra = submissions.filter((s) => !mockIds.has(s.id))
  return [...mockWeChatSubmissions, ...extra]
}

function ensureScreeningFieldConfig(config: string[] | undefined): string[] {
  const allKeys = getDefaultEnabledFieldKeys()
  if (!config?.length) return allKeys
  const valid = config.filter((k) => allKeys.includes(k))
  const added = allKeys.filter((k) => !config.includes(k))
  return [...valid, ...added]
}

function ensureUserScreeningFieldPrefs(
  prefs: Record<string, string[]> | undefined,
): Record<string, string[]> {
  if (!prefs) return {}
  const allKeys = new Set(getDefaultEnabledFieldKeys())
  const result: Record<string, string[]> = {}
  for (const [userId, keys] of Object.entries(prefs)) {
    result[userId] = keys.filter((k) => allKeys.has(k))
  }
  return result
}

function ensureExamRecords(records: ExamRecord[]): ExamRecord[] {
  return records.map((record) => ({
    ...record,
    screeningType: normalizeScreeningType(record.screeningType),
  }))
}

function loadState(): StoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const data = JSON.parse(raw)
      return {
        patients: ensureCampusPatients(data.patients ?? []),
        examRecords: ensureExamRecords(data.examRecords ?? []),
        wechatSubmissions: ensureWeChatSubmissions(data.wechatSubmissions ?? []),
        screeningFieldConfig: ensureScreeningFieldConfig(data.screeningFieldConfig),
        userScreeningFieldPrefs: ensureUserScreeningFieldPrefs(data.userScreeningFieldPrefs),
      }
    }
  } catch {
    // ignore
  }
  return {
    patients: [...mockCampusPatients],
    examRecords: [],
    wechatSubmissions: [...mockWeChatSubmissions],
    screeningFieldConfig: getDefaultEnabledFieldKeys(),
    userScreeningFieldPrefs: {},
  }
}

function saveState(state: StoreState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

const state = reactive<StoreState>(loadState())

watch(state, () => saveState(state), { deep: true })

function genId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
}

function getTodayDateString() {
  return new Date().toLocaleDateString('zh-CN')
}

export function useExamStore() {
  function findPatientByIdCard(idCard: string) {
    return state.patients.find((p) => p.idCard === idCard)
  }

  function addPatient(data: {
    name: string
    idCard: string
    phone: string
    source: PatientSource
    gender?: string
    age?: number
  }) {
    const existing = findPatientByIdCard(data.idCard)
    if (existing) return { success: false as const, message: '该身份证号已建档', patient: existing }

    const patient: Patient = {
      id: genId('P'),
      name: data.name,
      idCard: data.idCard,
      phone: data.phone,
      gender: data.gender,
      age: data.age,
      source: data.source,
      createdAt: new Date().toISOString(),
    }
    state.patients.unshift(patient)
    return { success: true as const, patient }
  }

  function deletePatient(id: string) {
    const hasRecords = state.examRecords.some((r) => r.patientId === id)
    if (hasRecords) return { success: false, message: '该患者存在体检记录，无法删除' }
    const idx = state.patients.findIndex((p) => p.id === id)
    if (idx >= 0) state.patients.splice(idx, 1)
    return { success: true }
  }

  function findTodayExamRecord(patientId: string, screeningType?: ScreeningType) {
    const today = getTodayDateString()
    return state.examRecords
      .filter((r) => {
        if (r.patientId !== patientId || r.visitDate !== today) return false
        if (screeningType) return normalizeScreeningType(r.screeningType) === screeningType
        return true
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]
  }

  function createExamRecord(patientId: string, screeningType: ScreeningType = DEFAULT_SCREENING_TYPE) {
    const patient = state.patients.find((p) => p.id === patientId)
    if (!patient) return null

    const normalizedType = normalizeScreeningType(screeningType)
    const now = new Date().toISOString()
    const record: ExamRecord = {
      id: genId('E'),
      patientId: patient.id,
      patientName: patient.name,
      patientIdCard: patient.idCard,
      patientGender: patient.gender || parseIdCardGenderValue(patient.idCard) || undefined,
      patientAge: patient.age ?? parseIdCardAgeValue(patient.idCard),
      patientPhone: patient.phone,
      visitDate: getTodayDateString(),
      screeningType: normalizedType,
      department: '儿科门诊',
      status: 'draft',
      screeningFields: mergeScreeningFieldsForDisplay([], state.screeningFieldConfig),
      conclusions: [],
      reportGenerated: false,
      createdAt: now,
      updatedAt: now,
    }
    state.examRecords.unshift(record)
    return record
  }

  function getExamRecord(id: string) {
    const record = state.examRecords.find((r) => r.id === id)
    if (record) {
      if (!record.screeningType) {
        record.screeningType = DEFAULT_SCREENING_TYPE
      } else {
        record.screeningType = normalizeScreeningType(record.screeningType)
      }
      record.screeningFields = migrateScreeningFields(record.screeningFields)
      if (record.reportGenerated && !record.generatedReports?.comprehensive?.generatedAt) {
        record.generatedReports = {
          ...record.generatedReports,
          comprehensive: { generatedAt: record.reportGeneratedAt || new Date().toLocaleString('zh-CN') },
        }
      }
    }
    return record
  }

  function updateExamRecord(id: string, patch: Partial<ExamRecord>) {
    const record = state.examRecords.find((r) => r.id === id)
    if (!record) return
    Object.assign(record, patch, { updatedAt: new Date().toISOString() })
  }

  function deleteExamRecord(id: string) {
    const idx = state.examRecords.findIndex((r) => r.id === id)
    if (idx >= 0) state.examRecords.splice(idx, 1)
  }

  function confirmWeChatSubmission(submissionId: string) {
    const submission = state.wechatSubmissions.find((s) => s.id === submissionId)
    if (!submission) return { success: false, message: '申请不存在' }
    if (submission.status !== 'pending') return { success: false, message: '该申请已处理' }

    const result = addPatient({
      name: submission.name,
      idCard: submission.idCard,
      phone: submission.phone,
      source: 'wechat',
    })
    if (result.success) {
      submission.status = 'confirmed'
    }
    return result
  }

  function rejectWeChatSubmission(submissionId: string) {
    const submission = state.wechatSubmissions.find((s) => s.id === submissionId)
    if (submission) submission.status = 'rejected'
  }

  function getEnabledFieldKeys() {
    return [...state.screeningFieldConfig]
  }

  function setEnabledFieldKeys(keys: string[]) {
    const allKeys = getDefaultEnabledFieldKeys()
    state.screeningFieldConfig = allKeys.filter((k) => keys.includes(k))
  }

  function getDisplayScreeningFields(stored: ScreeningField[]) {
    return mergeScreeningFieldsForDisplay(stored, state.screeningFieldConfig)
  }

  function getUserScreeningFieldKeys(userId: string) {
    const global = state.screeningFieldConfig
    const userPrefs = state.userScreeningFieldPrefs[userId]
    if (!userPrefs?.length) return [...global]
    return global.filter((k) => userPrefs.includes(k))
  }

  function setUserScreeningFieldKeys(userId: string, keys: string[]) {
    const global = new Set(state.screeningFieldConfig)
    state.userScreeningFieldPrefs[userId] = keys.filter((k) => global.has(k))
  }

  function getUserDisplayScreeningFields(stored: ScreeningField[], userId: string) {
    return mergeScreeningFieldsForDisplay(stored, getUserScreeningFieldKeys(userId))
  }

  return {
    state,
    findPatientByIdCard,
    addPatient,
    deletePatient,
    findTodayExamRecord,
    createExamRecord,
    getExamRecord,
    updateExamRecord,
    deleteExamRecord,
    confirmWeChatSubmission,
    rejectWeChatSubmission,
    getEnabledFieldKeys,
    setEnabledFieldKeys,
    getDisplayScreeningFields,
    getUserScreeningFieldKeys,
    setUserScreeningFieldKeys,
    getUserDisplayScreeningFields,
  }
}
