
import React, { useState, useEffect } from 'react';
import { TimeRecord, RecordStatus, ShiftType, ExtraIncome, User, EmploymentType } from '../types';

interface TimeEntryProps {
  user: User;
  onSubmit: (record: Omit<TimeRecord, 'id' | 'status'>) => void;
  onUpdate: (id: string, updatedData: Partial<TimeRecord>) => void;
  userRecords: TimeRecord[];
  onBack: () => void;
}

const DAILY_WAGE = 352;
const OT_RATE = 44;

const TimeEntry: React.FC<TimeEntryProps> = ({ user, onSubmit, onUpdate, userRecords, onBack }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  
  // เก็บเวลาแยกเป็นชั่วโมงและนาทีเพื่อรองรับ 24h แท้ๆ
  const [inH, setInH] = useState('08');
  const [inM, setInM] = useState('00');
  const [outH, setOutH] = useState('17');
  const [outM, setOutM] = useState('00');
  
  const [shift, setShift] = useState<ShiftType>('กะเช้า');
  const [breakDuration, setBreakDuration] = useState<0 | 30 | 60>(60);
  const [otHours, setOtHours] = useState<number>(0);
  const [note, setNote] = useState('');

  const [extraIncome, setExtraIncome] = useState<ExtraIncome>({
    deliveryTrips: 0,
    coDeliveryTrips: 0,
    securityDuty: false
  });

  const [summary, setSummary] = useState({ 
    base: DAILY_WAGE, 
    ot: 0, 
    extra: 0,
    total: DAILY_WAGE 
  });

  const isDailyStaff = user.employmentType === EmploymentType.DAILY;

  const calculateIncome = () => {
    if (!isDailyStaff) return;
    const otPay = otHours * OT_RATE;
    const deliveryPay = extraIncome.deliveryTrips * 150;
    const coDeliveryPay = extraIncome.coDeliveryTrips * 100;
    const securityPay = extraIncome.securityDuty ? 500 : 0;
    const extraTotal = deliveryPay + coDeliveryPay + securityPay;
    const grandTotal = DAILY_WAGE + otPay + extraTotal;

    setSummary({
      base: DAILY_WAGE,
      ot: otPay,
      extra: extraTotal,
      total: grandTotal
    });
  };

  useEffect(() => {
    calculateIncome();
  }, [otHours, extraIncome, isDailyStaff]);

  const handleTimePreset = (time: string, label: ShiftType) => {
    const [h, m] = time.split(':');
    setInH(h);
    setInM(m);
    setShift(label);
    
    // คำนวณเวลาออกแบบกะ (ปกติ +9 ชม.)
    const hNum = parseInt(h);
    const newOutH = (hNum + 9) % 24;
    setOutH(String(newOutH).padStart(2, '0'));
    setOutM(m);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const checkIn = `${inH}:${inM}`;
    const checkOut = `${outH}:${outM}`;
    
    const payload = {
      userId: user.id,
      date,
      checkIn,
      checkOut,
      shift,
      breakDuration,
      totalHours: 8 + otHours,
      otHours,
      extraIncome,
      estimatedIncome: isDailyStaff ? summary.total : 0,
      note,
    };

    if (editingId) {
      onUpdate(editingId, payload);
      setEditingId(null);
    } else {
      onSubmit(payload);
    }
    
    setOtHours(0);
    setExtraIncome({ deliveryTrips: 0, coDeliveryTrips: 0, securityDuty: false });
    setNote('');
  };

  // สร้าง Array 00-23 และ 00-59
  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
  const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

  return (
    <div className="flex flex-col h-full bg-slate-50 font-['Kanit']">
      <div className="p-4 bg-orange-600 text-white flex items-center sticky top-0 z-50 shadow-lg">
        <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
        <h2 className="text-xl font-bold italic">ลงเวลางาน <span className="text-orange-200 text-sm">24H System</span></h2>
      </div>

      <div className="flex-1 overflow-y-auto pb-24">
        {isDailyStaff ? (
          <div className="p-6 bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-xl animate-in fade-in duration-500">
             <p className="text-xs font-bold opacity-80 uppercase tracking-widest mb-1 text-center">ประมาณการรายได้วันนี้</p>
             <h1 className="text-5xl font-black text-center mb-6 font-mono">฿{summary.total.toLocaleString()}</h1>
             <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                <div className="bg-white/10 p-2 rounded-xl border border-white/10">
                   <p className="opacity-70">พื้นฐาน</p>
                   <p className="font-black text-sm">352</p>
                </div>
                <div className="bg-white/10 p-2 rounded-xl border border-white/10">
                   <p className="opacity-70">OT</p>
                   <p className="font-black text-sm">+{summary.ot}</p>
                </div>
                <div className="bg-white/10 p-2 rounded-xl border border-white/10">
                   <p className="opacity-70">พิเศษ</p>
                   <p className="font-black text-sm">+{summary.extra}</p>
                </div>
             </div>
          </div>
        ) : (
          <div className="p-6 bg-slate-900 text-white shadow-xl flex items-center gap-4">
             <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center text-2xl shadow-lg border-2 border-indigo-400">👷</div>
             <div>
                <h1 className="text-xl font-black">{user.name}</h1>
                <p className="text-xs opacity-70 uppercase tracking-widest font-bold">พนักงานรายเดือน • {user.department}</p>
             </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-4 space-y-6">
          <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-6">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">เลือกเวลา (ระบบ 24 ชม.)</h3>
            
            <div className="grid grid-cols-3 gap-2">
              <button type="button" onClick={() => handleTimePreset('08:00', 'กะเช้า')} className={`py-4 rounded-2xl flex flex-col items-center justify-center border-2 transition-all ${inH === '08' && inM === '00' ? 'bg-orange-600 border-orange-600 text-white shadow-lg' : 'bg-slate-50 border-slate-50 text-slate-400'}`}>
                <span className="text-lg font-black font-mono">08:00</span>
                <span className="text-[10px] uppercase font-bold opacity-70">กะเช้า</span>
              </button>
              <button type="button" onClick={() => handleTimePreset('16:00', 'กะบ่าย')} className={`py-4 rounded-2xl flex flex-col items-center justify-center border-2 transition-all ${inH === '16' && inM === '00' ? 'bg-orange-600 border-orange-600 text-white shadow-lg' : 'bg-slate-50 border-slate-50 text-slate-400'}`}>
                <span className="text-lg font-black font-mono">16:00</span>
                <span className="text-[10px] uppercase font-bold opacity-70">กะบ่าย</span>
              </button>
              <button type="button" onClick={() => handleTimePreset('00:00', 'กะดึก')} className={`py-4 rounded-2xl flex flex-col items-center justify-center border-2 transition-all ${inH === '00' && inM === '00' ? 'bg-orange-600 border-orange-600 text-white shadow-lg' : 'bg-slate-50 border-slate-50 text-slate-400'}`}>
                <span className="text-lg font-black font-mono">00:00</span>
                <span className="text-[10px] uppercase font-bold opacity-70">กะดึก</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-6 pt-2">
               <div className="space-y-2">
                  <label className="block text-[10px] font-black text-orange-600 uppercase tracking-widest ml-1">เวลาเข้า (24H)</label>
                  <div className="flex gap-1 items-center">
                    <select value={inH} onChange={e => setInH(e.target.value)} className="flex-1 p-3 bg-slate-900 text-white rounded-xl text-lg font-black font-mono appearance-none text-center">
                      {hours.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                    <span className="font-bold text-slate-300">:</span>
                    <select value={inM} onChange={e => setInM(e.target.value)} className="flex-1 p-3 bg-slate-900 text-white rounded-xl text-lg font-black font-mono appearance-none text-center">
                      {minutes.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
               </div>
               <div className="space-y-2">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">เวลาออก (24H)</label>
                  <div className="flex gap-1 items-center">
                    <select value={outH} onChange={e => setOutH(e.target.value)} className="flex-1 p-3 bg-slate-100 text-slate-800 rounded-xl text-lg font-black font-mono appearance-none text-center border-none">
                      {hours.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                    <span className="font-bold text-slate-300">:</span>
                    <select value={outM} onChange={e => setOutM(e.target.value)} className="flex-1 p-3 bg-slate-100 text-slate-800 rounded-xl text-lg font-black font-mono appearance-none text-center border-none">
                      {minutes.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
               </div>
            </div>

            <div className="pt-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">วันที่ทำงาน</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full p-4 rounded-2xl bg-slate-50 border-none font-bold text-base" required />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">เวลาพัก</label>
              <div className="grid grid-cols-3 gap-2">
                {[0, 30, 60].map(b => (
                  <button key={b} type="button" onClick={() => setBreakDuration(b as any)} className={`py-3 rounded-xl text-xs font-black border-2 transition-all ${breakDuration === b ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-slate-50 border-slate-50 text-slate-400'}`}>
                    {b === 0 ? 'ไม่พัก' : b + ' นาที'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4">
             <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">รายละเอียดงาน</h3>
             <textarea 
               placeholder="ระบุสิ่งที่ทำวันนี้ เช่น ผลิตทองม้วนกะทิ 200 ถุง..." 
               value={note} 
               onChange={(e) => setNote(e.target.value)} 
               className="w-full p-4 rounded-3xl bg-slate-50 border-none text-sm font-medium focus:ring-2 focus:ring-orange-500 outline-none h-28 resize-none shadow-inner" 
             />
          </div>

          <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100">
             <div className="flex justify-between items-center mb-4">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">ชั่วโมงโอที (OT)</h3>
                <span className="text-2xl font-black text-orange-600 font-mono">{otHours} ชม.</span>
             </div>
             <input type="range" min="0" max="8" step="1" value={otHours} onChange={(e) => setOtHours(Number(e.target.value))} className="w-full h-3 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-orange-500 mb-4 shadow-inner" />
          </div>

          {/* รายได้พิเศษรายเที่ยว (ขับรถส่งของ / เดินทางไปกับรถ) */}
          {isDailyStaff && (
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">รายได้พิเศษรายเที่ยว</h3>
              <div className="space-y-3">
                 <ExtraIncomeItem 
                   icon="🚚" label="ขับรถส่งของ" price="150" 
                   count={extraIncome.deliveryTrips} 
                   onAdd={() => setExtraIncome({...extraIncome, deliveryTrips: extraIncome.deliveryTrips + 1})}
                   onSub={() => setExtraIncome({...extraIncome, deliveryTrips: Math.max(0, extraIncome.deliveryTrips - 1)})}
                 />
                 <ExtraIncomeItem 
                   icon="🤝" label="เดินทางไปกับรถ" price="100" 
                   count={extraIncome.coDeliveryTrips} 
                   onAdd={() => setExtraIncome({...extraIncome, coDeliveryTrips: extraIncome.coDeliveryTrips + 1})}
                   onSub={() => setExtraIncome({...extraIncome, coDeliveryTrips: Math.max(0, extraIncome.coDeliveryTrips - 1)})}
                 />
                 <div className="flex items-center justify-between p-4 bg-slate-50 rounded-3xl border border-slate-50 shadow-inner">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl bg-white w-10 h-10 flex items-center justify-center rounded-xl shadow-sm">👮</span>
                      <div>
                        <p className="text-sm font-black text-slate-800">เฝ้ายามแทน รปภ.</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">+500 บาท</p>
                      </div>
                    </div>
                    <input type="checkbox" checked={extraIncome.securityDuty} onChange={(e) => setExtraIncome({...extraIncome, securityDuty: e.target.checked})} className="w-8 h-8 rounded-xl text-orange-600 appearance-none border-2 border-slate-200 checked:bg-orange-600 transition-all cursor-pointer shadow-sm" />
                 </div>
              </div>
            </div>
          )}

          <button type="submit" className="w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black text-xl shadow-2xl shadow-slate-200 active:scale-95 transition-all">
            ยืนยันบันทึกเวลางาน
          </button>
        </form>
      </div>
    </div>
  );
};

const ExtraIncomeItem = ({ icon, label, price, count, onAdd, onSub }: any) => (
  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-3xl border border-slate-50 shadow-inner">
     <div className="flex items-center gap-3">
        <span className="text-2xl bg-white w-10 h-10 flex items-center justify-center rounded-xl shadow-sm">{icon}</span>
        <div>
           <p className="text-sm font-black text-slate-800">{label}</p>
           <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">+{price} บาท/เที่ยว</p>
        </div>
     </div>
     <div className="flex items-center gap-4 bg-white px-3 py-1.5 rounded-2xl shadow-sm">
        <button type="button" onClick={onSub} className="w-6 h-6 bg-slate-100 rounded-lg font-black text-slate-400 active:bg-rose-500 active:text-white transition-colors">-</button>
        <span className="text-lg font-black text-slate-800 w-4 text-center font-mono">{count}</span>
        <button type="button" onClick={onAdd} className="w-6 h-6 bg-orange-600 rounded-lg font-black text-white active:bg-orange-700 transition-colors">+</button>
     </div>
  </div>
);

export default TimeEntry;
