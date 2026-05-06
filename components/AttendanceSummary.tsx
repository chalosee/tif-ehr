
import React, { useState, useMemo, useRef } from 'react';
import { User, TimeRecord, LeaveRecord, UserRole, RecordStatus, EmploymentType, LeaveType, Holiday, LeaveDuration } from '../types';

interface AttendanceSummaryProps {
  user: User;
  allUsers: User[];
  timeRecords: TimeRecord[];
  leaveRecords: LeaveRecord[];
  holidays: Holiday[];
  onBack: () => void;
  onDeleteRecord?: (userId: string, date: string) => void;
  onDeleteLeave?: (userId: string, date: string) => void;
}

const AttendanceSummary: React.FC<AttendanceSummaryProps> = ({ user, allUsers, timeRecords, leaveRecords, holidays, onBack, onDeleteRecord, onDeleteLeave }) => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedUserId, setSelectedUserId] = useState(user.id);
  const [dailyCycle, setDailyCycle] = useState<'G1' | 'G2'>('G1'); 
  const [confirmDelete, setConfirmDelete] = useState<{ date: string; display: string; type: 'TIME' | 'LEAVE' } | null>(null);
  
  const [pressingCell, setPressingCell] = useState<{ date: string; type: string } | null>(null);
  const longPressTimer = useRef<any>(null);

  const monthsTh = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

  const isAdmin = user.role === UserRole.ADMIN || user.role === UserRole.SUPERVISOR;
  const targetUser = allUsers.find(u => String(u.id).trim() === String(selectedUserId).trim()) || user;

  const toLocalDateStr = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const payrollPeriod = useMemo(() => {
    let start: Date, end: Date;
    if (targetUser.employmentType === EmploymentType.MONTHLY) {
      start = new Date(selectedYear, selectedMonth - 2, 26);
      end = new Date(selectedYear, selectedMonth - 1, 25);
    } else {
      if (dailyCycle === 'G1') {
        start = new Date(selectedYear, selectedMonth - 1, 1);
        end = new Date(selectedYear, selectedMonth - 1, 15);
      } else {
        start = new Date(selectedYear, selectedMonth - 1, 16);
        end = new Date(selectedYear, selectedMonth, 0); 
      }
    }
    return {
      start: toLocalDateStr(start),
      end: toLocalDateStr(end),
      display: `${start.toLocaleDateString('th-TH')} - ${end.toLocaleDateString('th-TH')}`
    };
  }, [selectedMonth, selectedYear, targetUser, dailyCycle]);

  const daysInPeriod = useMemo(() => {
    const dates = [];
    const [sy, sm, sd] = payrollPeriod.start.split('-').map(Number);
    const [ey, em, ed] = payrollPeriod.end.split('-').map(Number);
    let current = new Date(sy, sm - 1, sd);
    const stop = new Date(ey, em - 1, ed);
    while (current <= stop) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    return dates;
  }, [payrollPeriod]);

  // สรุปสถิติ (แก้ไขให้นับ 0.5 สำหรับครึ่งวัน/ครึ่งกะ)
  const statistics = useMemo(() => {
    const currentUserId = String(targetUser.id).trim();
    const uTimes = timeRecords.filter(r => String(r.userId).trim() === currentUserId && r.date >= payrollPeriod.start && r.date <= payrollPeriod.end && r.status === RecordStatus.APPROVED);
    const uLeaves = leaveRecords.filter(r => String(r.userId).trim() === currentUserId && r.status === RecordStatus.APPROVED);
    
    // นับวันทำงานจริง: <= 5 ชม. นับเป็น 0.5 วัน
    const countWork = uTimes.reduce((acc, r) => {
      if (!r.checkIn || !r.checkOut || r.checkIn === '-' || r.checkOut === '-') return acc;
      const [inH, inM] = r.checkIn.split(':').map(Number);
      const [outH, outM] = r.checkOut.split(':').map(Number);
      const diffHours = (outH + outM / 60) - (inH + inM / 60);
      const weight = (diffHours > 0 && diffHours <= 5) ? 0.5 : (diffHours > 5 ? 1.0 : 0);
      return acc + weight;
    }, 0);

    const countHolidays = holidays.filter(h => h.date >= payrollPeriod.start && h.date <= payrollPeriod.end).length;
    
    const stats = daysInPeriod.reduce((acc, dateObj) => {
      const dStr = toLocalDateStr(dateObj);
      const leave = uLeaves.find(l => dStr >= String(l.startDate).split('T')[0] && dStr <= String(l.endDate).split('T')[0]);
      if (leave) {
        const isSunday = dateObj.getDay() === 0;
        const isHoliday = holidays.some(h => String(h.date).startsWith(dStr));
        if (!isSunday && !isHoliday) {
          const weight = (leave.duration === LeaveDuration.MORNING || leave.duration === LeaveDuration.AFTERNOON) ? 0.5 : 1.0;
          if (leave.type === LeaveType.SICK) acc.sick += weight;
          else if (leave.type === LeaveType.PERSONAL) acc.personal += weight;
          else if (leave.type === LeaveType.VACATION) acc.vacation += weight;
          else if (leave.type === LeaveType.ABSENT || leave.type === LeaveType.OTHER) acc.unpaid += weight;
        }
      }
      return acc;
    }, { sick: 0, personal: 0, vacation: 0, unpaid: 0 });

    const totalOt = uTimes.reduce((acc, curr) => acc + (curr.otHours || 0), 0);

    return { 
      work: countWork, 
      sick: stats.sick, 
      personal: stats.personal, 
      vacation: stats.vacation, 
      unpaid: stats.unpaid,
      holidays: countHolidays, 
      ot: totalOt,
      totalPaidDays: countWork + stats.sick + stats.personal + stats.vacation + countHolidays
    };
  }, [targetUser, timeRecords, leaveRecords, payrollPeriod, holidays, daysInPeriod]);

  const handleLongPressStart = (date: string, displayDate: string, type: 'TIME' | 'LEAVE', hasData: boolean) => {
    if (!hasData) return;
    if (type === 'LEAVE' && !isAdmin) return;
    setPressingCell({ date, type });
    longPressTimer.current = setTimeout(() => {
      if (window.navigator && window.navigator.vibrate) window.navigator.vibrate(80);
      setConfirmDelete({ date, display: displayDate, type });
      setPressingCell(null);
    }, 800);
  };

  const handleLongPressEnd = () => {
    setPressingCell(null);
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
  };

  const handleDelete = () => {
    if (!confirmDelete) return;
    if (confirmDelete.type === 'TIME' && onDeleteRecord) onDeleteRecord(selectedUserId, confirmDelete.date);
    else if (confirmDelete.type === 'LEAVE' && onDeleteLeave) onDeleteLeave(selectedUserId, confirmDelete.date);
    setConfirmDelete(null);
  };

  const handleDownloadCSV = () => {
    let csv = `รายงานสรุปการเข้างานพนักงาน: ${targetUser.name} (${targetUser.id})\n`;
    csv += `รอบงวดการจ่าย: ${payrollPeriod.display}\n\n`;
    csv += "ลำดับ,วันที่,เวลาเข้า,เวลาออก,OT (ชม.),รายละเอียดงาน/ใบลา\n";
    
    daysInPeriod.forEach((dateObj, idx) => {
      const dateStr = toLocalDateStr(dateObj);
      const record = timeRecords.find(r => String(r.date).split('T')[0] === dateStr && String(r.userId) === String(selectedUserId));
      const leave = leaveRecords.find(l => String(l.userId) === String(selectedUserId) && l.status === RecordStatus.APPROVED && dateStr >= String(l.startDate).split('T')[0] && dateStr <= String(l.endDate).split('T')[0]);
      const holiday = holidays.find(h => String(h.date).split('T')[0] === dateStr);
      
      const note = holiday ? `วันหยุด: ${holiday.name}` : (leave ? `ลา: ${leave.type} (${leave.duration})` : (record?.note || "-"));
      csv += `${idx + 1},${dateObj.toLocaleDateString('th-TH')},${record?.checkIn || "-"},${record?.checkOut || "-"},${record?.otHours || "0"},"${note.replace(/"/g, '""')}"\n`;
    });

    csv += `\nสรุปสถิติในงวดนี้ (นับครึ่งวันเป็น 0.5),จำนวน (วัน/ชั่วโมง)\n`;
    csv += `มาทำงานจริง,${statistics.work.toFixed(1)} วัน\n`;
    csv += `วันหยุดนักขัตฤกษ์,${statistics.holidays} วัน\n`;
    csv += `ลาป่วย (สะสม),${statistics.sick.toFixed(1)} วัน\n`;
    csv += `ลากิจ (สะสม),${statistics.personal.toFixed(1)} วัน\n`;
    csv += `ลาพักร้อน (สะสม),${statistics.vacation.toFixed(1)} วัน\n`;
    csv += `ลาไม่รับเงิน/ขาดงาน (สะสม),${statistics.unpaid.toFixed(1)} วัน\n`;
    csv += `ชั่วโมง OT รวม,${statistics.ot} ชั่วโมง\n`;
    csv += `รวมวันได้รับเงิน (ไม่รวมลาไม่รับเงิน),${statistics.totalPaidDays.toFixed(1)} วัน\n`;

    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Attendance_${targetUser.id}_${selectedMonth}_${selectedYear}.csv`);
    link.click();
  };

  const getAttendanceForDate = (dateObj: Date) => {
    const dateStr = toLocalDateStr(dateObj).trim();
    const record = timeRecords.find(r => String(r.date).split('T')[0].trim() === dateStr && String(r.userId).trim() === String(selectedUserId).trim());
    const leave = leaveRecords.find(l => String(l.userId).trim() === String(selectedUserId).trim() && l.status === RecordStatus.APPROVED && dateStr >= String(l.startDate).split('T')[0].trim() && dateStr <= String(l.endDate).split('T')[0].trim());
    const holiday = holidays.find(h => String(h.date).split('T')[0].trim() === dateStr);
    return { date: dateStr, dateObj, isSunday: dateObj.getDay() === 0, record, leave, holiday };
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 font-['Kanit'] overflow-hidden relative">
      <div className="p-4 bg-blue-700 text-white flex items-center sticky top-0 z-50 shadow-md">
        <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
        <div className="flex-1">
          <h2 className="text-xl font-bold italic tracking-tighter uppercase leading-none">Attendance <span className="text-blue-200">Summary</span></h2>
        </div>
        <button onClick={handleDownloadCSV} className="bg-white/20 p-2 rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all flex items-center gap-1">
           📥 CSV Report
        </button>
      </div>

      <div className="p-4 bg-white border-b shadow-sm space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <select value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))} className="w-full p-2.5 bg-slate-50 border rounded-xl text-sm font-bold outline-none">
            {monthsTh.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
          </select>
          <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} className="w-full p-2.5 bg-slate-50 border rounded-xl text-sm font-bold outline-none">
            {years.map(y => <option key={y} value={y}>{y + 543}</option>)}
          </select>
        </div>
        {isAdmin && (
          <select value={selectedUserId} onChange={e => setSelectedUserId(e.target.value)} className="w-full p-2.5 bg-slate-50 border rounded-xl text-sm font-bold text-blue-600 outline-none">
            {allUsers.map(u => <option key={u.id} value={u.id}>[{u.id}] {u.name}</option>)}
          </select>
        )}
        {targetUser.employmentType === EmploymentType.DAILY && (
          <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
             <button onClick={() => setDailyCycle('G1')} className={`flex-1 py-1.5 text-[10px] font-black rounded-lg transition-all ${dailyCycle === 'G1' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>งวดที่ 1 (1-15)</button>
             <button onClick={() => setDailyCycle('G2')} className={`flex-1 py-1.5 text-[10px] font-black rounded-lg transition-all ${dailyCycle === 'G2' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>งวดที่ 2 (16-สิ้นเดือน)</button>
          </div>
        )}
      </div>

      <div className="p-4 bg-white border-b grid grid-cols-4 gap-2 text-center shadow-sm">
         <div className="bg-blue-50 p-2 rounded-2xl border border-blue-100">
            <p className="text-[8px] font-black text-blue-400 uppercase leading-none mb-1">ทำงานจริง</p>
            <p className="text-xs font-black text-blue-700 leading-none">{statistics.work.toFixed(1)} วัน</p>
         </div>
         <div className="bg-orange-50 p-2 rounded-2xl border border-orange-100">
            <p className="text-[8px] font-black text-orange-400 uppercase leading-none mb-1">OT รวม</p>
            <p className="text-xs font-black text-orange-700 leading-none">{statistics.ot} ชม.</p>
         </div>
         <div className="bg-emerald-50 p-2 rounded-2xl border border-emerald-100">
            <p className="text-[8px] font-black text-emerald-400 uppercase leading-none mb-1">นักขัตฤกษ์</p>
            <p className="text-xs font-black text-emerald-700 leading-none">{statistics.holidays} วัน</p>
         </div>
         <div className="bg-indigo-50 p-2 rounded-2xl border border-indigo-100">
            <p className="text-[8px] font-black text-indigo-400 uppercase leading-none mb-1">วันรับเงิน</p>
            <p className="text-xs font-black text-indigo-700 leading-none">{statistics.totalPaidDays.toFixed(1)} วัน</p>
         </div>
         <div className="bg-red-50 p-2 rounded-2xl border border-red-100">
            <p className="text-[8px] font-black text-red-400 uppercase leading-none mb-1">ลาป่วย</p>
            <p className="text-xs font-black text-red-700 leading-none">{statistics.sick.toFixed(1)} วัน</p>
         </div>
         <div className="bg-amber-50 p-2 rounded-2xl border border-amber-100">
            <p className="text-[8px] font-black text-amber-400 uppercase leading-none mb-1">ลากิจ</p>
            <p className="text-xs font-black text-amber-700 leading-none">{statistics.personal.toFixed(1)} วัน</p>
         </div>
         <div className="bg-teal-50 p-2 rounded-2xl border border-teal-100">
            <p className="text-[8px] font-black text-teal-400 uppercase leading-none mb-1">ลาพักร้อน</p>
            <p className="text-xs font-black text-teal-700 leading-none">{statistics.vacation.toFixed(1)} วัน</p>
         </div>
         <div className="bg-slate-100 p-2 rounded-2xl border border-slate-200">
            <p className="text-[8px] font-black text-slate-400 uppercase leading-none mb-1">ขาด/ลาไม่รับ</p>
            <p className="text-xs font-black text-slate-800 leading-none">{statistics.unpaid.toFixed(1)} วัน</p>
         </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-24 bg-white">
        <div className="bg-white rounded-3xl shadow-sm overflow-hidden border border-slate-200">
          <table className="w-full border-collapse text-[11px]">
            <thead className="bg-slate-50 text-[9px] font-bold text-center text-slate-400">
              <tr>
                <th className="border p-2">วันที่</th>
                <th className="border p-2" colSpan={2}>เวลาเข้า-ออก</th>
                <th className="border p-2">OT</th>
                <th className="border p-2 min-w-[120px]">รายละเอียดงาน / ใบลา</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {daysInPeriod.map(dateObj => {
                const data = getAttendanceForDate(dateObj);
                const displayDate = `${dateObj.getDate()}/${dateObj.getMonth() + 1}/${dateObj.getFullYear() + 543}`;
                const isPressingTime = pressingCell?.date === data.date && pressingCell?.type === 'TIME';
                const isPressingLeave = pressingCell?.date === data.date && pressingCell?.type === 'LEAVE';

                return (
                  <tr key={data.date} className={`${data.holiday ? 'bg-red-50' : data.isSunday ? 'bg-red-50/50' : 'bg-white'} border-b text-center h-16 transition-all select-none`}>
                    <td className="border px-1 text-[10px] font-bold text-slate-500">{dateObj.getDate()}</td>
                    
                    <td 
                        className={`border px-1 text-[12px] font-mono font-black transition-colors ${isPressingTime ? 'bg-blue-600 text-white' : 'text-slate-800'}`}
                        onMouseDown={() => handleLongPressStart(data.date, displayDate, 'TIME', !!data.record)}
                        onMouseUp={handleLongPressEnd}
                        onMouseLeave={handleLongPressEnd}
                        onTouchStart={() => handleLongPressStart(data.date, displayDate, 'TIME', !!data.record)}
                        onTouchEnd={handleLongPressEnd}
                    >
                      {data.record?.checkIn || '-'}
                    </td>
                    <td 
                        className={`border px-1 text-[12px] font-mono font-black transition-colors ${isPressingTime ? 'bg-blue-600 text-white' : 'text-slate-800'}`}
                        onMouseDown={() => handleLongPressStart(data.date, displayDate, 'TIME', !!data.record)}
                        onMouseUp={handleLongPressEnd}
                        onMouseLeave={handleLongPressEnd}
                        onTouchStart={() => handleLongPressStart(data.date, displayDate, 'TIME', !!data.record)}
                        onTouchEnd={handleLongPressEnd}
                    >
                      {data.record?.checkOut || '-'}
                    </td>

                    <td className="border px-1 text-[12px] font-black text-orange-600">{data.record?.otHours || '-'}</td>
                    
                    <td 
                        className={`border px-2 text-left transition-colors ${isPressingLeave ? 'bg-blue-600 text-white' : ''}`}
                        onMouseDown={() => handleLongPressStart(data.date, displayDate, 'LEAVE', !!data.leave || !!data.record?.note || !!data.holiday)}
                        onMouseUp={handleLongPressEnd}
                        onMouseLeave={handleLongPressEnd}
                        onTouchStart={() => handleLongPressStart(data.date, displayDate, 'LEAVE', !!data.leave || !!data.record?.note || !!data.holiday)}
                        onTouchEnd={handleLongPressEnd}
                    >
                      <div className="text-[10px] leading-tight py-1">
                        {data.holiday && <span className="text-red-700 font-black block mb-0.5">🚩 {data.holiday.name}</span>}
                        {data.leave && (
                          <p className={`font-bold italic ${isPressingLeave ? 'text-white' : 'text-blue-600'}`}>
                            {data.leave.type} <span className="text-[8px] font-normal">({data.leave.duration})</span>
                          </p>
                        )}
                        {data.record?.note && <p className={`line-clamp-2 ${isPressingLeave ? 'text-white/80' : 'text-slate-600'}`}>{data.record.note}</p>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-white w-full max-sm rounded-[3rem] shadow-2xl p-8 text-center border border-white">
            <div className="w-20 h-20 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl shadow-inner animate-bounce">🗑️</div>
            <h3 className="text-2xl font-black text-slate-800 mb-2 italic tracking-tighter">ลบข้อมูลรายวัน</h3>
            <p className="text-slate-500 text-sm font-bold px-4 leading-relaxed">
              ยืนยันการลบ <span className="text-rose-600 font-black underline italic">{confirmDelete.type === 'TIME' ? 'เวลาเข้างาน' : 'รายละเอียด/ใบลา'}</span> ของวันที่ <span className="text-slate-800 font-black">{confirmDelete.display}</span>?
            </p>
            <div className="flex flex-col gap-3 mt-8">
              <button onClick={handleDelete} className="w-full py-4 bg-rose-600 text-white rounded-2xl font-black text-lg shadow-xl shadow-rose-100 active:scale-95 transition-all">ลบทันที</button>
              <button onClick={() => setConfirmDelete(null)} className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-lg active:scale-95 transition-all">ยกเลิก</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceSummary;
