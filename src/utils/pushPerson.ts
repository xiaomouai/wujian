import { parseIdCardAgeValue, parseIdCardGenderValue } from './idCard'
import type { Patient } from '../types/exam'
import type { PushPerson, RiskLevel } from '../types/push'

export function createPushPerson(input: {
  name: string
  idCard: string
  phone?: string
  school?: string
  gradeClass?: string
  positiveIndicators?: string
  riskLevel?: RiskLevel
}): PushPerson {
  const idCard = input.idCard.trim().toUpperCase()
  const gender = parseIdCardGenderValue(idCard) || '男'
  const age = parseIdCardAgeValue(idCard) ?? 0
  return {
    id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: input.name.trim(),
    idCard,
    gender,
    age,
    school: input.school?.trim() || '—',
    gradeClass: input.gradeClass?.trim() || '—',
    phone: input.phone?.trim() || '—',
    positiveIndicators: input.positiveIndicators?.trim() || '—',
    riskLevel: input.riskLevel || '低危',
    pushStatus: 'pending',
    pushTime: null,
  }
}

export function patientToPushPerson(patient: Patient): PushPerson {
  return createPushPerson({
    name: patient.name,
    idCard: patient.idCard,
    phone: patient.phone,
  })
}

export function isSamePushPerson(
  list: PushPerson[],
  person: { name: string; idCard?: string; phone?: string },
): boolean {
  const idCard = person.idCard?.trim().toUpperCase()
  return list.some((p) => {
    if (idCard && p.idCard?.toUpperCase() === idCard) return true
    if (person.phone && p.phone && p.phone === person.phone && p.name === person.name) return true
    return false
  })
}

export function formatDateTimeNow(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
