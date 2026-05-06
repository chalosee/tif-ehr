
import React, { useState, useMemo } from 'react';
import { TimeRecord, User, EmploymentType } from '../types';

interface DailyDiaryProps {
  user: User;
  records: TimeRecord[];
  onBack: () => void;
}

const DailyDiary: React.FC<DailyDiaryProps> = ({ user, records, onBack }) => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const isDaily = user.employmentType === EmploymentType.DAILY;

  const monthsTh = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

  // ฟังก์ชันคำนวณรายได้ต่อวัน (ใช้สำหรับการแสดงผลรายวันเฉพาะรายวัน)
  const calculateDailyIncome = (record: TimeRecord) => {
    if (!isDaily) return 0;
    
    // 1. วันทำงานจริง (0.5 หรือ 1.0 วัน)
    let workWeight = 0;
    if (record.checkIn && record.checkOut && record.checkIn !== '-' && record.checkOut !== '-') {
      const [inH, inM] = record.checkIn.split(':').map(Number);
      const [outH, outM] = record.checkOut.split(':').map(Number);
      const diffHours = (outH + outM / 60) - (inH + inM / 60);
      workWeight = (diffHours > 0 && diffHours <= 5) ? 0.5 : (diffHours > 5 ? 1.0 : 0);
    }
    
    // สมมติเรท 352 สำหรับคำนวณเบื้องต้น
    const workIncome = workWeight * 352; 

    // 2. OT (ชั่วโมงละ 44)
    const otIncome = (record.otHours || 0) * 44;

    // 3. ค่าเที่ยวพิเศษ
    const extra = record.extraIncome || { deliveryTrips: 0, coDeliveryTrips: 0, securityDuty: false };
    const extraIncome = (Number(extra.deliveryTrips || 0) * 150) + (Number(extra.coDeliveryTrips || 0) * 100) + (extra.securityDuty ? 500 : 0);

    return workIncome + otIncome + extraIncome;
  };

  const filteredRecords = useMemo(() => {
    return records
      .filter(r => {
        const d = new Date(r.date);
        return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [records, selectedMonth, selectedYear]);

  const totalMonthlyIncome = useMemo(() => {
    return filteredRecords.reduce((acc, curr) => acc + calculateDailyIncome(curr), 0);
  }, [filteredRecords]);

  return (
    <div className="flex flex-col h-full bg-slate-50 font-['Kanit']">
      <div className="p-4 bg-emerald-700 text-white flex items-center sticky top-0 z-20 shadow-lg">
        <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
        <h2 className="text-xl font-bold">ไดอารีผลงาน {isDaily && '& รายได้'}</h2>
      </div>

      {/* Month/Year Filter */}
      <div className="p-4 bg-white border-b shadow-sm flex gap-2">
         <select 
           value={selectedMonth} 
           onChange={e => setSelectedMonth(Number(e.target.value))} 
           className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black outline-none"
         >
           {monthsTh.map((m, i) => <option key={i} value={i}>{m}</option>)}
         </select>
         <select 
           value={selectedYear} 
           onChange={e => setSelectedYear(Number(e.target.value))} 
           className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black outline-none"
         >
           {years.map(y => <option key={y} value={y}>{y + 543}</option>)}
         </select>
      </div>

      <div className="flex-1 overflow-y-auto p-4 pb-24">
         {filteredRecords.length === 0 ? (
           <div className="text-center py-20 text-slate-300">
             <span className="text-6xl block mb-4">📖</span>
             <p className="font-bold">ไม่มีข้อมูลในเดือนนี้</p>
           </div>
         ) : (
           <div className="space-y-6">
              {isDaily && (
                <div className="bg-indigo-900 p-6 rounded-[2rem] text-white shadow-xl flex justify-between items-center">
                  <div>
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-70">รายได้รวมเดือนนี้</p>
                      <p className="text-3xl font-black">฿{totalMonthlyIncome.toLocaleString()}</p>
                  </div>
                  <span className="text-4xl opacity-20">💰</span>
                </div>
              )}

              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-2 italic">รายการบันทึกรายวัน</h3>
              
              {filteredRecords.map(record => {
                const income = calculateDailyIncome(record);
                return (
                  <div key={record.id} className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden animate-in slide-in-from-bottom duration-300">
                    <div className="bg-emerald-50 px-6 py-4 flex justify-between items-center border-b border-emerald-100/50">
                        <div>
                          <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">{record.shift}</p>
                          <p className="text-lg font-black text-slate-800">{record.date.split('-').reverse().join('/')}</p>
                        </div>
                        {isDaily && (
                          <div className="text-right">
                            <p className="text-[10px] font-black text-slate-400 uppercase">รายได้ประมาณการ</p>
                            <p className="text-2xl font-black text-emerald-700">฿{income.toLocaleString()}</p>
                          </div>
                        )}
                    </div>

                    <div className="p-6 space-y-4">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-2xl">⏰</div>
                          <div className="flex-1">
                              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">เวลาทำงาน</p>
                              <p className="text-base font-black text-slate-700">{record.checkIn} - {record.checkOut}</p>
                              {record.otHours > 0 && (
                                <p className="text-xs text-orange-600 font-bold">
                                  + โอที {record.otHours} ชั่วโมง {isDaily && `(฿${(record.otHours * 44).toLocaleString()})`}
                                </p>
                              )}
                          </div>
                        </div>

                        <div className="border-t border-slate-50 pt-4">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">รายได้พิเศษเพิ่มเติม</p>
                          <div className="grid grid-cols-2 gap-2">
                              {record.extraIncome && Number(record.extraIncome.deliveryTrips || 0) > 0 && (
                                <div className="bg-indigo-50 p-3 rounded-2xl border border-indigo-100 flex items-center gap-2">
                                  <span className="text-lg">🚚</span>
                                  <span className="text-xs font-black text-indigo-700">ส่งของ {record.extraIncome.deliveryTrips} เที่ยว {isDaily && `(฿${(record.extraIncome.deliveryTrips * 150).toLocaleString()})`}</span>
                                </div>
                              )}
                              {record.extraIncome && Number(record.extraIncome.coDeliveryTrips || 0) > 0 && (
                                <div className="bg-cyan-50 p-3 rounded-2xl border border-cyan-100 flex items-center gap-2">
                                  <span className="text-lg">🤝</span>
                                  <span className="text-xs font-black text-cyan-700">ไปกับรถ {record.extraIncome.coDeliveryTrips} เที่ยว {isDaily && `(฿${(record.extraIncome.coDeliveryTrips * 100).toLocaleString()})`}</span>
                                </div>
                              )}
                              {record.extraIncome && record.extraIncome.securityDuty && (
                                <div className="bg-red-50 p-3 rounded-2xl border border-red-100 flex items-center gap-2">
                                  <span className="text-lg">👮</span>
                                  <span className="text-xs font-black text-red-700">เฝ้ายาม รปภ. {isDaily && `(฿500)`}</span>
                                </div>
                              )}
                              {(!record.extraIncome || (Number(record.extraIncome.deliveryTrips || 0) === 0 && Number(record.extraIncome.coDeliveryTrips || 0) === 0 && !record.extraIncome.securityDuty)) && (
                                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center col-span-2">
                                  <span className="text-[10px] font-bold text-slate-400">ไม่มีรายได้พิเศษ</span>
                                </div>
                              )}
                          </div>
                        </div>

                        {record.note && (
                          <div className="p-3 bg-amber-50 rounded-xl border border-amber-100">
                            <p className="text-[10px] font-bold text-amber-600 uppercase mb-1">รายละเอียดงานที่ทำ</p>
                            <p className="text-xs text-amber-800 italic">"{record.note}"</p>
                          </div>
                        )}
                    </div>
                  </div>
                );
              })}
           </div>
         )}
      </div>
    </div>
  );
};

export default DailyDiary;
