export interface MenuItem {
  key: string
  title: string
  icon: string
  path?: string
  children?: MenuItem[]
}

export const menuConfig: MenuItem[] = [
  {
    key: 'in-hospital',
    title: '院内筛查',
    icon: 'Monitor',
    children: [
      { key: 'in-hospital-archive', title: '患者建档', icon: 'User', path: '/exam/in-hospital/archive' },
      { key: 'in-hospital-records', title: '体检记录', icon: 'Document', path: '/exam/in-hospital/records' },
      { key: 'in-hospital-item-config', title: '项目配置', icon: 'Setting', path: '/exam/in-hospital/item-config' },
    ],
  },
  {
    key: 'dashboard',
    title: '数据看板',
    icon: 'HomeFilled',
    path: '/dashboard',
  },
  {
    key: 'basic',
    title: '基础配置',
    icon: 'List',
    children: [
      { key: 'basic-org', title: '机构管理', icon: 'OfficeBuilding', path: '/basic/org' },
      { key: 'basic-dict', title: '字典管理', icon: 'Collection', path: '/basic/dict' },
    ],
  },
  {
    key: 'exam',
    title: '体检管理',
    icon: 'FirstAidKit',
    children: [
      { key: 'exam-out-hospital', title: '院外筛查', icon: 'Van', path: '/exam/out-hospital' },
    ],
  },
  {
    key: 'project',
    title: '专案管理',
    icon: 'Folder',
    children: [
      { key: 'project-list', title: '专案列表', icon: 'Document', path: '/project/list' },
    ],
  },
  {
    key: 'operation',
    title: '运营管理',
    icon: 'User',
    children: [
      { key: 'operation-staff', title: '人员管理', icon: 'Avatar', path: '/operation/staff' },
      { key: 'operation-push', title: '推送记录', icon: 'Promotion', path: '/operation/push-records' },
    ],
  },
  {
    key: 'statistics',
    title: '统计分析',
    icon: 'DataAnalysis',
    children: [
      { key: 'statistics-report', title: '统计报表', icon: 'PieChart', path: '/statistics/report' },
    ],
  },
  {
    key: 'referral',
    title: '转介管理',
    icon: 'Switch',
    children: [
      { key: 'referral-list', title: '转介列表', icon: 'Connection', path: '/referral/list' },
    ],
  },
  {
    key: 'report',
    title: '报告管理',
    icon: 'Document',
    children: [
      { key: 'report-list', title: '报告列表', icon: 'Tickets', path: '/report/list' },
    ],
  },
  {
    key: 'system',
    title: '系统管理',
    icon: 'Setting',
    children: [
      { key: 'system-user', title: '用户管理', icon: 'UserFilled', path: '/system/user' },
      { key: 'system-role', title: '角色管理', icon: 'Key', path: '/system/role' },
    ],
  },
]
