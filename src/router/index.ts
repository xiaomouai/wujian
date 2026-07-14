import { createRouter, createWebHistory } from 'vue-router'
import AdminLayout from '../layouts/AdminLayout.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: AdminLayout,
      redirect: '/exam/in-hospital/archive',
      children: [
        {
          path: 'exam/in-hospital/archive',
          name: 'InHospitalArchive',
          component: () => import('../views/exam/in-hospital/Index.vue'),
          meta: { title: '患者建档' },
        },
        {
          path: 'exam/in-hospital/records',
          name: 'InHospitalRecords',
          component: () => import('../views/exam/in-hospital/Index.vue'),
          meta: { title: '体检记录' },
        },
        {
          path: 'exam/in-hospital/item-config',
          name: 'InHospitalItemConfig',
          component: () => import('../views/exam/in-hospital/ExamItemConfig.vue'),
          meta: { title: '项目配置' },
        },
        {
          path: 'exam/in-hospital/records/:id',
          name: 'InHospitalRecordDetail',
          component: () => import('../views/exam/in-hospital/ExamRecordDetail.vue'),
          meta: { title: '体检记录详情' },
        },
        { path: 'dashboard', name: 'Dashboard', component: () => import('../views/PlaceholderView.vue'), meta: { title: '数据看板' } },
        { path: 'basic/org', name: 'BasicOrg', component: () => import('../views/PlaceholderView.vue'), meta: { title: '机构管理' } },
        { path: 'basic/dict', name: 'BasicDict', component: () => import('../views/PlaceholderView.vue'), meta: { title: '字典管理' } },
        { path: 'exam/out-hospital', name: 'OutHospital', component: () => import('../views/PlaceholderView.vue'), meta: { title: '院外筛查' } },
        { path: 'project/list', name: 'ProjectList', component: () => import('../views/PlaceholderView.vue'), meta: { title: '专案列表' } },
        { path: 'operation/staff', name: 'OperationStaff', component: () => import('../views/PlaceholderView.vue'), meta: { title: '人员管理' } },
        {
          path: 'operation/push-records',
          name: 'OperationPushRecords',
          component: () => import('../views/operation/PushRecords.vue'),
          meta: { title: '推送记录' },
        },
        { path: 'statistics/report', name: 'StatisticsReport', component: () => import('../views/PlaceholderView.vue'), meta: { title: '统计报表' } },
        { path: 'referral/list', name: 'ReferralList', component: () => import('../views/PlaceholderView.vue'), meta: { title: '转介列表' } },
        { path: 'report/list', name: 'ReportList', component: () => import('../views/PlaceholderView.vue'), meta: { title: '报告列表' } },
        { path: 'system/user', name: 'SystemUser', component: () => import('../views/PlaceholderView.vue'), meta: { title: '用户管理' } },
        { path: 'system/role', name: 'SystemRole', component: () => import('../views/PlaceholderView.vue'), meta: { title: '角色管理' } },
      ],
    },
  ],
})

export default router
