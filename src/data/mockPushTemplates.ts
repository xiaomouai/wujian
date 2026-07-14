import type { PushTemplate } from '../types/push'

export const mockPushTemplates: PushTemplate[] = [
  {
    id: 'tpl-sms-vision',
    name: '视力复筛短信模板',
    channel: 'sms',
    planName: '视力复筛随访方案',
    content:
      '【五健筛查】您好，您孩子的视力筛查结果提示需进一步复筛，请于本周五前携带孩子到医院眼科门诊复查。如有疑问请联系校医或拨打 400-800-xxxx。',
  },
  {
    id: 'tpl-sms-oral',
    name: '龋齿复诊短信模板',
    channel: 'sms',
    planName: '龋齿复诊提醒方案',
    content:
      '【五健筛查】您好，孩子口腔筛查结果提示存在龋齿风险，建议尽快预约口腔科复诊。详情请咨询校医。',
  },
  {
    id: 'tpl-sms-spine',
    name: '脊柱随访短信模板',
    channel: 'sms',
    planName: '脊柱侧弯随访方案',
    content:
      '【五健筛查】您好，孩子脊柱筛查结果提示需进一步评估，请于两周内到医院骨科/康复科就诊。',
  },
  {
    id: 'tpl-wx-vision',
    name: '视力复筛微信模板',
    channel: 'wechat',
    planName: '视力复筛随访方案',
    content:
      '【五健筛查】您好，您孩子的视力筛查结果已出。点击消息卡片查看报告详情，并按指引预约复筛。',
  },
  {
    id: 'tpl-wx-oral',
    name: '龋齿复诊微信模板',
    channel: 'wechat',
    planName: '龋齿复诊提醒方案',
    content:
      '【五健筛查】您好，孩子口腔筛查结果提示存在龋齿风险，建议尽快预约口腔科复诊。点击消息卡片可查看报告详情。',
  },
  {
    id: 'tpl-wx-spine',
    name: '脊柱随访微信模板',
    channel: 'wechat',
    planName: '脊柱侧弯随访方案',
    content:
      '【五健筛查】您好，孩子脊柱筛查结果提示需进一步评估。点击卡片查看详情并预约骨科/康复科就诊。',
  },
]
