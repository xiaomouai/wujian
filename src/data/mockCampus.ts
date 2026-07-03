import type { Patient } from '../types/exam'

/** 入校筛查批量导入的模拟学生名单 */
export const mockCampusPatients: Patient[] = [
  {
    id: 'P_campus_001',
    name: '林嘉怡',
    idCard: '110101201603120011',
    phone: '13700137001',
    source: 'campus',
    createdAt: '2025-06-25T08:30:00.000Z',
  },
  {
    id: 'P_campus_002',
    name: '黄俊杰',
    idCard: '110101201701080022',
    phone: '13700137002',
    source: 'campus',
    createdAt: '2025-06-25T08:30:00.000Z',
  },
  {
    id: 'P_campus_003',
    name: '吴思琪',
    idCard: '110101201509150033',
    phone: '13700137003',
    source: 'campus',
    createdAt: '2025-06-25T08:30:00.000Z',
  },
  {
    id: 'P_campus_004',
    name: '郑子墨',
    idCard: '110101201804220044',
    phone: '13700137004',
    source: 'campus',
    createdAt: '2025-06-25T08:30:00.000Z',
  },
  {
    id: 'P_campus_005',
    name: '马欣妍',
    idCard: '110101201612030055',
    phone: '13700137005',
    source: 'campus',
    createdAt: '2025-06-25T08:30:00.000Z',
  },
]
