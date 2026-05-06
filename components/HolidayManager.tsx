
import React, { useState } from 'react';
import { Holiday } from '../types';

interface HolidayManagerProps {
  holidays: Holiday[];
  isAdmin: boolean;
  onAdd: (holiday: Omit<Holiday, 'id'>) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
}

const HolidayManager: React.FC<HolidayManagerProps> = ({ holidays, isAdmin, onAdd, onDelete, onBack }) => {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [title, setTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !date) return;
    onAdd({
      date,
      name: title
    });
    setTitle('');
  };

  const handleDeleteClick = (id: string) => {
    setConfirmDeleteId(id);
  };

  const confirmDelete = () => {
    if (confirmDeleteId) {
      onDelete(confirmDeleteId);
      setConfirmDeleteId(null);
    }
  };

  const sortedHolidays = [...holidays].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <div className="flex flex-col h-full bg-slate-50 font-['Kanit'] overflow-hidden relative">
      <div className="p-4 bg-rose-600 text-white flex items-center sticky top-0 z-50 shadow-md">
        <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
        <div className="flex-1">
          <h2 className="text-xl font-bold italic tracking-tighter uppercase">Public <span className="text-rose-200">Holidays</span></h2>
          <p className="text-[10px] font-bold opacity-70 tracking-widest uppercase mt-1">จัดการวันหยุดนักขัตฤกษ์</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-20">
        {isAdmin && (
          <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-rose-100 animate-in fade-in slide-in-from-top duration-500">
             <h3 className="text-xs font-black text-rose-600 uppercase tracking-widest mb-4 flex items-center gap-2">🚩 เพิ่มวันหยุดนักขัตฤกษ์</h3>
             <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1 block">วันที่หยุด</label>
                  <input 
                    type="date" 
                    value={date} 
                    onChange={e => setDate(e.target.value)} 
                    className="w-full p-3 bg-slate-50 rounded-2xl border-none text-sm font-bold focus:ring-2 focus:ring-rose-500 outline-none" 
                    required 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1 block">ชื่อวันหยุด</label>
                  <input 
                    type="text" 
                    placeholder="เช่น วันสงกรานต์" 
                    value={title} 
                    onChange={e => setTitle(e.target.value)} 
                    className="w-full p-3 bg-slate-50 rounded-2xl border-none text-sm font-bold focus:ring-2 focus:ring-rose-500 outline-none shadow-inner" 
                    required 
                  />
                </div>
                <button type="submit" className="w-full py-4 bg-rose-600 text-white rounded-2xl font-black text-base shadow-xl shadow-rose-100 active:scale-95 transition-all">
                  เพิ่มวันหยุดในระบบ
                </button>
             </form>
          </div>
        )}

        <div className="space-y-3">
           <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-2 italic">รายการวันหยุดทั้งหมด</h3>
           {sortedHolidays.length === 0 ? (
             <div className="py-12 text-center text-slate-300 border-2 border-dashed border-slate-100 rounded-[2.5rem] bg-white">
                <span className="text-4xl block mb-2 opacity-30">🗓️</span>
                <p className="font-bold text-xs uppercase tracking-widest">ยังไม่มีข้อมูลวันหยุด</p>
             </div>
           ) : (
             sortedHolidays.map(h => (
               <div key={h.id} className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100 flex justify-between items-center group animate-in slide-in-from-bottom duration-300">
                  <div className="flex items-center gap-4">
                     <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex flex-col items-center justify-center font-black">
                        <span className="text-[8px] uppercase tracking-tighter leading-none">{new Date(h.date).toLocaleDateString('th-TH', { month: 'short' })}</span>
                        <span className="text-lg leading-tight">{new Date(h.date).getDate()}</span>
                     </div>
                     <div>
                        <p className="text-sm font-black text-slate-800 leading-tight">{h.name}</p>
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{new Date(h.date).getFullYear() + 543}</p>
                        {isAdmin && <p className="text-[8px] text-slate-300 font-mono mt-0.5">ID: {h.id}</p>}
                     </div>
                  </div>
                  {isAdmin && (
                    <button 
                      onClick={() => handleDeleteClick(h.id)} 
                      className="w-10 h-10 bg-slate-50 text-slate-300 rounded-xl hover:bg-rose-50 hover:text-rose-600 transition-all active:scale-90 flex items-center justify-center"
                    >
                      🗑️
                    </button>
                  )}
               </div>
             ))
           )}
        </div>
      </div>

      {/* Custom Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-sm rounded-[3rem] shadow-2xl p-8 text-center border border-white animate-in zoom-in duration-300">
            <div className="w-20 h-20 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl shadow-inner animate-bounce">🗑️</div>
            <h3 className="text-2xl font-black text-slate-800 mb-2 italic tracking-tighter">ลบวันหยุด?</h3>
            <p className="text-slate-500 text-sm font-bold px-4 leading-relaxed mb-8">
              คุณต้องการลบข้อมูลวันหยุดนักขัตฤกษ์รายการนี้ออกจากระบบใช่หรือไม่? ข้อมูลนี้จะมีผลต่อการคำนวณเงินใน Payroll
            </p>
            <div className="flex flex-col gap-3">
              <button 
                onClick={confirmDelete} 
                className="w-full py-4 bg-rose-600 text-white rounded-2xl font-black text-lg shadow-xl shadow-rose-100 active:scale-95 transition-all"
              >
                ยืนยันการลบทันที
              </button>
              <button 
                onClick={() => setConfirmDeleteId(null)} 
                className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-lg active:scale-95 transition-all"
              >
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}
      
      <div className="p-4 bg-slate-100 border-t border-slate-200 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
         * วันหยุดนักขัตฤกษ์จะถูกนำไปคำนวณเงินใน Payroll อัตโนมัติ *
      </div>
    </div>
  );
};

export default HolidayManager;
