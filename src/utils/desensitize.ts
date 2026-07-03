/** 身份证号脱敏：保留前6位和后4位 */
export function maskIdCard(idCard: string): string {
  if (!idCard) return ''
  const trimmed = idCard.trim()
  if (trimmed.length < 10) return trimmed
  if (trimmed.length === 18) {
    return `${trimmed.slice(0, 6)}${'*'.repeat(8)}${trimmed.slice(-4)}`
  }
  const head = trimmed.slice(0, 3)
  const tail = trimmed.slice(-4)
  return `${head}${'*'.repeat(Math.max(trimmed.length - 7, 4))}${tail}`
}

/** 手机号脱敏：保留前3位和后4位 */
export function maskPhone(phone: string): string {
  if (!phone || phone.length < 7) return phone
  return `${phone.slice(0, 3)}${'*'.repeat(phone.length - 7)}${phone.slice(-4)}`
}
