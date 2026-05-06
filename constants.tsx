
import { User, UserRole, EmploymentType, LeaveType, RecordStatus, TimeRecord, LeaveRecord, Payslip, Announcement, ProductionRecord, ProductionPlan } from './types';

export const MOCK_USERS: User[] = [
  {
    id: '10131',
    name: 'นางสมศรี แพ็คเก่ง',
    nickname: 'ศรี',
    idCard: '1-1001-01234-56-8',
    birthDate: '1992-05-15',
    bloodType: 'B',
    nationality: 'ไทย',
    startDate: '2022-01-10',
    department: 'ฝ่ายผลิต',
    position: 'พนักงานแพ็ค',
    role: UserRole.STAFF,
    employmentType: EmploymentType.DAILY,
    baseWage: 352,
    password: '123',
    phone: '081-234-5679',
    emergencyContact: 'นายสมชาย แพ็คเก่ง (สามี)',
    emergencyPhone: '089-876-5433',
    address: '123/5 หมู่ 5 ต.วังศาลา อ.ท่าม่วง จ.กาญจนบุรี 71110',
    isActive: true,
    leaveQuotas: { sick: 15, personal: 6, vacation: 6 }
  },
  {
    id: '10130',
    name: 'นายนลธวัช สมประสงค์',
    nickname: 'นล',
    idCard: '1-1001-01234-56-7',
    birthDate: '1995-05-15',
    bloodType: 'O',
    nationality: 'ไทย',
    startDate: '2022-01-10',
    lastPromotionDate: '2023-06-01',
    department: 'ฝ่ายผลิต',
    position: 'ทองม้วน',
    role: UserRole.STAFF,
    employmentType: EmploymentType.DAILY,
    baseWage: 352,
    password: '123',
    phone: '081-234-5678',
    emergencyContact: 'นางวิมล สมประสงค์ (มารดา)',
    emergencyPhone: '089-876-5432',
    address: '123/4 หมู่ 5 ต.วังศาลา อ.ท่าม่วง จ.กาญจนบุรี 71110',
    isActive: true,
    leaveQuotas: { sick: 15, personal: 6, vacation: 6 }
  },
  {
    id: '10126',
    name: 'นายเฉลิมชัย ศรีทองอ่อน',
    nickname: 'เหลิม',
    department: 'ฝ่ายผลิต',
    position: 'พนักงานฝ่ายผลิต',
    role: UserRole.STAFF,
    employmentType: EmploymentType.DAILY,
    baseWage: 352,
    password: '123',
    isActive: true,
    leaveQuotas: { sick: 30, personal: 6, vacation: 6 }
  }
];

export const MOCK_TIME_RECORDS: TimeRecord[] = [
  {
    id: 't_today_1',
    userId: '10130',
    date: new Date().toISOString().split('T')[0],
    checkIn: '08:00',
    checkOut: '17:00',
    shift: 'กะเช้า',
    breakDuration: 60,
    totalHours: 8,
    otHours: 0,
    extraIncome: { deliveryTrips: 0, coDeliveryTrips: 0, securityDuty: false },
    estimatedIncome: 352,
    note: 'ทำงานปกติ',
    status: RecordStatus.APPROVED
  },
  {
    id: 't_today_2',
    userId: '10131',
    date: new Date().toISOString().split('T')[0],
    checkIn: '08:00',
    checkOut: '17:00',
    shift: 'กะเช้า',
    breakDuration: 60,
    totalHours: 8,
    otHours: 0,
    extraIncome: { deliveryTrips: 0, coDeliveryTrips: 0, securityDuty: false },
    estimatedIncome: 352,
    note: 'ทำงานปกติ',
    status: RecordStatus.APPROVED
  },
  {
    id: 't1',
    userId: '10130',
    date: '2023-10-24',
    checkIn: '08:00',
    checkOut: '17:00',
    shift: 'กะเช้า',
    breakDuration: 60,
    totalHours: 8,
    otHours: 0,
    extraIncome: { deliveryTrips: 0, coDeliveryTrips: 0, securityDuty: false },
    estimatedIncome: 352,
    note: 'ทำงานปกติ',
    status: RecordStatus.APPROVED
  }
];

export const MOCK_LEAVE_RECORDS: LeaveRecord[] = [
  {
    id: 'l1',
    userId: '10130',
    type: LeaveType.SICK,
    startDate: '2023-10-20',
    endDate: '2023-10-20',
    reason: 'เป็นไข้หวัด',
    status: RecordStatus.APPROVED
  }
];

export const MOCK_PRODUCTION_PLANS: ProductionPlan[] = [
  {
    id: 'holiday-1',
    date: `${new Date().getFullYear()}-01-01`,
    team: 'วันหยุด',
    productName: 'วันขึ้นปีใหม่',
    model: '-',
    orderName: '-',
    quantity: 0,
    unit: '-',
    deliveryDate: '-',
    note: 'วันหยุดนักขัตฤกษ์',
    isHoliday: true
  },
  {
    id: 'pp1',
    date: new Date().toISOString().split('T')[0],
    team: 'ทองม้วน',
    productName: 'ทองม้วนกะทิ',
    model: 'ดั้งเดิม',
    orderName: 'PO-9921',
    quantity: 1000,
    unit: 'ถุง',
    deliveryDate: '2025-01-30',
    note: 'ออร์เดอร์ด่วนพิเศษ'
  }
];

export const MOCK_PRODUCTION_RECORDS: ProductionRecord[] = [];
export const MOCK_PAYSLIPS: Payslip[] = [];
export const MOCK_ANNOUNCEMENTS: Announcement[] = [];
