import type { ConclusionItem, ScreeningCategory, ScreeningField } from '../types/exam'
import { SCREENING_CATEGORY_LABELS } from '../types/exam'

const hygieneOptions = [
  { label: '良好', value: '良好' },
  { label: '一般', value: '一般' },
  { label: '较差', value: '较差' },
]

const periodontalOptions = [
  { label: '正常', value: '正常' },
  { label: '轻度炎症', value: '轻度炎症' },
  { label: '明显炎症', value: '明显炎症' },
]

const warningOptions = [
  { label: '无', value: '无' },
  { label: '有', value: '有' },
]

function num(
  key: string,
  label: string,
  category: ScreeningCategory,
  opts: Partial<ScreeningField> = {},
): ScreeningField {
  return {
    key,
    label,
    category,
    value: opts.value ?? 0,
    type: 'number',
    unit: opts.unit,
    normalRange: opts.normalRange,
    readonly: opts.readonly,
    precision: opts.precision ?? 0,
    step: opts.step ?? 1,
    span: opts.span,
  }
}

function sel(
  key: string,
  label: string,
  category: ScreeningCategory,
  options: { label: string; value: string }[],
  value = options[0].value,
  normalRange?: string,
): ScreeningField {
  return { key, label, category, value, type: 'select', options, normalRange }
}

export function createDefaultScreeningFields(): ScreeningField[] {
  return [
    // 体重健康
    num('height', '身高', 'weight', { unit: 'cm', normalRange: '按年龄标准' }),
    num('weight', '体重', 'weight', { unit: 'kg', normalRange: '按年龄标准' }),
    num('bmi', 'BMI', 'weight', { normalRange: '18.5-24.0', readonly: true, precision: 1 }),
    num('chest', '胸围', 'weight', { unit: 'cm', normalRange: '按年龄标准' }),
    num('waist', '腰围', 'weight', { unit: 'cm', normalRange: '按年龄标准' }),
    num('hip', '臀围', 'weight', { unit: 'cm', normalRange: '按年龄标准' }),
    {
      key: 'bloodPressure',
      label: '血压',
      category: 'weight',
      value: '',
      type: 'text',
      unit: 'mmHg',
      normalRange: '90-140/60-90',
    },

    // 视力健康
    num('leftSphere', '左眼球镜', 'vision', { unit: 'D', normalRange: '-3.0~+3.0', precision: 2, step: 0.25 }),
    num('rightSphere', '右眼球镜', 'vision', { unit: 'D', normalRange: '-3.0~+3.0', precision: 2, step: 0.25 }),
    num('leftCylinder', '左眼柱镜', 'vision', { unit: 'D', normalRange: '-2.0~0', precision: 2, step: 0.25 }),
    num('rightCylinder', '右眼柱镜', 'vision', { unit: 'D', normalRange: '-2.0~0', precision: 2, step: 0.25 }),
    num('leftAxis', '左眼轴位', 'vision', { unit: '°', normalRange: '0-180', precision: 0, step: 1 }),
    num('rightAxis', '右眼轴位', 'vision', { unit: '°', normalRange: '0-180', precision: 0, step: 1 }),
    num('leftNakedVision', '左眼裸眼视力', 'vision', { normalRange: '≥5.0', precision: 1, step: 0.1 }),
    num('rightNakedVision', '右眼裸眼视力', 'vision', { normalRange: '≥5.0', precision: 1, step: 0.1 }),
    num('leftCorrectedVision', '左眼戴镜视力', 'vision', { normalRange: '≥5.0', precision: 1, step: 0.1 }),
    num('rightCorrectedVision', '右眼戴镜视力', 'vision', { normalRange: '≥5.0', precision: 1, step: 0.1 }),

    // 口腔健康
    num('toothCount', '牙齿数', 'oral', { unit: '颗', normalRange: '按年龄标准' }),
    num('cariesCount', '龋齿数', 'oral', { unit: '颗', normalRange: '0' }),
    sel('oralHygiene', '口腔卫生', 'oral', hygieneOptions, '良好', '良好'),
    sel('periodontal', '牙周情况', 'oral', periodontalOptions, '正常', '正常'),

    // 骨骼健康
    num('atrAngle', 'ATR角', 'bone', { unit: '°', normalRange: '≤7', precision: 1, step: 0.5 }),
    num('cobbAngle', 'Cobb角', 'bone', { unit: '°', normalRange: '≤10', precision: 1, step: 0.5 }),

    // 心理健康
    sel('warningSigns', '预警征象', 'mental', warningOptions, '无', '无'),
    num('gad7', 'GAD-7', 'mental', { unit: '分', normalRange: '0-4正常', precision: 0, step: 1 }),
    num('phq9', 'PHQ-9', 'mental', { unit: '分', normalRange: '0-4正常', precision: 0, step: 1 }),
  ]
}

export function getDefaultEnabledFieldKeys(): string[] {
  return createDefaultScreeningFields().map((f) => f.key)
}

export function getScreeningFieldCatalog() {
  return createDefaultScreeningFields().map((f) => ({
    key: f.key,
    label: f.label,
    category: f.category,
    readonly: f.readonly,
    unit: f.unit,
    normalRange: f.normalRange,
  }))
}

export function mergeScreeningFieldsForDisplay(
  stored: ScreeningField[],
  enabledKeys: string[],
): ScreeningField[] {
  const enabled = new Set(enabledKeys)
  return createDefaultScreeningFields()
    .filter((f) => enabled.has(f.key))
    .map((template) => {
      const existing = stored.find((s) => s.key === template.key)
      return existing ? { ...template, value: existing.value } : { ...template }
    })
}

export function syncStoredScreeningFields(
  stored: ScreeningField[],
  displayed: ScreeningField[],
): ScreeningField[] {
  const allTemplates = createDefaultScreeningFields()
  const result = [...stored]
  for (const field of displayed) {
    const idx = result.findIndex((f) => f.key === field.key)
    if (idx >= 0) {
      result[idx] = { ...result[idx], value: field.value }
    } else {
      result.push({ ...field })
    }
  }
  for (const template of allTemplates) {
    if (!result.some((f) => f.key === template.key)) {
      result.push({ ...template })
    }
  }
  return result
}

export function migrateScreeningFields(fields: ScreeningField[]): ScreeningField[] {
  if (fields.length && fields.every((f) => f.category)) return fields
  return createDefaultScreeningFields()
}

export function groupScreeningFields(fields: ScreeningField[]) {
  const categories: ScreeningCategory[] = ['weight', 'vision', 'oral', 'bone', 'mental']
  return categories.map((category) => ({
    category,
    title: SCREENING_CATEGORY_LABELS[category],
    fields: fields.filter((f) => f.category === category),
  })).filter((g) => g.fields.length > 0)
}

export function calcBmi(height: number, weight: number): number {
  if (!height || !weight) return 0
  const h = height / 100
  return Math.round((weight / (h * h)) * 10) / 10
}

export function analyzeScreening(fields: ScreeningField[]): ConclusionItem[] {
  const conclusions: ConclusionItem[] = []
  const get = (key: string) => fields.find((f) => f.key === key)
  const numVal = (key: string) => Number(get(key)?.value)

  const leftNaked = numVal('leftNakedVision')
  const rightNaked = numVal('rightNakedVision')
  const leftCyl = Math.abs(numVal('leftCylinder'))
  const rightCyl = Math.abs(numVal('rightCylinder'))
  let visionAbnormal = false

  if ((leftNaked && leftNaked < 5.0) || (rightNaked && rightNaked < 5.0)) {
    visionAbnormal = true
    conclusions.push({
      indicator: '视力健康',
      tag: '近视',
      result: `裸眼视力 左 ${leftNaked || '-'} / 右 ${rightNaked || '-'}，存在视力不良`,
      suggestion: '建议到眼科进一步检查，注意用眼卫生，减少电子屏幕使用时间',
      level: 'positive',
    })
  }
  if (leftCyl >= 0.75 || rightCyl >= 0.75) {
    visionAbnormal = true
    conclusions.push({
      indicator: '视力健康',
      tag: '散光',
      result: `柱镜 左 ${numVal('leftCylinder') || '-'}D / 右 ${numVal('rightCylinder') || '-'}D，存在散光倾向`,
      suggestion: '建议到眼科验光配镜，定期复查视力',
      level: 'positive',
    })
  }
  if (!visionAbnormal && (leftNaked || rightNaked)) {
    conclusions.push({
      indicator: '视力健康',
      result: '裸眼视力正常',
      suggestion: '继续保持良好用眼习惯',
      level: 'normal',
    })
  }

  const caries = numVal('cariesCount')
  const periodontal = String(get('periodontal')?.value)
  const oralHygiene = String(get('oralHygiene')?.value)
  let oralAbnormal = false

  if (caries > 0) {
    oralAbnormal = true
    conclusions.push({
      indicator: '口腔健康',
      tag: '龋齿',
      result: `龋齿 ${caries} 颗`,
      suggestion: '建议口腔科就诊，每日刷牙两次，减少甜食摄入',
      level: caries >= 2 ? 'critical' : 'positive',
    })
  }
  if (periodontal !== '正常' && periodontal) {
    oralAbnormal = true
    conclusions.push({
      indicator: '口腔健康',
      tag: '牙周炎症',
      result: `牙周${periodontal}`,
      suggestion: '建议口腔科就诊，注意口腔清洁',
      level: periodontal === '明显炎症' ? 'critical' : 'positive',
    })
  }
  if (oralHygiene === '较差') {
    oralAbnormal = true
    conclusions.push({
      indicator: '口腔健康',
      tag: '口腔卫生不良',
      result: `口腔卫生${oralHygiene}`,
      suggestion: '建议加强口腔清洁，定期口腔检查',
      level: 'positive',
    })
  }
  if (!oralAbnormal && get('toothCount')?.value !== undefined && get('toothCount')?.value !== 0) {
    conclusions.push({
      indicator: '口腔健康',
      result: '口腔状况良好',
      suggestion: '继续保持口腔卫生习惯',
      level: 'normal',
    })
  }

  const bmi = numVal('bmi')
  if (bmi) {
    if (bmi < 18.5) {
      conclusions.push({
        indicator: '体重健康',
        tag: '生长发育迟缓',
        result: `BMI ${bmi}，体重偏低`,
        suggestion: '建议营养科咨询，均衡膳食，适当增加优质蛋白摄入',
        level: 'positive',
      })
    } else if (bmi > 28) {
      conclusions.push({
        indicator: '体重健康',
        tag: '肥胖',
        result: `BMI ${bmi}，肥胖`,
        suggestion: '建议控制饮食，增加体育锻炼，定期监测体重变化',
        level: 'critical',
      })
    } else if (bmi > 24) {
      conclusions.push({
        indicator: '体重健康',
        tag: '超重',
        result: `BMI ${bmi}，超重`,
        suggestion: '建议控制饮食，增加体育锻炼，定期监测体重变化',
        level: 'positive',
      })
    } else {
      conclusions.push({
        indicator: '体重健康',
        result: `BMI ${bmi}，体重正常`,
        suggestion: '保持均衡饮食和适量运动',
        level: 'normal',
      })
    }
  }

  const atr = numVal('atrAngle')
  const cobb = numVal('cobbAngle')
  if ((atr && atr > 7) || (cobb && cobb > 10)) {
    conclusions.push({
      indicator: '骨骼健康',
      tag: '脊柱侧弯',
      result: `ATR角 ${atr || '-'}°，Cobb角 ${cobb || '-'}°，存在脊柱侧弯风险`,
      suggestion: '建议骨科或康复科进一步评估，注意坐姿和背包重量',
      level: cobb > 25 || atr > 10 ? 'critical' : 'positive',
    })
  } else if (atr || cobb) {
    conclusions.push({
      indicator: '骨骼健康',
      result: '脊柱筛查未见明显异常',
      suggestion: '保持良好坐姿，避免长时间低头',
      level: 'normal',
    })
  }

  const warning = String(get('warningSigns')?.value)
  const gad7 = numVal('gad7')
  const phq9 = numVal('phq9')
  let mentalAbnormal = false

  if (warning === '有') {
    mentalAbnormal = true
    conclusions.push({
      indicator: '心理健康',
      tag: '心理预警征象',
      result: '存在心理预警征象',
      suggestion: '建议心理咨询或专科评估，家长应给予更多关注与陪伴',
      level: 'critical',
    })
  }
  if (gad7 && gad7 >= 10) {
    mentalAbnormal = true
    conclusions.push({
      indicator: '心理健康',
      tag: '焦虑倾向',
      result: `GAD-7 ${gad7} 分`,
      suggestion: '建议心理咨询或专科评估',
      level: gad7 >= 15 ? 'critical' : 'positive',
    })
  }
  if (phq9 && phq9 >= 10) {
    mentalAbnormal = true
    conclusions.push({
      indicator: '心理健康',
      tag: '抑郁倾向',
      result: `PHQ-9 ${phq9} 分`,
      suggestion: '建议心理咨询或专科评估',
      level: phq9 >= 15 ? 'critical' : 'positive',
    })
  }
  if (!mentalAbnormal && (warning || gad7 || phq9)) {
    conclusions.push({
      indicator: '心理健康',
      result: '心理量表筛查未见明显异常',
      suggestion: '继续保持积极健康的心态',
      level: 'normal',
    })
  }

  return conclusions
}

export function validateIdCard(idCard: string): boolean {
  return /^\d{17}[\dXx]$/.test(idCard)
}

export function validatePhone(phone: string): boolean {
  return /^1\d{10}$/.test(phone)
}

