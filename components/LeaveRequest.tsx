
import React, { useState, useMemo } from 'react';
import { User, LeaveRecord, LeaveType, LeaveDuration, RecordStatus, Holiday } from '../types';

interface LeaveRequestProps {
  user: User;
  leaveHistory: LeaveRecord[];
  holidays: Holiday[];
  onSubmit: (record: Omit<LeaveRecord, 'id' | 'status'>) => void;
  onBack: () => void;
  isLoading?: boolean;
}

const LeaveRequest: React.FC<LeaveRequestProps> = ({ user, leaveHistory, holidays, onSubmit, onBack, isLoading }) => {
  const [type, setType] = useState<LeaveType>(LeaveType.SICK);
  const [duration, setDuration] = useState<LeaveDuration>(LeaveDuration.FULL);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');

  // ตรวจสอบอายุงานว่าครบ 1 ปีหรือไม่ (สำหรับลาพักร้อน)
  const isOneYearTenure = useMemo(() => {
    if (!user.startDate) return false;
    const start = new Date(user.startDate);
    const now = new Date();
    const diffDays = Math.ceil(Math.abs(now.getTime() - start.getTime()) / (1000 * 3600 * 24));
    return diffDays >= 365;
  }, [user.startDate]);

  const calculateDays = (startStr: string, endStr: string) => {
    const start = new Date(startStr);
    const end = new Date(endStr);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
    if (start > end) return 0;

    let days = 0;
    let current = new Date(start);

    while (current <= end) {
      const isSunday = current.getDay() === 0;
      
      const y = current.getFullYear();
      const m = String(current.getMonth() + 1).padStart(2, '0');
      const d = String(current.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${d}`;
      
      const isHoliday = holidays.some(h => String(h.date).startsWith(dateStr));

      if (!isSunday && !isHoliday) {
        days++;
      }
      current.setDate(current.getDate() + 1);
    }
    return days;
  };

  const getLeaveWeight = (record: LeaveRecord) => {
    if (record.duration === LeaveDuration.MORNING || record.duration === LeaveDuration.AFTERNOON) {
      const dateObj = new Date(record.startDate);
      const isSunday = dateObj.getDay() === 0;
      const dateStr = record.startDate.split('T')[0];
      const isHoliday = holidays.some(h => String(h.date).startsWith(dateStr));
      return (isSunday || isHoliday) ? 0 : 0.5;
    }
    return calculateDays(record.startDate, record.endDate);
  };

  const calculateUsedLeave = (leaveType: LeaveType) => {
    // นับเฉพาะที่อนุมัติแล้ว (APPROVED) เท่านั้น
    return leaveHistory
      .filter(r => r.type === leaveType && r.status === RecordStatus.APPROVED)
      .reduce((acc, curr) => acc + getLeaveWeight(curr), 0);
  };

  const getQuota = (leaveType: LeaveType) => {
    if (leaveType === LeaveType.SICK) return user.leaveQuotas.sick;
    if (leaveType === LeaveType.PERSONAL) return user.leaveQuotas.personal;
    if (leaveType === LeaveType.VACATION) {
       // ถ้าอายุงานไม่ถึงปี สิทธิลาพักร้อนเป็น 0
       return isOneYearTenure ? user.leaveQuotas.vacation : 0;
    }
    return 0;
  };

  const remaining = getQuota(type) - calculateUsedLeave(type);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    
    // ตรวจสอบสิทธิลาพักร้อน
    if (type === LeaveType.VACATION && !isOneYearTenure) {
      alert('คุณยังไม่ได้รับสิทธิลาพักร้อน เนื่องจากอายุงานยังไม่ครบ 1 ปี');
      return;
    }

    if (remaining <= 0 && type !== LeaveType.ABSENT && type !== LeaveType.OTHER) {
      alert('คุณใช้สิทธิลาประเภทนี้ครบแล้ว หากจำเป็นต้องลาให้เลือก "ขาดงาน/ลาไม่รับเงิน"');
      return;
    }

    onSubmit({
      userId: user.id,
      type,
      duration,
      startDate,
      endDate,
      reason
    });
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 font-['Kanit'] overflow-hidden text-slate-800">
      <div className="p-4 bg-green-600 text-white flex items-center sticky top-0 z-20 shadow-md">
        <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
        <h2 className="text-xl font-bold italic uppercase tracking-tight">Leave <span className="text-green-200">Request</span></h2>
      </div>

      <div className="p-4 bg-white border-b flex justify-between items-center shadow-sm">
        <div>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ประเภทการลา</p>
          <p className="text-lg font-black text-green-700">{type}</p>
        </div>
        {(type !== LeaveType.ABSENT && type !== LeaveType.OTHER) && (
          <div className="text-right">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">สิทธิคงเหลือ (ที่อนุมัติแล้ว)</p>
            <p className={`text-lg font-black ${remaining <= 0 ? 'text-rose-500' : 'text-green-700'}`}>
              {remaining <= 0 ? 'หมดสิทธิ' : `${remaining.toFixed(1)} วัน`}
            </p>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-4 flex-1 overflow-y-auto space-y-6 pb-24">
        {type === LeaveType.VACATION && !isOneYearTenure && (
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-[11px] font-bold text-rose-600 flex items-center gap-3 animate-bounce">
            🚫 คุณยังไม่ได้รับสิทธิลาพักร้อน (อายุงานยังไม่ครบ 1 ปี)
          </div>
        )}

        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
          <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3">เลือกประเภทใบลา</label>
          <div className="grid grid-cols-2 gap-2">
            {Object.values(LeaveType).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${type === t ? 'bg-green-600 border-green-600 text-white shadow-md scale-105' : 'bg-slate-50 border-slate-100 text-slate-500 hover:bg-slate-100'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
          <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3">ระยะเวลา</label>
          <div className="grid grid-cols-3 gap-2">
            {Object.values(LeaveDuration).map(d => (
              <button
                key={d}
                type="button"
                onClick={() => setDuration(d)}
                className={`py-3 px-1 rounded-xl text-[11px] font-black border transition-all ${duration === d ? 'bg-indigo-600 border-indigo-600 text-white shadow-md scale-105' : 'bg-slate-50 border-slate-100 text-slate-400'}`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2 tracking-widest">วันเริ่มลา</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full p-3 rounded-xl bg-slate-50 border-none font-bold text-sm outline-none focus:ring-2 focus:ring-green-500" required />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2 tracking-widest">วันสิ้นสุด</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full p-3 rounded-xl bg-slate-50 border-none font-bold text-sm outline-none focus:ring-2 focus:ring-green-500" required />
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
          <label className="block text-xs font-bold text-slate-400 uppercase mb-2 tracking-widest">ระบุเหตุผล (ความจำเป็น)</label>
          <textarea 
            value={reason} 
            onChange={(e) => setReason(e.target.value)} 
            placeholder="โปรดระบุรายละเอียด..."
            className="w-full p-4 rounded-2xl bg-slate-50 border-none text-sm font-medium h-32 resize-none outline-none focus:ring-2 focus:ring-green-500 shadow-inner"
            required
          />
        </div>

        <button 
          type="submit" 
          disabled={isLoading || (remaining <= 0 && type !== LeaveType.ABSENT && type !== LeaveType.OTHER) || (type === LeaveType.VACATION && !isOneYearTenure)}
          className={`w-full py-5 rounded-3xl font-black text-xl shadow-lg transition-all active:scale-95 ${isLoading || (remaining <= 0 && type !== LeaveType.ABSENT && type !== LeaveType.OTHER) || (type === LeaveType.VACATION && !isOneYearTenure) ? 'bg-slate-300 text-slate-400 cursor-not-allowed shadow-none' : 'bg-green-600 text-white shadow-green-100 hover:bg-green-700'}`}
        >
          {isLoading ? 'กำลังส่งคำขอ...' : 'ยืนยันการส่งใบลา'}
        </button>
      </form>
    </div>
  );
};

export default LeaveRequest;
