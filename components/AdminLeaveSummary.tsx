import React, { useState, useMemo } from 'react';
import { User, LeaveRecord, LeaveType, RecordStatus, LeaveDuration, Holiday } from '../types';

interface AdminLeaveSummaryProps {
  users: User[];
  leaveRecords: LeaveRecord[];
  holidays: Holiday[];
  onUpdateUser?: (user: User) => Promise<void>;
  onBack: () => void;
}

const AdminLeaveSummary: React.FC<AdminLeaveSummaryProps> = ({ users, leaveRecords, holidays, onUpdateUser, onBack }) => {
  const currentYear = new Date().getFullYear();
  const [startDate, setStartDate] = useState(`${currentYear}-01-01`);
  const [endDate, setEndDate] = useState(`${currentYear}-12-31`);
  
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editQuotas, setEditQuotas] = useState({ sick: 0, personal: 0, vacation: 0 });

  const calculateDays = (startStr: string, endStr: string) => {
    const start = new Date(startStr).getTime();
    const end = new Date(endStr).getTime();
    const filterStart = new Date(startDate).getTime();
    const filterEnd = new Date(endDate).getTime();

    if (isNaN(start) || isNaN(end)) return 0;

    // Calculate only the days that fall within the selected date range
    const actualStart = Math.max(start, filterStart);
    const actualEnd = Math.min(end, filterEnd);

    if (actualStart > actualEnd) return 0;

    let days = 0;
    let current = new Date(actualStart);
    const endObj = new Date(actualEnd);

    while (current <= endObj) {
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

  const isRecordInRange = (record: LeaveRecord) => {
    const recordStart = new Date(record.startDate).getTime();
    const recordEnd = new Date(record.endDate).getTime();
    const filterStart = new Date(startDate).getTime();
    const filterEnd = new Date(endDate).getTime();
    
    // Check if there is any overlap
    return recordStart <= filterEnd && recordEnd >= filterStart;
  };

  const summaryData = useMemo(() => {
    return users.map(user => {
      const userRecords = leaveRecords.filter(r => 
        r.userId === user.id && 
        r.status === RecordStatus.APPROVED &&
        isRecordInRange(r)
      );

      const calculateUsed = (type: LeaveType) => {
        return userRecords
          .filter(r => r.type === type)
          .reduce((acc, curr) => acc + getLeaveWeight(curr), 0);
      };

      // Calculate tenure for vacation quota
      let hasOneYearTenure = false;
      if (user.startDate) {
        const start = new Date(user.startDate);
        const now = new Date();
        const diffDays = Math.ceil(Math.abs(now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
        hasOneYearTenure = diffDays >= 365;
      }

      const vacationTotal = hasOneYearTenure ? (user.leaveQuotas?.vacation || 6) : 0;
      const vacationUsed = calculateUsed(LeaveType.VACATION);
      
      const personalTotal = user.leaveQuotas?.personal || 6;
      const personalUsed = calculateUsed(LeaveType.PERSONAL);
      
      const sickTotal = user.leaveQuotas?.sick || 30;
      const sickUsed = calculateUsed(LeaveType.SICK);
      
      const absentTotal = 30; // Default as per image
      const absentUsed = calculateUsed(LeaveType.ABSENT);

      return {
        id: user.id,
        name: user.name,
        baseQuotas: {
          sick: user.leaveQuotas?.sick || 30,
          personal: user.leaveQuotas?.personal || 6,
          vacation: user.leaveQuotas?.vacation || 6
        },
        vacation: { total: vacationTotal, used: vacationUsed, remaining: Math.max(0, vacationTotal - vacationUsed) },
        personal: { total: personalTotal, used: personalUsed, remaining: Math.max(0, personalTotal - personalUsed) },
        sick: { total: sickTotal, used: sickUsed, remaining: Math.max(0, sickTotal - sickUsed) },
        absent: { total: absentTotal, used: absentUsed, remaining: Math.max(0, absentTotal - absentUsed) }
      };
    });
  }, [users, leaveRecords, startDate, endDate]);

  const downloadCSV = () => {
    const headers = [
      'ลำดับ', 'รหัสพนักงาน', 'รายชื่อ',
      'ลาพักร้อน (จำนวน)', 'ลาพักร้อน (ใช้ไป)', 'ลาพักร้อน (คงเหลือ)',
      'ลากิจรับเงิน (จำนวน)', 'ลากิจรับเงิน (ใช้ไป)', 'ลากิจรับเงิน (คงเหลือ)',
      'ลาป่วย (จำนวน)', 'ลาป่วย (ใช้ไป)', 'ลาป่วย (คงเหลือ)',
      'ลาไม่รับเงิน (จำนวน)', 'ลาไม่รับเงิน (ใช้ไป)', 'ลาไม่รับเงิน (คงเหลือ)'
    ];

    const rows = summaryData.map((data, index) => [
      index + 1,
      data.id,
      data.name,
      data.vacation.total.toFixed(1), data.vacation.used.toFixed(1), data.vacation.remaining.toFixed(1),
      data.personal.total.toFixed(1), data.personal.used.toFixed(1), data.personal.remaining.toFixed(1),
      data.sick.total.toFixed(1), data.sick.used.toFixed(1), data.sick.remaining.toFixed(1),
      data.absent.total.toFixed(1), data.absent.used.toFixed(1), data.absent.remaining.toFixed(1)
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    // Add BOM for Excel UTF-8 support
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `leave_summary_${startDate}_to_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 font-['Kanit'] overflow-hidden">
      <div className="p-4 bg-cyan-600 text-white flex items-center justify-between shadow-md sticky top-0 z-20">
        <div className="flex items-center">
          <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
          <div>
            <h2 className="text-xl font-bold">สรุปสิทธิวันลา</h2>
            <p className="text-[10px] font-bold opacity-80 uppercase tracking-widest">Admin View</p>
          </div>
        </div>
        <button 
          onClick={downloadCSV}
          className="bg-white text-cyan-600 px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm hover:bg-cyan-50 active:scale-95 transition-all flex items-center gap-1"
        >
          <span>📥</span> ดาวน์โหลด CSV
        </button>
      </div>

      <div className="p-4 bg-white border-b border-slate-200 shadow-sm z-10">
        <div className="flex flex-col sm:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-slate-500 mb-1">ตั้งแต่วันที่</label>
            <input 
              type="date" 
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-slate-500 mb-1">ถึงวันที่</label>
            <input 
              type="date" 
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className="text-xs text-slate-700 bg-slate-100 uppercase border-b border-slate-200">
                <tr>
                  <th rowSpan={2} className="px-4 py-3 border-r border-slate-200 text-center">ลำดับ</th>
                  <th rowSpan={2} className="px-4 py-3 border-r border-slate-200">รหัสพนักงาน</th>
                  <th rowSpan={2} className="px-4 py-3 border-r border-slate-200">รายชื่อ</th>
                  <th colSpan={3} className="px-4 py-2 border-r border-b border-slate-200 text-center bg-green-50 text-green-700">ลาพักร้อน</th>
                  <th colSpan={3} className="px-4 py-2 border-r border-b border-slate-200 text-center bg-orange-50 text-orange-700">ลากิจรับเงิน</th>
                  <th colSpan={3} className="px-4 py-2 border-r border-b border-slate-200 text-center bg-red-50 text-red-700">ลาป่วย</th>
                  <th colSpan={3} className="px-4 py-2 border-r border-b border-slate-200 text-center bg-slate-50 text-slate-700">ลาไม่รับเงิน</th>
                  <th rowSpan={2} className="px-4 py-3 border-b border-slate-200 text-center">จัดการ</th>
                </tr>
                <tr>
                  {/* Vacation */}
                  <th className="px-2 py-2 border-r border-slate-200 text-center bg-green-50/50">จำนวน</th>
                  <th className="px-2 py-2 border-r border-slate-200 text-center bg-green-50/50">ใช้ไป</th>
                  <th className="px-2 py-2 border-r border-slate-200 text-center bg-green-50/50 font-bold text-green-600">คงเหลือ</th>
                  {/* Personal */}
                  <th className="px-2 py-2 border-r border-slate-200 text-center bg-orange-50/50">จำนวน</th>
                  <th className="px-2 py-2 border-r border-slate-200 text-center bg-orange-50/50">ใช้ไป</th>
                  <th className="px-2 py-2 border-r border-slate-200 text-center bg-orange-50/50 font-bold text-orange-600">คงเหลือ</th>
                  {/* Sick */}
                  <th className="px-2 py-2 border-r border-slate-200 text-center bg-red-50/50">จำนวน</th>
                  <th className="px-2 py-2 border-r border-slate-200 text-center bg-red-50/50">ใช้ไป</th>
                  <th className="px-2 py-2 border-r border-slate-200 text-center bg-red-50/50 font-bold text-red-600">คงเหลือ</th>
                  {/* Absent */}
                  <th className="px-2 py-2 border-r border-slate-200 text-center bg-slate-50/50">จำนวน</th>
                  <th className="px-2 py-2 border-r border-slate-200 text-center bg-slate-50/50">ใช้ไป</th>
                  <th className="px-2 py-2 border-r text-center bg-slate-50/50 font-bold text-slate-600">คงเหลือ</th>
                </tr>
              </thead>
              <tbody>
                {summaryData.map((row, index) => {
                  const isEditing = editingUserId === row.id;
                  return (
                  <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 border-r border-slate-200 text-center">{index + 1}</td>
                    <td className="px-4 py-3 border-r border-slate-200 font-mono text-xs">{row.id}</td>
                    <td className="px-4 py-3 border-r border-slate-200 font-medium">{row.name}</td>
                    
                    {/* Vacation */}
                    <td className="px-2 py-3 border-r border-slate-200 text-center">
                      {isEditing ? (
                        <input type="number" className="w-16 p-1 border rounded text-center" value={editQuotas.vacation} onChange={e => setEditQuotas({...editQuotas, vacation: Number(e.target.value)})} />
                      ) : row.vacation.total.toFixed(1)}
                    </td>
                    <td className="px-2 py-3 border-r border-slate-200 text-center">{row.vacation.used.toFixed(1)}</td>
                    <td className="px-2 py-3 border-r border-slate-200 text-center font-bold text-green-600 bg-green-50/30">
                      {isEditing ? Math.max(0, editQuotas.vacation - row.vacation.used).toFixed(1) : row.vacation.remaining.toFixed(1)}
                    </td>
                    
                    {/* Personal */}
                    <td className="px-2 py-3 border-r border-slate-200 text-center">
                      {isEditing ? (
                        <input type="number" className="w-16 p-1 border rounded text-center" value={editQuotas.personal} onChange={e => setEditQuotas({...editQuotas, personal: Number(e.target.value)})} />
                      ) : row.personal.total.toFixed(1)}
                    </td>
                    <td className="px-2 py-3 border-r border-slate-200 text-center">{row.personal.used.toFixed(1)}</td>
                    <td className="px-2 py-3 border-r border-slate-200 text-center font-bold text-orange-600 bg-orange-50/30">
                      {isEditing ? Math.max(0, editQuotas.personal - row.personal.used).toFixed(1) : row.personal.remaining.toFixed(1)}
                    </td>
                    
                    {/* Sick */}
                    <td className="px-2 py-3 border-r border-slate-200 text-center">
                      {isEditing ? (
                        <input type="number" className="w-16 p-1 border rounded text-center" value={editQuotas.sick} onChange={e => setEditQuotas({...editQuotas, sick: Number(e.target.value)})} />
                      ) : row.sick.total.toFixed(1)}
                    </td>
                    <td className="px-2 py-3 border-r border-slate-200 text-center">{row.sick.used.toFixed(1)}</td>
                    <td className="px-2 py-3 border-r border-slate-200 text-center font-bold text-red-600 bg-red-50/30">
                      {isEditing ? Math.max(0, editQuotas.sick - row.sick.used).toFixed(1) : row.sick.remaining.toFixed(1)}
                    </td>
                    
                    {/* Absent */}
                    <td className="px-2 py-3 border-r border-slate-200 text-center">{row.absent.total.toFixed(1)}</td>
                    <td className="px-2 py-3 border-r border-slate-200 text-center">{row.absent.used.toFixed(1)}</td>
                    <td className="px-2 py-3 border-r text-center font-bold text-slate-600 bg-slate-50/30">{row.absent.remaining.toFixed(1)}</td>

                    {/* Action */}
                    <td className="px-4 py-3 text-center">
                      {isEditing ? (
                        <div className="flex items-center justify-center gap-2">
                          <button 
                            onClick={async () => {
                              const userToUpdate = users.find(u => u.id === row.id);
                              if (userToUpdate && onUpdateUser) {
                                await onUpdateUser({
                                  ...userToUpdate,
                                  leaveQuotas: {
                                    sick: editQuotas.sick,
                                    personal: editQuotas.personal,
                                    vacation: editQuotas.vacation
                                  }
                                });
                              }
                              setEditingUserId(null);
                            }}
                            className="bg-green-500 text-white px-2 py-1 rounded text-xs font-bold hover:bg-green-600"
                          >
                            บันทึก
                          </button>
                          <button 
                            onClick={() => setEditingUserId(null)}
                            className="bg-slate-200 text-slate-700 px-2 py-1 rounded text-xs font-bold hover:bg-slate-300"
                          >
                            ยกเลิก
                          </button>
                        </div>
                      ) : (
                        <button 
                          onClick={() => {
                            setEditingUserId(row.id);
                            setEditQuotas({ sick: row.baseQuotas.sick, personal: row.baseQuotas.personal, vacation: row.baseQuotas.vacation });
                          }}
                          className="text-blue-600 hover:text-blue-800 text-xs font-bold underline"
                        >
                          แก้ไขสิทธิ
                        </button>
                      )}
                    </td>
                  </tr>
                )})}
                {summaryData.length === 0 && (
                  <tr>
                    <td colSpan={16} className="px-4 py-8 text-center text-slate-500">
                      ไม่พบข้อมูลพนักงาน
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLeaveSummary;
