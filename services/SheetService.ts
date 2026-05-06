
import { User, UserRole, EmploymentType, TimeRecord, LeaveRecord, Announcement, Payslip, RecordStatus, LeaveType, ShiftType, ProductionPlan, ProductionRecord, ProductionItem, Holiday } from '../types';

export const WEB_APP_URL: string = 'https://script.google.com/macros/s/AKfycbz60VPCNpv23J3f_PEWENBuRN1OjTCrSFkd52AcLO6v6xN7uYkhKT05DJ7HM_X32YQ/exec'; 

export class SheetService {
  static async checkApiStatus(): Promise<boolean> {
    try {
      const res = await fetch(`${WEB_APP_URL}?action=test&t=${Date.now()}`);
      const data = await res.json();
      return data.status === 'ok' || data.status === 'connected';
    } catch (e) {
      return false;
    }
  }

  static async postToCloud(action: string, data: any): Promise<boolean> {
    if (!WEB_APP_URL) return false;
    try {
      const payload = { 
        action, 
        data: data
      };

      await fetch(WEB_APP_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });

      await new Promise(r => setTimeout(r, 1500));
      return true; 
    } catch (error) {
      console.error('SheetService POST Error:', error);
      return false;
    }
  }

  static async deleteTimeRecord(userId: string, date: string): Promise<boolean> {
    return this.postToCloud('deleteTimeRecord', { userId, date });
  }

  static async deleteLeaveRecord(userId: string, date: string): Promise<boolean> {
    return this.postToCloud('deleteLeaveRecord', { userId, date });
  }

  static async deleteHoliday(id: string): Promise<boolean> {
    return this.postToCloud('deleteHoliday', { id });
  }

  static async deleteProductionPlan(id: string): Promise<boolean> {
    return this.postToCloud('deleteProductionPlan', { id });
  }

  static async deleteProductionRecord(id: string): Promise<boolean> {
    return this.postToCloud('deleteProductionRecord', { id });
  }

  private static async fetchFromCloud(action: string): Promise<any[]> {
    try {
      const response = await fetch(`${WEB_APP_URL}?action=${action}&t=${Date.now()}`, {
        method: 'GET',
        mode: 'cors',
        redirect: 'follow'
      });
      if (!response.ok) return [];
      const data = await response.json();
      return Array.isArray(data) ? data : [];
    } catch (error) {
      return [];
    }
  }

  private static getValue(row: any, keys: string[]): any {
    if (!row) return '';
    const rowKeys = Object.keys(row);
    for (const searchKey of keys) {
      const match = rowKeys.find(rk => rk.toString().trim().toLowerCase() === searchKey.toLowerCase().trim());
      if (match !== undefined) {
        const val = row[match];
        return val === null || val === undefined ? '' : val;
      }
    }
    return '';
  }

  static async fetchEmployees(): Promise<User[]> {
    const data = await this.fetchFromCloud('getEmployees');
    return data.map(row => {
      const empTypeStr = String(this.getValue(row, ['emp_type', 'employment_type', 'ประเภทจ้าง']));
      const rawActive = this.getValue(row, ['is_active', 'status', 'สถานะ']);
      const isActive = (rawActive === true || String(rawActive).trim().toUpperCase() === 'TRUE' || String(rawActive).trim() === '1' || String(rawActive).trim() === 'ใช้งานปกติ');
      
      return {
        id: String(this.getValue(row, ['emp_id', 'id', 'รหัสพนักงาน'])),
        name: String(this.getValue(row, ['full_name', 'name', 'ชื่อ-นามสกุล'])),
        nickname: String(this.getValue(row, ['nickname', 'ชื่อเล่น'])),
        password: String(this.getValue(row, ['password', 'รหัสผ่าน'])),
        idCard: String(this.getValue(row, ['peronal id', 'idcard', 'เลขบัตรประชาชน'])),
        birthDate: String(this.getValue(row, ['วันเกิด', 'birthdate'])),
        bloodType: String(this.getValue(row, ['หมู่เลือด', 'bloodtype'])),
        nationality: String(this.getValue(row, ['สัญชาติ', 'nationality'])),
        address: String(this.getValue(row, ['address', 'ที่อยู่'])),
        phone: String(this.getValue(row, ['phone', 'เบอร์โทร'])),
        emergencyContact: String(this.getValue(row, ['ผู้ติดต่อกรณีฉุกเฉิน', 'emergency_contact'])),
        emergencyPhone: String(this.getValue(row, ['emergency_contact', 'emergency_phone', 'เบอร์ฉุกเฉิน'])),
        department: String(this.getValue(row, ['department', 'แผนก', 'ฝ่าย'])),
        position: String(this.getValue(row, ['position', 'ตำแหน่ง'])),
        role: this.mapRole(String(this.getValue(row, ['role', 'ระดับสิทธิ์']))),
        supervisorName: String(this.getValue(row, ['หัวหน้างาน', 'supervisor'])),
        employmentType: empTypeStr.includes('เดือน') ? EmploymentType.MONTHLY : EmploymentType.DAILY,
        startDate: String(this.getValue(row, ['start_date', 'start_work', 'วันที่เริ่มงาน'])),
        baseWage: Number(this.getValue(row, ['daily_wage', 'basicsalary', 'ค่าแรง']) || 0),
        isActive: isActive,
        leaveQuotas: { 
          sick: Number(this.getValue(row, ['sick_leave_quota', 'sick_quota', 'สิทธิลาป่วย']) || 30), 
          personal: Number(this.getValue(row, ['personal_leave_quota', 'personal_quota', 'สิทธิลากิจ']) || 6), 
          vacation: Number(this.getValue(row, ['vacation_leave_quota', 'vacation_quota', 'สิทธิลาพักร้อน']) || 6) 
        }
      };
    });
  }

  static async fetchHolidays(): Promise<Holiday[]> {
    const data = await this.fetchFromCloud('getHolidays');
    return data.map(row => ({
      id: String(this.getValue(row, ['id', 'ID', 'รหัสพนักงาน', 'รหัส'])),
      date: String(this.getValue(row, ['date', 'วันที่'])),
      name: String(this.getValue(row, ['name', 'ชื่อวันหยุด']))
    }));
  }

  static async fetchTimeRecords(): Promise<TimeRecord[]> {
    const data = await this.fetchFromCloud('getTimeRecords');
    return data.map(row => ({
      id: String(this.getValue(row, ['id'])),
      userId: String(this.getValue(row, ['userid', 'รหัสพนักงาน'])),
      date: String(this.getValue(row, ['date', 'วันที่'])),
      checkIn: String(this.getValue(row, ['checkin', 'เวลาเข้า'])),
      checkOut: String(this.getValue(row, ['checkout', 'เวลาออก'])),
      shift: (this.getValue(row, ['shift', 'กะ']) as ShiftType) || 'กะเช้า',
      breakDuration: (Number(this.getValue(row, ['break', 'เวลาพัก', 'พัก'])) as any) || 60,
      totalHours: Number(this.getValue(row, ['totalhours', 'ชั่วโมงทำงาน', 'ชั่วโมงรวม'])),
      otHours: Number(this.getValue(row, ['othours', 'โอที', 'ot'])),
      extraIncome: typeof this.getValue(row, ['extraincome']) === 'string' ? JSON.parse(this.getValue(row, ['extraincome'])) : (this.getValue(row, ['extraincome']) || {}),
      estimatedIncome: Number(this.getValue(row, ['income', 'estimatedincome', 'รายได้']) || 0),
      note: String(this.getValue(row, ['note', 'บันทึก', 'หมายเหตุ'])),
      status: (this.getValue(row, ['status', 'สถานะ']) as RecordStatus) || RecordStatus.APPROVED,
      comment: String(this.getValue(row, ['comment', 'remark', 'ความเห็นหัวหน้า']))
    }));
  }

  static async fetchLeaveRecords(): Promise<LeaveRecord[]> {
    const data = await this.fetchFromCloud('getLeaveRecords');
    return data.map(row => ({
      id: String(this.getValue(row, ['id'])),
      userId: String(this.getValue(row, ['userid', 'รหัสพนักงาน'])),
      type: (this.getValue(row, ['type', 'ประเภทการลา', 'ประเภทลา']) as LeaveType) || LeaveType.SICK,
      duration: (this.getValue(row, ['duration', 'ระยะเวลาการลา', 'ระยะเวลาลา']) as any) || 'เต็มวัน',
      startDate: String(this.getValue(row, ['startdate', 'วันที่เริ่มลา', 'เริ่มลา'])),
      endDate: String(this.getValue(row, ['enddate', 'วันที่สิ้นสุด', 'สิ้นสุด'])),
      reason: String(this.getValue(row, ['reason', 'เหตุผลการลา', 'เหตุผล'])),
      status: (this.getValue(row, ['status', 'สถานะ']) as RecordStatus) || RecordStatus.APPROVED,
      comment: String(this.getValue(row, ['comment', 'remark', 'ความเห็นหัวหน้า']))
    }));
  }

  static async fetchAnnouncements(): Promise<Announcement[]> {
    const data = await this.fetchFromCloud('getAnnouncements');
    return data.map(row => ({
      id: String(this.getValue(row, ['id'])),
      title: String(this.getValue(row, ['title', 'หัวข้อ'])),
      content: String(this.getValue(row, ['content', 'เนื้อหา'])),
      date: String(this.getValue(row, ['date', 'วันที่'])),
      category: String(this.getValue(row, ['category', 'หมวดหมู่']))
    }));
  }

  static async fetchPayslips(): Promise<Payslip[]> {
    const data = await this.fetchFromCloud('getPayslips');
    return data.map(row => ({
      id: String(this.getValue(row, ['id'])),
      documentNo: String(this.getValue(row, ['docno', 'เลขที่เอกสาร'])),
      userId: String(this.getValue(row, ['userid', 'รหัสพนักงาน'])),
      month: String(this.getValue(row, ['month', 'เดือน'])),
      year: String(this.getValue(row, ['year', 'ปี'])),
      period: String(this.getValue(row, ['period', 'งวด'])),
      issueDate: String(this.getValue(row, ['issuedate', 'วันที่ออก'])),
      issueTime: String(this.getValue(row, ['issuetime', 'เวลาที่ออก'])),
      basicSalary: Number(this.getValue(row, ['salary', 'basicsalary', 'เงินเดือน'])),
      reward: Number(this.getValue(row, ['reward', 'เงินรางวัล'])),
      otPay: Number(this.getValue(row, ['ot', 'โอที'])),
      allowance: Number(this.getValue(row, ['allowance', 'เบี้ยเลี้ยง'])),
      socialSecurity: Number(this.getValue(row, ['ss', 'ประกันสังคม'])),
      tax: Number(this.getValue(row, ['tax', 'ภาษี'])),
      studentLoan: Number(this.getValue(row, ['loan', 'studentloan', 'กยศ', 'เงินกู้ธนาคาร (กยศ.)'])),
      deductionsOther: Number(this.getValue(row, ['other', 'หักอื่นๆ'])),
      totalIncome: Number(this.getValue(row, ['totalincome', 'รวมรายได้'])),
      totalDeduction: Number(this.getValue(row, ['totaldeduction', 'รวมหัก'])),
      netPay: Number(this.getValue(row, ['netpay', 'สุทธิ']))
    }));
  }

  static async fetchProductionPlans(): Promise<ProductionPlan[]> {
    const data = await this.fetchFromCloud('getProductionPlans');
    return data.map(row => ({
      id: String(this.getValue(row, ['id'])),
      date: String(this.getValue(row, ['date', 'วันที่'])),
      team: String(this.getValue(row, ['team', 'ทีม', 'ฝ่ายผลิต'])) as any,
      productName: String(this.getValue(row, ['productname', 'สินค้า'])),
      model: String(this.getValue(row, ['model', 'แบบ'])),
      orderName: String(this.getValue(row, ['ordername', 'ออร์เดอร์'])),
      quantity: Number(this.getValue(row, ['quantity', 'จำนวนเป้าหมาย'])),
      unit: String(this.getValue(row, ['unit', 'หน่วย'])),
      deliveryDate: String(this.getValue(row, ['deliverydate', 'กำหนดส่ง'])),
      note: String(this.getValue(row, ['note', 'หมายเหตุ'])),
      isHoliday: String(this.getValue(row, ['isholiday'])).toLowerCase() === 'true'
    }));
  }

  static async fetchProductionRecords(): Promise<ProductionRecord[]> {
    const data = await this.fetchFromCloud('getProductionRecords');
    return data.map(row => ({
      id: String(this.getValue(row, ['id'])),
      date: String(this.getValue(row, ['date', 'วันที่'])),
      team: String(this.getValue(row, ['team', 'ทีม'])) as any,
      recordedBy: String(this.getValue(row, ['recordedby', 'ผู้บันทึก'])),
      items: typeof this.getValue(row, ['items']) === 'string' ? JSON.parse(this.getValue(row, ['items'])) : (this.getValue(row, ['items']) || []),
      isClosed: Boolean(this.getValue(row, ['isclosed']))
    }));
  }

  private static mapRole(roleStr: string): UserRole {
    const r = roleStr.toUpperCase();
    if (r.includes('ADMIN')) return UserRole.ADMIN;
    if (r.includes('SUPERVISOR') || r.includes('หัวหน้า')) return UserRole.SUPERVISOR;
    return UserRole.STAFF;
  }
}
