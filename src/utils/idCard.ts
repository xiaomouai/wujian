const ID_CARD_RE = /^\d{17}[\dXx]$/

/** 从身份证号解析性别：第17位奇数为男，偶数为女 */
export function parseIdCardGender(idCard: string): string {
  if (!ID_CARD_RE.test(idCard)) return '-'
  const code = parseInt(idCard.charAt(16), 10)
  return code % 2 === 1 ? '男' : '女'
}

export function parseIdCardGenderValue(idCard: string): '男' | '女' | '' {
  const gender = parseIdCardGender(idCard)
  return gender === '男' || gender === '女' ? gender : ''
}

/** 从身份证号解析年龄（周岁） */
export function parseIdCardAge(idCard: string): string {
  if (!ID_CARD_RE.test(idCard)) return '-'
  const birthStr = idCard.slice(6, 14)
  const year = parseInt(birthStr.slice(0, 4), 10)
  const month = parseInt(birthStr.slice(4, 6), 10)
  const day = parseInt(birthStr.slice(6, 8), 10)
  const birth = new Date(year, month - 1, day)
  if (isNaN(birth.getTime())) return '-'

  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const notYetBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())
  if (notYetBirthday) age--

  return age >= 0 ? String(age) : '-'
}

export function parseIdCardAgeValue(idCard: string): number | undefined {
  const ageStr = parseIdCardAge(idCard)
  if (ageStr === '-') return undefined
  const age = parseInt(ageStr, 10)
  return isNaN(age) ? undefined : age
}

export function parseIdCardBirthDate(idCard: string): string {
  if (!ID_CARD_RE.test(idCard)) return '-'
  const s = idCard.slice(6, 14)
  return `${s.slice(0, 4)}.${s.slice(4, 6)}.${s.slice(6, 8)}`
}

export function displayGender(patient: { idCard: string; gender?: string }): string {
  return patient.gender || parseIdCardGender(patient.idCard)
}

export function displayAge(patient: { idCard: string; age?: number }): string {
  if (patient.age !== undefined && patient.age >= 0) return String(patient.age)
  return parseIdCardAge(patient.idCard)
}
