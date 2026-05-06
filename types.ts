
export enum UserRole {
  STAFF = 'STAFF',
  SUPERVISOR = 'SUPERVISOR',
  ADMIN = 'ADMIN'
}

export enum EmploymentType {
  DAILY = 'รายวัน',
  MONTHLY = 'รายเดือน'
}

export interface User {
  id: string;
  name: string;
  nickname?: string;
  idCard?: string;
  birthDate?: string;
  bloodType?: string;
  nationality?: string;
  startDate?: string;
  lastPromotionDate?: string;
  department: string;
  position: string;
  role: UserRole;
  employmentType: EmploymentType;
  baseWage: number;
  password?: string;
  phone?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  address?: string;
  supervisorName?: string;
  isActive: boolean;
  leaveQuotas: {
    sick: number;
    personal: number;
    vacation: number;
  };
}

export enum RecordStatus {
  DRAFT = 'ฉบับร่าง',
  PENDING = 'รออนุมัติ',
  APPROVED = 'อนุมัติแล้ว',
  REJECTED = 'ตีกลับ'
}

export type ShiftType = 'กะเช้า' | 'กะบ่าย' | 'กะดึก';

export interface ExtraIncome {
  deliveryTrips: number;
  coDeliveryTrips: number;
  securityDuty: boolean;
}

export interface TimeRecord {
  id: string;
  userId: string;
  date: string;
  checkIn: string;
  checkOut: string;
  shift: ShiftType;
  breakDuration: 30 | 60 | 0;
  totalHours: number;
  otHours: number;
  extraIncome: ExtraIncome;
  estimatedIncome: number;
  note: string;
  status: RecordStatus;
  comment?: string;
}

export enum LeaveType {
  SICK = 'ลาป่วย',
  PERSONAL = 'ลากิจ',
  VACATION = 'ลาพักร้อน',
  OTHER = 'ลาอื่นๆ',
  ABSENT = 'ขาดงาน/ลาไม่รับเงิน'
}

export enum LeaveDuration {
  FULL = 'เต็มวัน',
  MORNING = 'ครึ่งวันเช้า',
  AFTERNOON = 'ครึ่งวันบ่าย'
}

export interface LeaveRecord {
  id: string;
  userId: string;
  type: LeaveType;
  duration?: LeaveDuration;
  startDate: string;
  endDate: string;
  reason: string;
  status: RecordStatus;
  comment?: string;
}

export type ProductionTeam = 'ทองม้วน' | 'ข้าวถาด' | 'ขนมหวาน' | 'อาหารเด็ก' | 'ซุปไก่อาหารเด็ก' | 'ซุปผักอาหารเด็ก' | 'เครื่องดื่ม' | 'ซุปไก่' | 'น้ำผัดไทย' | 'อื่น ๆ' | 'วันหยุด';
export type OutputType = 'WIP' | 'FG';

export interface ProductionPlan {
  id: string;
  date: string;
  team: ProductionTeam;
  productName: string;
  model: string;
  orderName: string;
  quantity: number;
  unit: string;
  deliveryDate: string;
  note: string;
  isHoliday?: boolean;
}

export interface Holiday {
  id: string;
  date: string;
  name: string;
}

export interface Announcement { id: string; title: string; content: string; date: string; category: string; }
export interface ProductionItem { id: string; productType: string; model: string; orderName: string; type: OutputType; quantity: number; unit: string; note: string; }
export interface ProductionRecord { id: string; date: string; team: ProductionTeam; recordedBy: string; items: ProductionItem[]; isClosed: boolean; }
export interface Payslip { 
  id: string; 
  documentNo: string; 
  userId: string; 
  month: string; 
  year: string; 
  period: string; 
  issueDate: string; 
  issueTime: string; 
  basicSalary: number; 
  reward: number; 
  otPay: number; 
  allowance: number; 
  socialSecurity: number; 
  tax: number; 
  studentLoan: number;
  deductionsOther: number; 
  totalIncome: number; 
  totalDeduction: number; 
  netPay: number; 
}
