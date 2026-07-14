/** 推送任务执行状态 */
export type PushTaskStatus = 'pending' | 'approved' | 'executing' | 'completed' | 'terminated'

/** 推送方式（任务可含历史 both） */
export type PushChannel = 'sms' | 'wechat' | 'both'

/** 新建任务可选推送方式 */
export type CreatePushChannel = 'sms' | 'wechat'

/** 人员推送状态 */
export type PersonPushStatus = 'pending' | 'sent' | 'cancelled' | 'failed'

/** 阳性分级 */
export type RiskLevel = '高危' | '中危' | '低危'

export interface PushTemplate {
  id: string
  name: string
  channel: CreatePushChannel
  /** 关联随访方案名称 */
  planName: string
  content: string
}

export interface PushPerson {
  id: string
  name: string
  idCard?: string
  gender: '男' | '女'
  age: number
  school: string
  gradeClass: string
  phone: string
  positiveIndicators: string
  riskLevel: RiskLevel
  pushStatus: PersonPushStatus
  pushTime: string | null
}

export interface PushTask {
  id: string
  executeTime: string
  status: PushTaskStatus
  personCount: number
  followUpPlan: string
  channel: PushChannel
  templateId?: string
  templateName?: string
  smsTemplateId?: string
  wechatTemplateId?: string
  content: string
  createdAt: string
  persons: PushPerson[]
}
