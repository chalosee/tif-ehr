
import React, { useMemo, useState } from 'react';
import { ProductionPlan, ProductionRecord, ProductionTeam } from '../types';

interface ProductionDashboardProps {
  plans: ProductionPlan[];
  records: ProductionRecord[];
  onNavigateMatrix: () => void;
  onBack: () => void;
}

const TEAMS: ProductionTeam[] = [
  'ทองม้วน', 'ข้าวถาด', 'ขนมหวาน', 'อาหารเด็ก', 'ซุปไก่อาหารเด็ก', 'ซุปผักอาหารเด็ก', 'เครื่องดื่ม', 'ซุปไก่', 'น้ำผัดไทย', 'อื่น ๆ'
];

const ProductionDashboard: React.FC<ProductionDashboardProps> = ({ plans, records, onNavigateMatrix, onBack }) => {
  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
  const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];

  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(lastDayOfMonth);
  const [searchQuery, setSearchQuery] = useState('');

  // กรองแผนงาน
  const filteredPlans = useMemo(() => {
    return plans.filter(plan => {
      const planDate = plan.date.split('T')[0];
      const isInRange = planDate >= startDate && planDate <= endDate;
      const matchesSearch = 
        plan.productName.toLowerCase().includes(searchQuery.toLowerCase()) || 
        plan.orderName.toLowerCase().includes(searchQuery.toLowerCase());
      
      return isInRange && matchesSearch;
    });
  }, [plans, startDate, endDate, searchQuery]);

  // กรองบันทึกการผลิต
  const filteredRecordsInRange = useMemo(() => {
    return records.filter(rec => {
      const recDate = rec.date.split('T')[0];
      return recDate >= startDate && recDate <= endDate;
    });
  }, [records, startDate, endDate]);

  // สถิติรายทีมสำหรับกราฟ
  const teamStats = useMemo(() => {
    return TEAMS.map(team => {
      let totalWip = 0;
      let totalFg = 0;
      filteredRecordsInRange.forEach(rec => {
        if (rec.team === team) {
          rec.items.forEach(item => {
            const matchesSearch = searchQuery === '' || 
              item.productType.toLowerCase().includes(searchQuery.toLowerCase()) || 
              item.orderName.toLowerCase().includes(searchQuery.toLowerCase());
            
            if (matchesSearch) {
              if (item.type === 'WIP') totalWip += item.quantity;
              else totalFg += item.quantity;
            }
          });
        }
      });
      return { team, totalWip, totalFg };
    });
  }, [filteredRecordsInRange, searchQuery]);

  const maxVal = Math.max(...teamStats.map(s => Math.max(s.totalWip, s.totalFg)), 1);

  // ตรวจสอบ Progress ออร์เดอร์
  const orderTracking = useMemo(() => {
    return filteredPlans.map(plan => {
      const matchingOutput = filteredRecordsInRange.reduce((sum, rec) => {
        const itemSum = rec.items
          .filter(item => item.productType === plan.productName || item.orderName === plan.orderName)
          .reduce((s, i) => s + i.quantity, 0);
        return sum + itemSum;
      }, 0);

      const progress = Math.min(100, Math.round((matchingOutput / plan.quantity) * 100));
      return { ...plan, actual: matchingOutput, progress };
    });
  }, [filteredPlans, filteredRecordsInRange]);

  return (
    <div className="flex flex-col h-full bg-slate-50 font-['Kanit']">
      <div className="p-4 bg-indigo-900 text-white flex items-center sticky top-0 z-20 shadow-lg">
        <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
        <div className="flex-1">
          <h2 className="text-xl font-bold italic tracking-tighter uppercase">PRODUCTION <span className="text-blue-400">ANALYTICS</span></h2>
          <p className="text-[10px] font-bold opacity-70 tracking-widest uppercase">สรุปผลผลิตและสถานะออร์เดอร์</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-20">
        {/* Shortcut to Matrix Report */}
        <button 
          onClick={onNavigateMatrix}
          className="w-full p-6 bg-gradient-to-r from-blue-700 to-indigo-800 text-white rounded-[2rem] shadow-xl shadow-blue-100 flex items-center justify-between group active:scale-95 transition-all"
        >
          <div className="text-left">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-70">New Feature</p>
            <h3 className="text-xl font-black italic tracking-tighter uppercase leading-none mt-1">Matrix Monthly Report</h3>
            <p className="text-[10px] mt-1 font-bold">ตารางสรุปผลผลิตแยกทีมรายเดือน (Excel Style)</p>
          </div>
          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">📊</div>
        </button>

        <div className="bg-white p-5 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4 animate-in fade-in slide-in-from-top duration-500">
           <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1 block">วันที่เริ่ม</label>
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full p-3 bg-slate-50 rounded-2xl border-none text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1 block">วันที่สิ้นสุด</label>
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full p-3 bg-slate-50 rounded-2xl border-none text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
           </div>
           <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg">🔍</span>
              <input type="text" placeholder="ค้นหาชื่อสินค้า หรือ เลขออร์เดอร์..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-12 pr-4 py-4 bg-slate-50 rounded-2xl border-none text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none shadow-inner" />
           </div>
        </div>

        <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">📈 สถิติผลผลิตรวมแยกทีม</h3>
          </div>
          <div className="space-y-4">
             {teamStats.filter(s => s.totalWip > 0 || s.totalFg > 0).length === 0 ? (
               <div className="text-center py-10 text-slate-300 italic text-sm">ไม่พบข้อมูลการผลิตในช่วงเวลา/คำค้นหานี้</div>
             ) : (
               teamStats.filter(s => s.totalWip > 0 || s.totalFg > 0).map(stat => (
                 <div key={stat.team} className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold text-slate-500">
                       <span className="text-slate-700">{stat.team}</span>
                       <div className="flex gap-2">
                          <span className="text-amber-600">WIP: {stat.totalWip.toLocaleString()}</span>
                          <span className="text-blue-600">FG: {stat.totalFg.toLocaleString()}</span>
                       </div>
                    </div>
                    <div className="h-3 w-full bg-slate-100 rounded-full flex overflow-hidden shadow-inner">
                       <div style={{ width: `${(stat.totalWip / maxVal) * 100}%` }} className="h-full bg-amber-400 transition-all duration-1000"></div>
                       <div style={{ width: `${(stat.totalFg / maxVal) * 100}%` }} className="h-full bg-blue-500 transition-all duration-1000 border-l border-white/20"></div>
                    </div>
                 </div>
               ))
             )}
          </div>
        </div>

        <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden flex flex-col">
          <div className="bg-slate-50 px-6 py-4 flex justify-between items-center border-b border-slate-100">
             <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">📋 สถานะออร์เดอร์ (Delivery Progress)</h3>
          </div>
          <div className="overflow-x-auto">
             <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-400 uppercase font-bold border-b">
                   <tr>
                      <th className="px-4 py-3">ออร์เดอร์</th>
                      <th className="px-4 py-3 text-center">แผน / จริง</th>
                      <th className="px-4 py-3 text-right">Progress</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                   {orderTracking.length === 0 ? (
                      <tr><td colSpan={3} className="px-4 py-12 text-center text-slate-300 italic">ไม่พบออร์เดอร์</td></tr>
                   ) : (
                      orderTracking.map(track => (
                         <tr key={track.id} className="hover:bg-slate-50">
                            <td className="px-4 py-4">
                               <p className="font-black text-slate-800">{track.productName}</p>
                               <p className="text-[9px] text-slate-400 uppercase tracking-tighter">{track.orderName} ({track.team})</p>
                            </td>
                            <td className="px-4 py-4 text-center">
                               <p className="font-bold text-slate-700">{track.actual.toLocaleString()}</p>
                               <p className="text-[9px] text-slate-400">/ {track.quantity.toLocaleString()}</p>
                            </td>
                            <td className="px-4 py-4 text-right">
                               <div className="flex flex-col items-end gap-1">
                                  <span className={`text-[10px] font-black ${track.progress >= 100 ? 'text-emerald-600' : 'text-indigo-600'}`}>{track.progress}%</span>
                                  <div className="w-16 h-1 bg-slate-100 rounded-full overflow-hidden">
                                     <div className={`h-full ${track.progress >= 100 ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${track.progress}%` }}></div>
                                  </div>
                               </div>
                            </td>
                         </tr>
                      ))
                   )}
                </tbody>
             </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductionDashboard;
