
import React, { useState, useMemo } from 'react';
import { ProductionPlan, ProductionRecord, ProductionItem, User, UserRole, ProductionTeam, OutputType, Holiday, TimeRecord, EmploymentType } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface ProductionCombinedProps {
  user: User;
  allUsers: User[];
  timeRecords: TimeRecord[];
  plans: ProductionPlan[];
  records: ProductionRecord[];
  holidays: Holiday[];
  onSaveOutput: (record: Omit<ProductionRecord, 'id' | 'isClosed'> & { id?: string }) => Promise<boolean>;
  onSavePlan: (plan: Omit<ProductionPlan, 'id'> & { id?: string }) => Promise<boolean>;
  onDeletePlan: (id: string) => Promise<boolean>;
  onDeleteRecord: (id: string) => Promise<boolean>;
  onBack: () => void;
}

const MONTHS_TH = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];

const TEAMS: ProductionTeam[] = [
  'ทองม้วน', 'ข้าวถาด', 'ขนมหวาน', 'อาหารเด็ก', 'ซุปไก่อาหารเด็ก', 'ซุปผักอาหารเด็ก', 'เครื่องดื่ม', 'ซุปไก่', 'น้ำผัดไทย', 'อื่น ๆ'
];

const UNITS = ['กก.', 'ชิ้น', 'ถาด', 'กล่อง', 'ขวด', 'ถุง'];

type ModalType = 'DELETE_PLAN' | 'DELETE_RECORD' | 'STATUS_SUCCESS' | 'STATUS_ERROR' | null;

const ProductionCombined: React.FC<ProductionCombinedProps> = ({ user, allUsers, timeRecords, plans, records, holidays, onSaveOutput, onSavePlan, onDeletePlan, onDeleteRecord, onBack }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  
  const [showOutputForm, setShowOutputForm] = useState(false);
  const [showPlanForm, setShowPlanForm] = useState(false);
  
  // Custom Modals State
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');

  // Chart Filter State
  const [chartFilterTeam, setChartFilterTeam] = useState<ProductionTeam | 'ALL'>('ALL');
  const [chartFilterMonth, setChartFilterMonth] = useState<number>(new Date().getMonth());
  const [chartFilterYear, setChartFilterYear] = useState<number>(new Date().getFullYear());

  const isAdmin = user.role === UserRole.ADMIN;
  const isSupervisor = user.role === UserRole.SUPERVISOR || isAdmin;

  const [outputFormData, setOutputFormData] = useState<Partial<ProductionRecord & { tempItem: ProductionItem }>>({
    team: 'ทองม้วน',
    tempItem: { id: '', productType: '', model: '-', orderName: '', type: 'FG', quantity: 0, unit: 'ชิ้น', note: '' }
  });

  const [planFormData, setPlanFormData] = useState<Partial<ProductionPlan>>({
    team: 'ทองม้วน', productName: '', model: '-', orderName: '', quantity: 0, unit: 'ชิ้น', deliveryDate: selectedDate, note: ''
  });

  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      days.push({
        day: i,
        date: dateStr,
        hasPlans: plans.some(p => p.date === dateStr && !p.isHoliday),
        hasRecords: records.some(r => r.date === dateStr),
        hasHolidays: holidays.some(h => h.date === dateStr)
      });
    }
    return days;
  }, [currentDate, plans, records, holidays]);

  const changeMonth = (offset: number) => {
    setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + offset)));
  };

  const selectedPlans = useMemo(() => plans.filter(p => p.date === selectedDate), [selectedDate, plans]);
  const selectedRecords = useMemo(() => records.filter(r => r.date === selectedDate), [selectedDate, records]);
  const selectedHolidays = useMemo(() => holidays.filter(h => h.date === selectedDate), [selectedDate, holidays]);

  const getTeamDLCost = (date: string, team: string) => {
    const teamUsers = allUsers.filter(u => 
      u.employmentType === EmploymentType.DAILY && 
      (u.position === team || u.department === team || u.position.includes(team) || u.department.includes(team))
    );
    const teamUserIds = teamUsers.map(u => u.id);
    
    const teamTimeRecords = timeRecords.filter(tr => 
      tr.date === date && 
      teamUserIds.includes(tr.userId)
    );

    return teamTimeRecords.reduce((sum, tr) => sum + (tr.estimatedIncome || 0), 0);
  };

  const getPackTeamDLCost = (date: string) => {
    const packUsers = allUsers.filter(u => 
      u.employmentType === EmploymentType.DAILY && 
      (u.position.includes('แพ็ค') || u.department.includes('แพ็ค') || u.position.includes('บรรจุ') || u.department.includes('บรรจุ') || u.position.toLowerCase().includes('pack') || u.department.toLowerCase().includes('pack'))
    );
    const packUserIds = packUsers.map(u => u.id);
    
    const packTimeRecords = timeRecords.filter(tr => 
      tr.date === date && 
      packUserIds.includes(tr.userId)
    );

    return packTimeRecords.reduce((sum, tr) => sum + (tr.estimatedIncome || 0), 0);
  };

  const getDailyTotals = (date: string) => {
    const dailyRecords = records.filter(r => r.date === date);
    const teamWipTotals: Record<string, number> = {};
    let totalFg = 0;

    dailyRecords.forEach(r => {
      if (!teamWipTotals[r.team]) teamWipTotals[r.team] = 0;
      r.items.forEach(item => {
        if (item.type === 'WIP') {
          teamWipTotals[r.team] += item.quantity;
        } else if (item.type === 'FG') {
          totalFg += item.quantity;
        }
      });
    });

    return { teamWipTotals, totalFg };
  };

  const chartData = useMemo(() => {
    const daysInMonth = new Date(chartFilterYear, chartFilterMonth + 1, 0).getDate();
    const data = [];

    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${chartFilterYear}-${String(chartFilterMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      let wipTotal = 0;
      let fgTotal = 0;

      const dailyRecords = records.filter(r => r.date === dateStr && (chartFilterTeam === 'ALL' || r.team === chartFilterTeam));
      
      dailyRecords.forEach(record => {
        record.items.forEach(item => {
          if (item.type === 'WIP') {
            wipTotal += item.quantity;
          } else if (item.type === 'FG') {
            fgTotal += item.quantity;
          }
        });
      });

      data.push({
        date: `${i} ${MONTHS_TH[chartFilterMonth].substring(0, 3)}`,
        fullDate: dateStr,
        WIP: wipTotal,
        FG: fgTotal
      });
    }
    return data;
  }, [records, chartFilterMonth, chartFilterYear, chartFilterTeam]);

  const handleOpenPlanForm = (plan?: ProductionPlan) => {
    if (plan) {
      setPlanFormData({ ...plan });
    } else {
      setPlanFormData({ date: selectedDate, team: 'ทองม้วน', productName: '', model: '-', orderName: '', quantity: 0, unit: 'ชิ้น', deliveryDate: selectedDate, note: '' });
    }
    setShowPlanForm(true);
  };

  const handleOpenOutputForm = (record?: ProductionRecord) => {
    if (record) {
      setOutputFormData({ ...record, tempItem: record.items[0] || { id: '', productType: '', model: '-', orderName: '', type: 'FG', quantity: 0, unit: 'ชิ้น', note: '' } });
    } else {
      setOutputFormData({ date: selectedDate, team: 'ทองม้วน', tempItem: { id: '', productType: '', model: '-', orderName: '', type: 'FG', quantity: 0, unit: 'ชิ้น', note: '' } });
    }
    setShowOutputForm(true);
  };

  const submitOutput = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outputFormData.tempItem) return;
    
    const recordPayload: any = {
      id: outputFormData.id,
      date: selectedDate,
      team: outputFormData.team,
      recordedBy: user.name,
      items: [{ ...outputFormData.tempItem, id: outputFormData.tempItem.id || `ITEM-${Date.now()}` }]
    };
    
    const success = await onSaveOutput(recordPayload);
    if (success) {
      setShowOutputForm(false);
      setStatusMessage('บันทึกยอดผลผลิตรายวันสำเร็จ');
      setActiveModal('STATUS_SUCCESS');
    } else {
      setStatusMessage('เกิดข้อผิดพลาดในการบันทึกข้อมูล');
      setActiveModal('STATUS_ERROR');
    }
  };

  const submitPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await onSavePlan(planFormData as ProductionPlan);
    if (success) {
      setShowPlanForm(false);
      setStatusMessage('บันทึกแผนงาน/กำหนดส่งสินค้าสำเร็จ');
      setActiveModal('STATUS_SUCCESS');
    } else {
      setStatusMessage('เกิดข้อผิดพลาดในการบันทึกแผนงาน');
      setActiveModal('STATUS_ERROR');
    }
  };

  const handleConfirmDelete = async () => {
    if (!targetId) return;
    let success = false;
    if (activeModal === 'DELETE_PLAN') {
      success = await onDeletePlan(targetId);
    } else if (activeModal === 'DELETE_RECORD') {
      success = await onDeleteRecord(targetId);
    }
    
    setActiveModal(null);
    setTargetId(null);

    if (success) {
      setStatusMessage('ลบข้อมูลเรียบร้อยแล้ว');
      setActiveModal('STATUS_SUCCESS');
    } else {
      setStatusMessage('ไม่สามารถลบข้อมูลได้ในขณะนี้');
      setActiveModal('STATUS_ERROR');
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 font-['Kanit'] overflow-hidden">
      <div className="p-4 bg-indigo-700 text-white flex items-center sticky top-0 z-40 shadow-lg">
        <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
        <div className="flex-1">
          <h2 className="text-xl font-bold italic tracking-tighter uppercase">Production <span className="text-blue-300">Reporting</span></h2>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 pb-24 space-y-4">
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-indigo-100 overflow-hidden">
          <div className="bg-indigo-50 px-5 py-4 flex justify-between items-center border-b border-indigo-100/30">
            <button onClick={() => changeMonth(-1)} className="w-8 h-8 bg-white rounded-full text-indigo-600 font-bold flex items-center justify-center shadow-sm">◀</button>
            <h3 className="font-black text-indigo-900 text-lg italic">{MONTHS_TH[currentDate.getMonth()]} {currentDate.getFullYear() + 543}</h3>
            <button onClick={() => changeMonth(1)} className="w-8 h-8 bg-white rounded-full text-indigo-600 font-bold flex items-center justify-center shadow-sm">▶</button>
          </div>
          <div className="p-4 grid grid-cols-7 gap-1 bg-white">
            {['อา','จ','อ','พ','พฤ','ศ','ส'].map((d, i) => <div key={d} className={`text-center text-[10px] font-black uppercase py-2 ${i === 0 ? 'text-red-400' : 'text-slate-300'}`}>{d}</div>)}
            {calendarDays.map((d, idx) => {
              if (!d) return <div key={`empty-${idx}`} className="h-12"></div>;
              const isSelected = selectedDate === d.date;
              const isHoliday = d.hasHolidays;
              return (
                <button
                  key={d.date}
                  onClick={() => { setSelectedDate(d.date); setShowOutputForm(false); setShowPlanForm(false); }}
                  className={`h-14 rounded-2xl flex flex-col items-center justify-center relative transition-all ${isSelected ? 'bg-indigo-600 text-white shadow-xl scale-105 z-10' : (isHoliday ? 'bg-rose-50 text-rose-700 border border-rose-100' : 'text-slate-700 hover:bg-slate-50')}`}
                >
                  <span className="text-sm font-black">{d.day}</span>
                  {isHoliday && <span className="absolute top-1 right-1 text-[10px] animate-pulse">⭐</span>}
                  <div className="flex gap-0.5 absolute bottom-2">
                    {d.hasPlans && <div className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-indigo-300'}`}></div>}
                    {d.hasRecords && <div className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-emerald-300' : 'bg-emerald-500'}`}></div>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
           <button onClick={() => handleOpenOutputForm()} className="py-4 bg-emerald-600 text-white rounded-[1.5rem] font-black text-xs shadow-lg shadow-emerald-50 flex flex-col items-center gap-1">
             <span className="text-xl">📊</span> บันทึกผลผลิตรายวัน
           </button>
           {isSupervisor && (
             <button onClick={() => handleOpenPlanForm()} className="py-4 bg-indigo-600 text-white rounded-[1.5rem] font-black text-xs shadow-lg shadow-indigo-50 flex flex-col items-center gap-1">
               <span className="text-xl">📅</span> เพิ่มแผนงาน / กำหนดส่ง
             </button>
           )}
        </div>

        {/* Chart Section */}
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden p-5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-3">
            <h4 className="text-[12px] font-black text-slate-800 uppercase tracking-widest italic">📈 สถิติผลผลิต (WIP & FG)</h4>
            
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <select 
                value={chartFilterTeam} 
                onChange={(e) => setChartFilterTeam(e.target.value as ProductionTeam | 'ALL')}
                className="bg-slate-50 border border-slate-200 text-slate-700 text-[10px] font-bold rounded-xl px-3 py-1.5 outline-none flex-1 sm:flex-none"
              >
                <option value="ALL">ทุกทีม</option>
                {TEAMS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              
              <select 
                value={chartFilterMonth} 
                onChange={(e) => setChartFilterMonth(Number(e.target.value))}
                className="bg-slate-50 border border-slate-200 text-slate-700 text-[10px] font-bold rounded-xl px-3 py-1.5 outline-none flex-1 sm:flex-none"
              >
                {MONTHS_TH.map((m, i) => <option key={i} value={i}>{m}</option>)}
              </select>

              <select 
                value={chartFilterYear} 
                onChange={(e) => setChartFilterYear(Number(e.target.value))}
                className="bg-slate-50 border border-slate-200 text-slate-700 text-[10px] font-bold rounded-xl px-3 py-1.5 outline-none flex-1 sm:flex-none"
              >
                {[currentDate.getFullYear() - 1, currentDate.getFullYear(), currentDate.getFullYear() + 1].map(y => (
                  <option key={y} value={y}>{y + 543}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="h-[250px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px', fontWeight: 'bold' }}
                  labelStyle={{ color: '#64748b', marginBottom: '4px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', paddingTop: '10px' }} />
                <Line type="monotone" dataKey="WIP" name="WIP (รอประมวลผล)" stroke="#f59e0b" strokeWidth={3} dot={{ r: 3, fill: '#f59e0b', strokeWidth: 0 }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="FG" name="FG (เสร็จสมบูรณ์)" stroke="#3b82f6" strokeWidth={3} dot={{ r: 3, fill: '#3b82f6', strokeWidth: 0 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-6">
           <div className="space-y-3">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 italic">📦 กำหนดส่งสินค้า (Delivery Goals)</h4>
              
              {selectedHolidays.map(h => (
                <div key={h.id} className="bg-rose-50 rounded-[2rem] p-5 border border-rose-100 flex items-center gap-3 animate-pulse">
                   <span className="text-2xl">⭐</span>
                   <div>
                      <p className="text-xs font-black text-rose-700 uppercase tracking-widest leading-none mb-1">วันหยุดนักขัตฤกษ์</p>
                      <p className="text-sm font-black text-slate-800">{h.name}</p>
                   </div>
                </div>
              ))}

              {selectedPlans.length === 0 && selectedHolidays.length === 0 ? (
                <div className="py-8 text-center text-slate-300 border-2 border-dashed border-slate-100 rounded-[2rem] bg-white text-[10px] font-bold">ไม่มีข้อมูลแผนงาน</div>
              ) : (
                selectedPlans.map(plan => (
                  <div key={plan.id} className={`bg-white rounded-[2rem] shadow-sm border overflow-hidden group border-slate-100`}>
                     <div className="p-5 flex justify-between items-center">
                        <div className="flex-1">
                           <div className="flex items-center gap-2 mb-1">
                              <span className={`px-2 py-0.5 text-[8px] font-black rounded-full uppercase bg-indigo-100 text-indigo-700`}>{plan.team}</span>
                              <span className="text-slate-300 text-[8px]">●</span>
                              <span className="text-slate-500 font-bold text-[10px]">{plan.orderName || 'NO PO'}</span>
                           </div>
                           <h5 className="text-sm font-black text-slate-800 leading-tight">{plan.productName}</h5>
                           <p className="text-xs text-indigo-600 font-black mt-1 italic">เป้าหมาย: {plan.quantity.toLocaleString()} {plan.unit}</p>
                        </div>
                        {isAdmin && (
                          <div className="flex gap-2">
                             <button onClick={() => handleOpenPlanForm(plan)} className="p-2 bg-slate-50 text-slate-400 rounded-xl hover:bg-indigo-50 hover:text-indigo-600 transition-colors">✏️</button>
                             <button onClick={() => { setTargetId(plan.id); setActiveModal('DELETE_PLAN'); }} className="p-2 bg-slate-50 text-slate-400 rounded-xl hover:bg-rose-50 hover:text-rose-600 transition-colors">🗑️</button>
                          </div>
                        )}
                     </div>
                  </div>
                ))
              )}
           </div>

           <div className="space-y-3">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 italic">✅ ผลผลิตจริงที่บันทึก (Actual Output)</h4>
              {selectedRecords.length === 0 ? (
                <div className="py-8 text-center text-slate-300 border-2 border-dashed border-slate-100 rounded-[2rem] bg-white text-[10px] font-bold italic">ยังไม่ได้บันทึกผลผลิตวันนี้</div>
              ) : (
                selectedRecords.map(rec => {
                  const dlCost = getTeamDLCost(rec.date, rec.team);
                  const packCost = getPackTeamDLCost(rec.date);
                  const { teamWipTotals, totalFg } = getDailyTotals(rec.date);
                  const teamWipTotal = teamWipTotals[rec.team] || 0;

                  return (
                  <div key={rec.id} className="bg-white rounded-[2rem] shadow-sm border border-emerald-100 overflow-hidden">
                     <div className="p-5">
                        <div className="flex justify-between items-start mb-3">
                           <div className="flex items-center gap-2">
                              <span className="w-8 h-8 bg-emerald-100 rounded-xl flex items-center justify-center text-lg shadow-inner">🏭</span>
                              <div>
                                 <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest leading-none mb-1">ทีม {rec.team}</p>
                                 <p className="text-[8px] text-slate-400 font-bold">บันทึกโดย: {rec.recordedBy}</p>
                              </div>
                           </div>
                           <div className="flex items-center gap-3">
                             <div className="text-right">
                               <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">DL Cost ทีมผลิต (รายวัน)</p>
                               <p className="text-xs font-black text-emerald-600">฿{dlCost.toLocaleString()}</p>
                             </div>
                             {isSupervisor && (
                               <div className="flex gap-2 ml-2 border-l border-slate-100 pl-3">
                                  <button onClick={() => handleOpenOutputForm(rec)} className="p-2 bg-slate-50 text-slate-400 rounded-xl hover:bg-emerald-50 hover:text-emerald-600 transition-colors">✏️</button>
                                  <button onClick={() => { setTargetId(rec.id); setActiveModal('DELETE_RECORD'); }} className="p-2 bg-slate-50 text-slate-400 rounded-xl hover:bg-rose-50 hover:text-rose-600 transition-colors">🗑️</button>
                               </div>
                             )}
                           </div>
                        </div>
                        <div className="space-y-2">
                           {rec.items.map((item, idx) => {
                              let itemDLCost = 0;
                              if (item.type === 'WIP') {
                                itemDLCost = teamWipTotal > 0 ? (item.quantity / teamWipTotal) * dlCost : 0;
                              } else if (item.type === 'FG') {
                                itemDLCost = totalFg > 0 ? (item.quantity / totalFg) * packCost : 0;
                              }
                              
                              return (
                              <div key={idx} className="flex justify-between items-center bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
                                 <div>
                                    <p className="text-sm font-black text-slate-800">{item.productType}</p>
                                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">Model: {item.model} | Order: {item.orderName || 'N/A'}</p>
                                    <p className="text-[9px] font-bold text-indigo-500 mt-1">
                                      DL Cost ({item.type === 'FG' ? 'ทีมแพ็ค' : 'ทีมผลิต'}): ฿{itemDLCost.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                    </p>
                                 </div>
                                 <div className="text-right">
                                    <span className={`text-[8px] px-2 py-0.5 rounded-full font-black uppercase mb-1 block ${item.type === 'FG' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>{item.type}</span>
                                    <p className="text-lg font-black text-slate-800">{item.quantity.toLocaleString()} <span className="text-[10px] font-normal text-slate-400 uppercase tracking-tighter">{item.unit}</span></p>
                                 </div>
                              </div>
                           )})}
                        </div>
                     </div>
                  </div>
                )})
              )}
           </div>
        </div>
      </div>

      {/* Forms Modals */}
      {showOutputForm && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-300">
          <form onSubmit={submitOutput} className="bg-white w-full max-w-sm rounded-[3rem] shadow-2xl overflow-hidden border border-white animate-in zoom-in duration-300">
            <div className="p-8 bg-emerald-600 text-white text-center relative">
               <h3 className="text-xl font-black italic uppercase tracking-tighter">Record Production</h3>
               <p className="text-[10px] font-bold opacity-70 tracking-widest mt-1 uppercase">บันทึกยอดผลผลิตรายวัน</p>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
               <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">ทีมผลิต</label>
                  <select 
                    value={outputFormData.team} 
                    onChange={e => setOutputFormData({...outputFormData, team: e.target.value as ProductionTeam})}
                    className="w-full mt-1 p-3 bg-slate-50 rounded-2xl border-none font-black text-sm outline-none"
                  >
                    {TEAMS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
               </div>
               <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">ชื่อสินค้า</label>
                  <input 
                    placeholder="เช่น ทองม้วนกะทิ" 
                    value={outputFormData.tempItem?.productType || ''}
                    onChange={e => setOutputFormData({...outputFormData, tempItem: {...outputFormData.tempItem!, productType: e.target.value}})}
                    className="w-full mt-1 p-3 bg-slate-50 rounded-2xl border-none font-black text-sm outline-none" 
                    required 
                  />
               </div>
               <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">แบบ (Model)</label>
                    <input 
                      placeholder="เช่น ดั้งเดิม" 
                      value={outputFormData.tempItem?.model || ''}
                      onChange={e => setOutputFormData({...outputFormData, tempItem: {...outputFormData.tempItem!, model: e.target.value}})}
                      className="w-full mt-1 p-3 bg-slate-50 rounded-2xl border-none font-black text-sm outline-none" 
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">เลขออร์เดอร์</label>
                    <input 
                      placeholder="PO-XXXX" 
                      value={outputFormData.tempItem?.orderName || ''}
                      onChange={e => setOutputFormData({...outputFormData, tempItem: {...outputFormData.tempItem!, orderName: e.target.value}})}
                      className="w-full mt-1 p-3 bg-slate-50 rounded-2xl border-none font-black text-sm outline-none" 
                      required
                    />
                  </div>
               </div>
               <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">ประเภทงาน</label>
                    <select 
                      value={outputFormData.tempItem?.type}
                      onChange={e => setOutputFormData({...outputFormData, tempItem: {...outputFormData.tempItem!, type: e.target.value as OutputType}})}
                      className="w-full mt-1 p-3 bg-slate-50 rounded-2xl border-none font-black text-xs outline-none"
                    >
                      <option value="FG">FG (เสร็จสมบูรณ์)</option>
                      <option value="WIP">WIP (รอประมวลผล)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">หน่วย</label>
                    <select 
                      value={outputFormData.tempItem?.unit}
                      onChange={e => setOutputFormData({...outputFormData, tempItem: {...outputFormData.tempItem!, unit: e.target.value}})}
                      className="w-full mt-1 p-3 bg-slate-50 rounded-2xl border-none font-black text-xs outline-none"
                    >
                      {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
               </div>
               <div>
                 <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">จำนวนที่ทำได้</label>
                 <input 
                    type="number" 
                    placeholder="0" 
                    value={outputFormData.tempItem?.quantity || ''}
                    onChange={e => setOutputFormData({...outputFormData, tempItem: {...outputFormData.tempItem!, quantity: Number(e.target.value)}})}
                    className="w-full mt-1 p-3 bg-slate-50 rounded-2xl border-none font-black text-sm outline-none" 
                    required 
                 />
               </div>
            </div>
            <div className="p-6 pt-0 flex flex-col gap-2">
                <button type="submit" className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-xl active:scale-95 transition-all">บันทึกยอดผลิต</button>
                <button type="button" onClick={() => setShowOutputForm(false)} className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-lg active:scale-95 transition-all">ยกเลิก</button>
            </div>
          </form>
        </div>
      )}

      {showPlanForm && isAdmin && (
         <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-300">
           <form onSubmit={submitPlan} className="bg-white w-full max-sm rounded-[3rem] shadow-2xl overflow-hidden border border-white animate-in zoom-in duration-300">
              <div className="p-8 bg-indigo-700 text-white text-center">
                 <h3 className="text-xl font-black italic uppercase tracking-tighter">Delivery Schedule</h3>
                 <p className="text-[10px] font-bold opacity-70 tracking-widest mt-1 uppercase">กำหนดส่งออร์เดอร์</p>
              </div>
              <div className="p-8 space-y-4">
                 <div>
                   <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">ทีมที่รับผิดชอบ</label>
                   <select value={planFormData.team} onChange={e => setPlanFormData({...planFormData, team: e.target.value as ProductionTeam})} className="w-full mt-1 p-4 bg-slate-50 rounded-2xl border-none font-black text-sm outline-none">
                     {TEAMS.map(t => <option key={t} value={t}>{t}</option>)}
                   </select>
                 </div>
                 <div>
                   <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">สินค้า / รายละเอียด</label>
                   <input placeholder="เช่น ออเดอร์ส่งท่าเรือ" value={planFormData.productName} onChange={e => setPlanFormData({...planFormData, productName: e.target.value})} className="w-full mt-1 p-4 bg-slate-50 rounded-2xl border-none text-sm font-black outline-none" required />
                 </div>
                 <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">เลขออร์เดอร์</label>
                      <input placeholder="PO-XXXX" value={planFormData.orderName} onChange={e => setPlanFormData({...planFormData, orderName: e.target.value})} className="w-full mt-1 p-4 bg-slate-50 rounded-2xl border-none text-sm font-black outline-none" required />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">หน่วย</label>
                      <select value={planFormData.unit} onChange={e => setPlanFormData({...planFormData, unit: e.target.value})} className="w-full mt-1 p-4 bg-slate-50 rounded-2xl border-none text-sm font-black outline-none">
                        {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                      </select>
                    </div>
                 </div>
                 <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">เป้าหมายจำนวน</label>
                    <input type="number" placeholder="0" value={planFormData.quantity || ''} onChange={e => setPlanFormData({...planFormData, quantity: Number(e.target.value)})} className="w-full mt-1 p-4 bg-slate-50 rounded-2xl border-none text-sm font-black outline-none" required />
                 </div>
                 <div className="flex flex-col gap-2 pt-4">
                    <button type="submit" className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-xl active:scale-95 transition-all">ยืนยันบันทึกแผน</button>
                    <button type="button" onClick={() => setShowPlanForm(false)} className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-lg active:scale-95 transition-all">ยกเลิก</button>
                 </div>
              </div>
           </form>
         </div>
      )}

      {/* Custom Confirmation & Status Modals */}
      {(activeModal === 'DELETE_PLAN' || activeModal === 'DELETE_RECORD') && (
        <div className="fixed inset-0 z-[110] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-sm rounded-[3rem] shadow-2xl p-8 text-center border border-white animate-in zoom-in duration-300">
            <div className="w-20 h-20 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl shadow-inner">🗑️</div>
            <h3 className="text-2xl font-black text-slate-800 mb-2 italic tracking-tighter">ยืนยันการลบ?</h3>
            <p className="text-slate-500 text-sm font-bold px-4 leading-relaxed mb-8">
              คุณต้องการลบข้อมูล{activeModal === 'DELETE_PLAN' ? 'แผนการผลิต' : 'บันทึกยอดผลผลิต'}รายการนี้ใช่หรือไม่? ข้อมูลจะหายไปจากระบบทันที
            </p>
            <div className="flex flex-col gap-3">
              <button onClick={handleConfirmDelete} className="w-full py-4 bg-rose-600 text-white rounded-2xl font-black text-lg shadow-xl shadow-rose-100 active:scale-95 transition-all">ลบข้อมูลทันที</button>
              <button onClick={() => { setActiveModal(null); setTargetId(null); }} className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-lg active:scale-95 transition-all">ยกเลิก</button>
            </div>
          </div>
        </div>
      )}

      {(activeModal === 'STATUS_SUCCESS' || activeModal === 'STATUS_ERROR') && (
        <div className="fixed inset-0 z-[120] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-xs rounded-[3rem] shadow-2xl p-8 text-center border border-white animate-in zoom-in duration-300">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl ${activeModal === 'STATUS_SUCCESS' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
              {activeModal === 'STATUS_SUCCESS' ? '✅' : '❌'}
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2 italic">{activeModal === 'STATUS_SUCCESS' ? 'สำเร็จ!' : 'ขออภัย!'}</h3>
            <p className="text-slate-500 text-xs font-bold leading-relaxed mb-6">{statusMessage}</p>
            <button onClick={() => setActiveModal(null)} className={`w-full py-3 rounded-2xl font-black text-white shadow-lg active:scale-95 transition-all ${activeModal === 'STATUS_SUCCESS' ? 'bg-emerald-600 shadow-emerald-50' : 'bg-rose-600 shadow-rose-50'}`}>
              ตกลง
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductionCombined;
