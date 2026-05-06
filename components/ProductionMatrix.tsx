
import React, { useMemo, useState } from 'react';
import { ProductionRecord, ProductionTeam, OutputType } from '../types';

interface ProductionMatrixProps {
  records: ProductionRecord[];
  onBack: () => void;
}

const MONTHS_TH = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];

const TEAMS: ProductionTeam[] = [
  'ทองม้วน', 'ข้าวถาด', 'ขนมหวาน', 'อาหารเด็ก', 'ซุปไก่อาหารเด็ก', 'ซุปผักอาหารเด็ก', 'เครื่องดื่ม', 'ซุปไก่', 'น้ำผัดไทย', 'อื่น ๆ'
];

const ProductionMatrix: React.FC<ProductionMatrixProps> = ({ records, onBack }) => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [cycle, setCycle] = useState<'G1' | 'G2'>('G1');

  const yearOptions = useMemo(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, i) => current - 2 + i);
  }, []);

  const daysInRange = useMemo(() => {
    const lastDayOfMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const start = cycle === 'G1' ? 1 : 16;
    const end = cycle === 'G1' ? 15 : lastDayOfMonth;
    
    const days = [];
    for (let i = start; i <= end; i++) {
      const d = new Date(selectedYear, selectedMonth, i);
      const day = d.getDate();
      const month = d.getMonth() + 1;
      const year = d.getFullYear();
      days.push({
        dayNum: i,
        dateStr: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      });
    }
    return days;
  }, [selectedMonth, selectedYear, cycle]);

  const getMatrixData = (type: OutputType) => {
    const matrix: Record<string, Record<string, number>> = {};
    TEAMS.forEach(team => {
      matrix[team] = {};
      daysInRange.forEach(d => { matrix[team][d.dateStr] = 0; });
    });

    records.forEach(rec => {
      const recDate = rec.date.split('T')[0];
      if (matrix[rec.team]) {
        rec.items.forEach(item => {
          if (item.type === type && matrix[rec.team][recDate] !== undefined) {
            matrix[rec.team][recDate] += item.quantity;
          }
        });
      }
    });
    return matrix;
  };

  const wipMatrix = useMemo(() => getMatrixData('WIP'), [records, daysInRange]);
  const fgMatrix = useMemo(() => getMatrixData('FG'), [records, daysInRange]);

  const handleDownloadCSV = () => {
    let csv = `รายงานผลผลิตประจำเดือน ${MONTHS_TH[selectedMonth]} ${selectedYear + 543} (${cycle === 'G1' ? '1-15' : '16-สิ้นเดือน'})\n\n`;
    
    // WIP Header
    csv += "งาน WIP (กก.)," + daysInRange.map(d => d.dayNum).join(",") + ",รวม\n";
    TEAMS.forEach(team => {
      const row = daysInRange.map(d => wipMatrix[team][d.dateStr] || 0);
      const total = row.reduce((a, b) => a + b, 0);
      csv += `${team},${row.join(",")},${total}\n`;
    });
    const wipDailyTotals = daysInRange.map(d => TEAMS.reduce((s, t) => s + (wipMatrix[t][d.dateStr] || 0), 0));
    csv += `TOTAL WIP,${wipDailyTotals.join(",")},${wipDailyTotals.reduce((a, b) => a + b, 0)}\n\n`;

    // FG Header
    csv += "งาน FG (ชิ้น/ถุง/กล่อง)," + daysInRange.map(d => d.dayNum).join(",") + ",รวม\n";
    TEAMS.forEach(team => {
      const row = daysInRange.map(d => fgMatrix[team][d.dateStr] || 0);
      const total = row.reduce((a, b) => a + b, 0);
      csv += `${team},${row.join(",")},${total}\n`;
    });
    const fgDailyTotals = daysInRange.map(d => TEAMS.reduce((s, t) => s + (fgMatrix[t][d.dateStr] || 0), 0));
    csv += `TOTAL FG,${fgDailyTotals.join(",")},${fgDailyTotals.reduce((a, b) => a + b, 0)}\n`;

    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Production_Report_${selectedYear + 543}_${selectedMonth + 1}_${cycle}.csv`);
    link.click();
  };

  const wipDailyTotals = daysInRange.map(d => TEAMS.reduce((sum, team) => sum + (wipMatrix[team][d.dateStr] || 0), 0));
  const fgDailyTotals = daysInRange.map(d => TEAMS.reduce((sum, team) => sum + (fgMatrix[team][d.dateStr] || 0), 0));

  return (
    <div className="flex flex-col h-full bg-white font-['Kanit'] overflow-hidden">
      <div className="p-4 bg-[#0a2647] text-white flex items-center sticky top-0 z-50 shadow-md">
        <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
        <div className="flex-1">
          <h2 className="text-xl font-black italic tracking-tighter uppercase leading-none">Matrix <span className="text-blue-400">Report</span></h2>
          <p className="text-[9px] font-bold opacity-60 uppercase tracking-widest mt-1">{MONTHS_TH[selectedMonth]} {selectedYear + 543}</p>
        </div>
        <button onClick={handleDownloadCSV} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-[10px] font-black shadow-md active:scale-95 transition-all flex items-center gap-1">
           📥 CSV
        </button>
      </div>

      <div className="p-4 bg-slate-50 border-b shadow-sm flex gap-2">
         <select value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))} className="flex-1 p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-black outline-none">
           {MONTHS_TH.map((m, i) => <option key={i} value={i}>{m}</option>)}
         </select>
         <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} className="flex-1 p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-black outline-none">
           {yearOptions.map(y => <option key={y} value={y}>{y + 543}</option>)}
         </select>
         <select value={cycle} onChange={e => setCycle(e.target.value as any)} className="flex-1 p-2.5 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-xl text-xs font-black outline-none">
           <option value="G1">วันที่ 1-15</option>
           <option value="G2">วันที่ 16-สิ้นเดือน</option>
         </select>
      </div>

      <div className="flex-1 overflow-auto bg-slate-100 p-2 sm:p-4">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden min-w-[800px]">
          <table className="w-full text-center border-collapse text-[11px]">
            <thead>
              <tr className="bg-slate-800 text-white font-bold uppercase">
                <th className="p-3 border-r border-slate-700 sticky left-0 bg-slate-800 z-30 min-w-[140px] text-left">รายการ/วันที่</th>
                {daysInRange.map(d => (
                  <th key={d.dayNum} className="p-3 border-r border-slate-700 min-w-[45px]">{d.dayNum}</th>
                ))}
                <th className="p-3 bg-indigo-700 min-w-[70px]">รวม</th>
              </tr>
            </thead>
            <tbody>
              {/* SECTION: WIP */}
              <tr className="bg-amber-100 text-amber-900 font-black">
                <td className="p-2 border-r border-amber-200 text-left sticky left-0 bg-amber-100 z-20" colSpan={daysInRange.length + 2}>
                  📦 งาน WIP (กิโลกรัม / ถาด)
                </td>
              </tr>
              {TEAMS.map(team => {
                const rowTotal = daysInRange.reduce((sum, d) => sum + (wipMatrix[team][d.dateStr] || 0), 0);
                return (
                  <tr key={`wip-${team}`} className="hover:bg-slate-50 border-b">
                    <td className="p-2 border-r text-left font-bold text-slate-700 sticky left-0 bg-white z-10 whitespace-nowrap shadow-[2px_0_5px_rgba(0,0,0,0.02)]">{team}</td>
                    {daysInRange.map(d => {
                      const val = wipMatrix[team][d.dateStr] || 0;
                      return (
                        <td key={d.dayNum} className={`p-2 border-r font-mono ${val > 0 ? 'font-bold text-blue-600 bg-blue-50/30' : 'text-slate-300'}`}>
                          {val > 0 ? val.toLocaleString() : '0'}
                        </td>
                      );
                    })}
                    <td className="p-2 bg-slate-50 font-black text-slate-900">{rowTotal.toLocaleString()}</td>
                  </tr>
                );
              })}
              <tr className="bg-slate-900 text-white font-black">
                <td className="p-2 border-r border-slate-800 text-left sticky left-0 bg-slate-900 z-20 uppercase italic text-[10px]">TOTAL WIP</td>
                {wipDailyTotals.map((total, i) => (
                  <td key={i} className="p-2 border-r border-slate-800 font-mono">{total.toLocaleString()}</td>
                ))}
                <td className="p-2 bg-indigo-600">{wipDailyTotals.reduce((a, b) => a + b, 0).toLocaleString()}</td>
              </tr>

              {/* Spacer row */}
              <tr className="h-6 bg-slate-100"><td colSpan={daysInRange.length + 2}></td></tr>

              {/* SECTION: FG */}
              <tr className="bg-emerald-100 text-emerald-900 font-black">
                <td className="p-2 border-r border-emerald-200 text-left sticky left-0 bg-emerald-100 z-20" colSpan={daysInRange.length + 2}>
                  ✅ งาน FG (ชิ้น / ถุง / กล่อง / ขวด)
                </td>
              </tr>
              {TEAMS.map(team => {
                const rowTotal = daysInRange.reduce((sum, d) => sum + (fgMatrix[team][d.dateStr] || 0), 0);
                return (
                  <tr key={`fg-${team}`} className="hover:bg-slate-50 border-b">
                    <td className="p-2 border-r text-left font-bold text-slate-700 sticky left-0 bg-white z-10 whitespace-nowrap shadow-[2px_0_5px_rgba(0,0,0,0.02)]">{team}</td>
                    {daysInRange.map(d => {
                      const val = fgMatrix[team][d.dateStr] || 0;
                      return (
                        <td key={d.dayNum} className={`p-2 border-r font-mono ${val > 0 ? 'font-bold text-emerald-600 bg-emerald-50/30' : 'text-slate-300'}`}>
                          {val > 0 ? val.toLocaleString() : '0'}
                        </td>
                      );
                    })}
                    <td className="p-2 bg-slate-50 font-black text-slate-900">{rowTotal.toLocaleString()}</td>
                  </tr>
                );
              })}
              <tr className="bg-slate-900 text-white font-black">
                <td className="p-2 border-r border-slate-800 text-left sticky left-0 bg-slate-900 z-20 uppercase italic text-[10px]">TOTAL FG</td>
                {fgDailyTotals.map((total, i) => (
                  <td key={i} className="p-2 border-r border-slate-800 font-mono">{total.toLocaleString()}</td>
                ))}
                <td className="p-2 bg-indigo-600">{fgDailyTotals.reduce((a, b) => a + b, 0).toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>
        
        <div className="mt-8 p-6 text-center text-slate-400">
           <p className="text-[10px] font-black uppercase tracking-[0.3em]">End of Production Matrix Report</p>
           <p className="text-[9px] mt-1 italic">ข้อมูลดึงโดยตรงจาก Production Records ในระบบ</p>
        </div>
      </div>
    </div>
  );
};

export default ProductionMatrix;
