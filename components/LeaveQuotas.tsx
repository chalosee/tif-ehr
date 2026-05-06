
import React, { useState, useMemo } from 'react';
import { User, LeaveRecord, LeaveType, RecordStatus, LeaveDuration, Holiday } from '../types';

interface LeaveQuotasProps {
  user: User;
  leaveRecords: LeaveRecord[];
  holidays: Holiday[];
  onBack: () => void;
}

const LeaveQuotas: React.FC<LeaveQuotasProps> = ({ user, leaveRecords, holidays, onBack }) => {
  const [selectedDetailType, setSelectedDetailType] = useState<LeaveType | null>(null);
  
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

  const getApprovedRecords = (type: LeaveType) => {
    return leaveRecords
      .filter(r => r.type === type && r.status === RecordStatus.APPROVED)
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
  };

  const calculateTotalUsed = (type: LeaveType) => {
    return getApprovedRecords(type).reduce((acc, curr) => acc + getLeaveWeight(curr), 0);
  };

  const tenureInfo = useMemo(() => {
    if (!user.startDate) return { days: 0, isOneYear: false, text: '-' };
    const start = new Date(user.startDate);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    const years = Math.floor(diffDays / 365);
    const months = Math.floor((diffDays % 365) / 30);
    const days = (diffDays % 365) % 30;

    return {
      days: diffDays,
      isOneYear: diffDays >= 365,
      text: years > 0 ? `${years} ปี ${months} เดือน ${days} วัน` : `${months} เดือน ${days} วัน`
    };
  }, [user.startDate]);

  const quotaItems = [
    { label: 'ลาป่วย', type: LeaveType.SICK, total: user.leaveQuotas.sick, color: 'text-red-600', bg: 'bg-red-50', note: 'สิทธิได้รับค่าจ้าง 30 วัน/ปี' },
    { label: 'ลากิจ', type: LeaveType.PERSONAL, total: user.leaveQuotas.personal, color: 'text-orange-600', bg: 'bg-orange-50', note: 'ได้รับค่าจ้างตามนโยบายบริษัท' },
    { 
      label: 'ลาพักร้อน', 
      type: LeaveType.VACATION, 
      total: tenureInfo.isOneYear ? user.leaveQuotas.vacation : 0, 
      color: tenureInfo.isOneYear ? 'text-green-600' : 'text-slate-300', 
      bg: tenureInfo.isOneYear ? 'bg-green-50' : 'bg-slate-100', 
      note: tenureInfo.isOneYear ? 'ได้รับสิทธิลาพักร้อนประจำปี' : 'ยังไม่ได้รับสิทธิ (อายุงานต้องครบ 1 ปี)'
    }
  ];

  return (
    <div className="flex flex-col h-full bg-slate-50 font-['Kanit'] overflow-hidden relative">
      <div className="p-4 bg-cyan-600 text-white flex items-center shadow-md sticky top-0 z-20">
        <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
        <div>
          <h2 className="text-xl font-bold">สิทธิการลาคงเหลือ</h2>
          <p className="text-[10px] font-bold opacity-80 uppercase tracking-widest">อายุงาน: {tenureInfo.text}</p>
        </div>
      </div>

      <div className="p-6 space-y-6 flex-1 overflow-y-auto pb-24 text-slate-800">
        {!tenureInfo.isOneYear && (
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center gap-3 animate-pulse">
            <span className="text-xl">⚠️</span>
            <p className="text-[10px] font-bold text-amber-700 leading-tight">คุณยังทำงานไม่ครบ 1 ปี จึงยังไม่ได้รับสิทธิลาพักร้อนตามระเบียบของบริษัท</p>
          </div>
        )}

        {quotaItems.map(item => {
          const used = calculateTotalUsed(item.type);
          const remaining = Math.max(0, item.total - used);
          const percent = item.total > 0 ? (used / item.total) * 100 : 0;

          return (
            <div key={item.type} className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100 animate-in fade-in slide-in-from-bottom duration-500">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className={`font-black text-xl ${item.color}`}>{item.label}</h3>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">{item.note}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest block">สิทธิทั้งหมด</span>
                  <span className="text-sm font-black text-slate-800">{item.total.toFixed(1)} วัน</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4 text-center">
                <button 
                  onClick={() => used > 0 && setSelectedDetailType(item.type)}
                  className={`${item.bg} p-4 rounded-2xl border border-transparent active:scale-95 transition-all hover:border-slate-200 group text-center w-full`}
                >
                  <div className="flex justify-center items-center gap-1 mb-1">
                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-tighter">ใช้จริง (อนุมัติ)</p>
                    {used > 0 && <span className="text-[8px] bg-white px-1.5 py-0.5 rounded-full text-slate-400 font-bold">ดูรายการ</span>}
                  </div>
                  <p className={`text-2xl font-black ${item.color}`}>{used.toFixed(1)} <span className="text-xs font-normal">วัน</span></p>
                </button>

                <div className="bg-slate-50 p-4 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-[10px] text-slate-500 font-black uppercase mb-1 tracking-tighter">คงเหลือ</p>
                  <p className={`text-2xl font-black ${remaining > 0 ? 'text-slate-800' : 'text-slate-300'}`}>{remaining.toFixed(1)} <span className="text-xs font-normal text-slate-400">วัน</span></p>
                </div>
              </div>

              {item.total > 0 && (
                <>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden shadow-inner">
                    <div 
                      className={`h-full ${item.color.replace('text', 'bg')} transition-all duration-700 ease-out`} 
                      style={{ width: `${Math.min(100, percent)}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <p className="text-[8px] text-slate-300 font-black uppercase tracking-widest">บันทึกเฉพาะรายการที่อนุมัติแล้ว</p>
                    <p className="text-[9px] text-slate-400 font-black italic">{percent.toFixed(0)}% Used</p>
                  </div>
                </>
              )}
            </div>
          );
        })}

        <div className="bg-indigo-900 p-6 rounded-[2rem] shadow-xl space-y-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📢</span>
            <p className="text-sm font-black text-indigo-100 uppercase tracking-tight">ทำความเข้าใจสิทธิการลา</p>
          </div>
          <ul className="text-[10px] text-indigo-200 space-y-2 font-medium leading-relaxed list-disc list-inside">
            <li><span className="text-white font-black underline">สิทธิลาพักร้อน:</span> จะมีสิทธิใช้ได้เมื่อทำงานครบ 1 ปีเท่านั้น</li>
            <li>การลาที่ <span className="text-amber-400 font-black italic">รออนุมัติ</span> หรือ <span className="text-rose-400 font-black italic">ตีกลับ</span> จะไม่ถูกหักออกจากสิทธิคงเหลือ</li>
            <li>การลาครึ่งวันจะถูกหักออกเพียง <span className="text-white font-black">0.5 วัน</span> จากสิทธิทั้งหมด</li>
          </ul>
        </div>
      </div>

      {selectedDetailType && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg rounded-t-[3rem] sm:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in slide-in-from-bottom duration-500">
            <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <h3 className="text-xl font-black italic tracking-tight">รายการอนุมัติ: <span className="text-blue-400 uppercase">{selectedDetailType}</span></h3>
              </div>
              <button onClick={() => setSelectedDetailType(null)} className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-xl hover:bg-white/20">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-white z-10">
                  <tr className="text-[10px] font-black text-slate-400 uppercase border-b">
                    <th className="py-4 px-2">วันที่ลา</th>
                    <th className="py-4 px-2 text-center">วัน</th>
                    <th className="py-4 px-2">เหตุผล / หมายเหตุ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {getApprovedRecords(selectedDetailType).map((record) => (
                    <tr key={record.id} className="text-slate-800">
                      <td className="py-4 px-2">
                        <p className="text-xs font-black">{new Date(record.startDate).toLocaleDateString('th-TH')}</p>
                        <p className="text-[8px] text-slate-400 font-bold uppercase">{record.duration}</p>
                      </td>
                      <td className="py-4 px-2 text-center">
                        <span className="bg-slate-100 px-3 py-1 rounded-full text-xs font-black">
                          {getLeaveWeight(record).toFixed(1)}
                        </span>
                      </td>
                      <td className="py-4 px-2">
                        <p className="text-xs text-slate-600">"{record.reason}"</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeaveQuotas;
