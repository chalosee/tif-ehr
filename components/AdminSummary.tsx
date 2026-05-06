
import React, { useState, useMemo } from 'react';
import { User, TimeRecord, LeaveRecord, EmploymentType, RecordStatus, LeaveType, Holiday, LeaveDuration } from '../types';

interface AdminSummaryProps {
  users: User[];
  timeRecords: TimeRecord[];
  leaveRecords: LeaveRecord[];
  holidays: Holiday[];
  onConfirm: (data: any[], month: string, year: string, period: string) => void;
  onBack: () => void;
}

type PayrollCycle = 'DAILY_G1' | 'DAILY_G2' | 'MONTHLY_FULL';

const AdminSummary: React.FC<AdminSummaryProps> = ({ users, timeRecords, leaveRecords, holidays, onConfirm, onBack }) => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [cycle, setCycle] = useState<PayrollCycle>('MONTHLY_FULL');
  const [manualEdits, setManualEdits] = useState<Record<string, Record<string, any>>>({});

  const monthsTh = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];

  const yearOptions = useMemo(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, i) => current - 2 + i);
  }, []);

  const toLocalDateStr = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const period = useMemo(() => {
    let start: Date, end: Date;
    if (cycle === 'DAILY_G1') {
      start = new Date(selectedYear, selectedMonth - 1, 1);
      end = new Date(selectedYear, selectedMonth - 1, 15);
    } else if (cycle === 'DAILY_G2') {
      start = new Date(selectedYear, selectedMonth - 1, 16);
      end = new Date(selectedYear, selectedMonth, 0); 
    } else {
      start = new Date(selectedYear, selectedMonth - 2, 26);
      end = new Date(selectedYear, selectedMonth - 1, 25);
    }
    return {
      start: toLocalDateStr(start),
      end: toLocalDateStr(end),
      display: `${start.toLocaleDateString('th-TH')} - ${end.toLocaleDateString('th-TH')}`,
      label: cycle === 'DAILY_G1' ? 'งวดที่ 1' : cycle === 'DAILY_G2' ? 'งวดที่ 2' : 'งวดเต็ม'
    };
  }, [selectedMonth, selectedYear, cycle]);

  const calculateMonthlyTax = (monthlyGross: number) => {
    const annualGross = monthlyGross * 12;
    const netTaxable = Math.max(0, annualGross - 100000 - 60000);
    
    let tax = 0;
    if (netTaxable > 5000000) tax += (netTaxable - 5000000) * 0.35 + 1265000;
    else if (netTaxable > 2000000) tax += (netTaxable - 2000000) * 0.30 + 365000;
    else if (netTaxable > 1000000) tax += (netTaxable - 1000000) * 0.25 + 115000;
    else if (netTaxable > 750000) tax += (netTaxable - 750000) * 0.20 + 65000;
    else if (netTaxable > 500000) tax += (netTaxable - 500000) * 0.15 + 27500;
    else if (netTaxable > 300000) tax += (netTaxable - 300000) * 0.10 + 7500;
    else if (netTaxable > 150000) tax += (netTaxable - 150000) * 0.05;
    
    return Math.floor(tax / 12);
  };

  const payrollData = useMemo(() => {
    const filteredUsers = users.filter(u => u.isActive && (cycle === 'MONTHLY_FULL' ? u.employmentType === EmploymentType.MONTHLY : u.employmentType === EmploymentType.DAILY));
    const holidayInPeriod = holidays.filter(h => h.date >= period.start && h.date <= period.end).length;

    return filteredUsers.map((user, index) => {
      const uId = user.id;
      const edits = manualEdits[uId] || {};
      const uTimes = timeRecords.filter(r => String(r.userId) === String(uId) && r.date >= period.start && r.date <= period.end && r.status === RecordStatus.APPROVED);
      const uLeaves = leaveRecords.filter(r => String(r.userId) === String(uId) && r.startDate >= period.start && r.startDate <= period.end && r.status === RecordStatus.APPROVED);

      // คำนวณวันทำงานจริง (นับครึ่งวัน)
      const actualWorkDays = edits.actualWorkDays ?? uTimes.reduce((acc, r) => {
        if (!r.checkIn || !r.checkOut || r.checkIn === '-' || r.checkOut === '-') return acc;
        const [inH, inM] = r.checkIn.split(':').map(Number);
        const [outH, outM] = r.checkOut.split(':').map(Number);
        const diff = (outH + outM / 60) - (inH + inM / 60);
        const weight = (diff > 0 && diff <= 5) ? 0.5 : (diff > 5 ? 1.0 : 0);
        return acc + weight;
      }, 0);

      const holidayCount = edits.holidays ?? holidayInPeriod;
      
      const calculateDays = (startStr: string, endStr: string) => {
        const start = new Date(startStr).getTime();
        const end = new Date(endStr).getTime();
        const filterStart = new Date(period.start).getTime();
        const filterEnd = new Date(period.end).getTime();

        if (isNaN(start) || isNaN(end)) return 0;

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

      const getLeaveWeight = (l: LeaveRecord) => {
        if (l.duration === LeaveDuration.MORNING || l.duration === LeaveDuration.AFTERNOON) {
          const dateObj = new Date(l.startDate);
          const isSunday = dateObj.getDay() === 0;
          const dateStr = l.startDate.split('T')[0];
          const isHoliday = holidays.some(h => String(h.date).startsWith(dateStr));
          return (isSunday || isHoliday) ? 0 : 0.5;
        }
        return calculateDays(l.startDate, l.endDate);
      };

      const sickLeave = edits.sickLeave ?? uLeaves.filter(l => l.type === LeaveType.SICK).reduce((acc, l) => acc + getLeaveWeight(l), 0);
      const vacationLeave = edits.vacationLeave ?? uLeaves.filter(l => l.type === LeaveType.VACATION).reduce((acc, l) => acc + getLeaveWeight(l), 0);
      const personalLeave = edits.personalLeave ?? uLeaves.filter(l => l.type === LeaveType.PERSONAL).reduce((acc, l) => acc + getLeaveWeight(l), 0);
      const unpaidLeave = edits.unpaidLeave ?? uLeaves.filter(l => l.type === LeaveType.ABSENT || l.type === LeaveType.OTHER).reduce((acc, l) => acc + getLeaveWeight(l), 0);
      
      const lateMinutes = edits.lateMinutes ?? 0;
      const paidLeaveDays = edits.paidLeaveDays ?? (sickLeave + vacationLeave + personalLeave);
      const totalCalcDays = edits.totalCalcDays ?? (actualWorkDays + holidayCount + paidLeaveDays);

      let totalSalary = 0;
      const baseWage = edits.baseWage ?? user.baseWage;
      if (user.employmentType === EmploymentType.MONTHLY) {
        totalSalary = edits.totalSalary ?? (baseWage - (unpaidLeave * (baseWage / 30)));
      } else {
        totalSalary = edits.totalSalary ?? (totalCalcDays * baseWage);
      }

      // คำนวณยอดเงินพิเศษรวม (Incentive + OT + ค่าเที่ยว)
      const otPayTotal = uTimes.reduce((acc, r) => acc + (r.otHours * 44), 0);
      const tripsPayTotal = uTimes.reduce((acc, r) => {
        // Fix: Ensure fallback object has all ExtraIncome properties to satisfy TypeScript
        const extra = r.extraIncome || { deliveryTrips: 0, coDeliveryTrips: 0, securityDuty: false };
        return acc + (Number(extra.deliveryTrips || 0) * 150) + (Number(extra.coDeliveryTrips || 0) * 100) + (extra.securityDuty ? 500 : 0);
      }, 0);

      const adjMinus = edits.adjMinus ?? 0;
      const adjPlus = edits.adjPlus ?? 0;
      const incentive = edits.incentive ?? (otPayTotal + tripsPayTotal); // รวม OT และค่าเที่ยวลงใน Incentive
      const allowance = edits.allowance ?? 0;
      
      const totalGross = edits.totalGross ?? (totalSalary - adjMinus + adjPlus + incentive + allowance);
      const studentLoan = edits.studentLoan ?? 0;
      const sss = Math.floor(Math.min(totalSalary, 17500) * 0.05);
      const pnd1 = calculateMonthlyTax(totalGross);
      
      const totalDeduction = edits.totalDeduction ?? (sss + pnd1 + studentLoan);
      const netPay = edits.netPay ?? (totalGross - totalDeduction);

      return {
        no: index + 1,
        id: uId,
        name: user.name,
        department: user.department,
        baseWage,
        actualWorkDays,
        holidays: holidayCount,
        sickLeave,
        vacationLeave,
        personalLeave,
        unpaidLeave,
        lateMinutes,
        paidLeaveDays,
        totalCalcDays,
        totalSalary,
        adjMinus,
        adjPlus,
        incentive,
        allowance,
        totalGross,
        studentLoan,
        sss, 
        pnd1,
        totalDeduction,
        netPay,
        remark: edits.remark ?? ''
      };
    });
  }, [users, timeRecords, leaveRecords, period, cycle, manualEdits, holidays]);

  const handleCellEdit = (userId: string, field: string, value: any) => {
    if (field === 'sss' || field === 'pnd1') return;
    setManualEdits(prev => ({
      ...prev,
      [userId]: { ...(prev[userId] || {}), [field]: field === 'remark' ? value : (value === '' ? 0 : Number(value)) }
    }));
  };

  const handleExportCSV = () => {
    let csv = `Master Payroll Report - ${monthsTh[selectedMonth-1]} ${selectedYear + 543},,,,\n`;
    csv += "ลำดับ,รหัสพนักงาน,ชื่อ-นามสกุล,ฝ่าย,เงินเดือนพื้นฐาน,วันทำงานจริง,วันหยุดนักขัตฤกษ์,ลาป่วย,พักร้อน,ลากิจ,ลาไม่รับเงิน,สาย(นาที),วันลาได้รับค่าจ้าง,รวมวันคำนวณ,รวมเงินเดือน,Adj-,Adj+,Incentive,เบี้ยเลี้ยง,รวมรายได้ที่จ่ายจริง,กยศ,ปกส,ภงด1,รวมรายการหัก,รายได้สุทธิ,หมายเหตุ\n";
    payrollData.forEach(d => {
      csv += `${d.no},${d.id},${d.name},${d.department},${d.baseWage},${d.actualWorkDays},${d.holidays},${d.sickLeave},${d.vacationLeave},${d.personalLeave},${d.unpaidLeave},${d.lateMinutes},${d.paidLeaveDays},${d.totalCalcDays},${d.totalSalary},${d.adjMinus},${d.adjPlus},${d.incentive},${d.allowance},${d.totalGross},${d.studentLoan},${d.sss},${d.pnd1},${d.totalDeduction},${d.netPay},"${d.remark}"\n`;
    });

    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Payroll_Master_${selectedYear + 543}_${selectedMonth}.csv`);
    link.click();
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 font-['Kanit'] overflow-hidden text-slate-800">
      <div className="p-4 bg-[#0a2647] text-white flex items-center shadow-lg sticky top-0 z-50">
        <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
        <div className="flex-1">
          <h2 className="text-xl font-black italic tracking-tighter uppercase">Master <span className="text-blue-400">Payroll</span></h2>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{period.label}</p>
        </div>
        <button onClick={handleExportCSV} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-[10px] font-black shadow-md active:scale-95 transition-all flex items-center gap-2">
           <span>📥</span> CSV
        </button>
      </div>

      <div className="p-4 space-y-4 flex-1 overflow-y-auto pb-24">
        <div className="bg-white p-5 rounded-[2rem] shadow-sm flex flex-col md:flex-row gap-4 border border-slate-100 items-center justify-between">
          <div className="flex gap-3 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
             <select value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))} className="p-3 bg-slate-50 border-none rounded-xl text-xs font-black outline-none flex-1 md:w-32 min-w-[100px]">
                {monthsTh.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
             </select>
             <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} className="p-3 bg-slate-50 border-none rounded-xl text-xs font-black outline-none flex-1 md:w-32 min-w-[100px]">
                {yearOptions.map(y => <option key={y} value={y}>{y + 543}</option>)}
             </select>
             <select value={cycle} onChange={e => setCycle(e.target.value as PayrollCycle)} className="p-3 bg-slate-50 border-none rounded-xl text-xs font-black outline-none text-blue-600 flex-1 md:w-44 min-w-[150px]">
                <option value="MONTHLY_FULL">รายเดือน (26 - 25)</option>
                <option value="DAILY_G1">รายวัน งวด 1 (1-15)</option>
                <option value="DAILY_G2">รายวัน งวด 2 (16-31)</option>
             </select>
          </div>
        </div>

        <div className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto relative">
            <table className="w-full text-[10px] border-collapse min-w-[2400px]">
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-bold">
                  <th rowSpan={3} className="border p-2 w-10">ลำดับที่</th>
                  <th rowSpan={3} className="border p-2 w-16">รหัสพนักงาน</th>
                  <th rowSpan={3} className="border p-2 w-48 text-left sticky left-0 bg-slate-100 z-20">ชื่อ - สกุลพนักงาน</th>
                  <th rowSpan={3} className="border p-2 w-24">ฝ่าย</th>
                  <th colSpan={16} className="border p-2 bg-amber-100 uppercase tracking-widest italic">รายได้ (Income)</th>
                  <th colSpan={4} className="border p-2 bg-emerald-100 uppercase tracking-widest italic">รายการหัก (Deduction)</th>
                  <th rowSpan={3} className="border p-2 bg-blue-100 w-24">รวมรายได้ สุทธิ (บาท)</th>
                  <th rowSpan={3} className="border p-2 w-32">หมายเหตุ</th>
                </tr>
                <tr className="bg-slate-50">
                  <th rowSpan={2} className="border p-2 w-20">เงินเดือน/เดือน</th>
                  <th colSpan={9} className="border p-2 text-center">จำนวนวันที่ได้รับค่าจ้าง</th>
                  <th rowSpan={2} className="border p-2 w-20">รวมเงินเดือน</th>
                  <th rowSpan={2} className="border p-2 w-16">Adj ลบ</th>
                  <th rowSpan={2} className="border p-2 w-16">Adj บวก</th>
                  <th rowSpan={2} className="border p-2 w-16 text-emerald-600 font-black italic">Incentive (+OT+ค่าเที่ยว)</th>
                  <th rowSpan={2} className="border p-2 w-16">เบี้ยเลี้ยง</th>
                  <th rowSpan={2} className="border p-2 bg-amber-200 w-24 text-rose-600 font-black">รวมรายได้ ที่จ่ายจริง</th>
                  <th rowSpan={2} className="border p-2 w-16">เงินกู้ธนาคาร (กยศ.)</th>
                  <th rowSpan={2} className="border p-2 w-16 bg-slate-200">ปกส.</th>
                  <th rowSpan={2} className="border p-2 w-16 bg-slate-200">ภงด 1</th>
                  <th rowSpan={2} className="border p-2 bg-emerald-200 w-24">รวมรายการหัก ปกส+ภาษี+กู้ธนาคาร</th>
                </tr>
                <tr className="bg-slate-50 text-[8px]">
                  <th className="border p-1">วันทำงานจริง</th>
                  <th className="border p-1">วันหยุดนักขัตฤกษ์</th>
                  <th className="border p-1">ลาป่วย</th>
                  <th className="border p-1">ลาพักร้อน</th>
                  <th className="border p-1">ลากิจ</th>
                  <th className="border p-1 text-red-500">ลากิจไม่รับเงิน</th>
                  <th className="border p-1 text-red-600 font-bold">สาย (นาที)</th>
                  <th className="border p-1">วันลาได้รับค่าจ้าง</th>
                  <th className="border p-1 bg-slate-200">รวมจำนวนวันคำนวณเงินเดือน</th>
                </tr>
              </thead>
              <tbody>
                {payrollData.map(d => (
                  <tr key={d.id} className="hover:bg-slate-50 border-b">
                    <td className="p-2 border text-center text-slate-400">{d.no}</td>
                    <td className="p-2 border text-center font-mono text-slate-500">{d.id}</td>
                    <td className="p-2 border font-black sticky left-0 bg-white z-10 shadow-sm">{d.name}</td>
                    <td className="p-2 border text-center text-slate-600">{d.department}</td>
                    
                    <td className="p-1 border bg-white"><input type="number" step="0.01" className="w-full p-1 bg-transparent text-right outline-none font-bold" value={d.baseWage || ''} onChange={e => handleCellEdit(d.id, 'baseWage', e.target.value)} /></td>
                    <td className="p-1 border bg-slate-50"><input type="number" step="0.5" className="w-full p-1 bg-transparent text-center outline-none font-bold" value={d.actualWorkDays || ''} onChange={e => handleCellEdit(d.id, 'actualWorkDays', e.target.value)} /></td>
                    <td className="p-1 border bg-slate-50"><input type="number" className="w-full p-1 bg-transparent text-center outline-none" value={d.holidays || ''} onChange={e => handleCellEdit(d.id, 'holidays', e.target.value)} /></td>
                    <td className="p-1 border bg-slate-50"><input type="number" step="0.5" className="w-full p-1 bg-transparent text-center outline-none" value={d.sickLeave || ''} onChange={e => handleCellEdit(d.id, 'sickLeave', e.target.value)} /></td>
                    <td className="p-1 border bg-slate-50"><input type="number" step="0.5" className="w-full p-1 bg-transparent text-center outline-none" value={d.vacationLeave || ''} onChange={e => handleCellEdit(d.id, 'vacationLeave', e.target.value)} /></td>
                    <td className="p-1 border bg-slate-50"><input type="number" step="0.5" className="w-full p-1 bg-transparent text-center outline-none" value={d.personalLeave || ''} onChange={e => handleCellEdit(d.id, 'personalLeave', e.target.value)} /></td>
                    <td className="p-1 border bg-rose-50"><input type="number" step="0.5" className="w-full p-1 bg-transparent text-center text-red-600 outline-none" value={d.unpaidLeave || ''} onChange={e => handleCellEdit(d.id, 'unpaidLeave', e.target.value)} /></td>
                    <td className="p-1 border bg-rose-50"><input type="number" className="w-full p-1 bg-transparent text-center text-red-600 outline-none" value={d.lateMinutes || ''} onChange={e => handleCellEdit(d.id, 'lateMinutes', e.target.value)} /></td>
                    <td className="p-1 border bg-slate-50"><input type="number" step="0.5" className="w-full p-1 bg-transparent text-center outline-none" value={d.paidLeaveDays || ''} onChange={e => handleCellEdit(d.id, 'paidLeaveDays', e.target.value)} /></td>
                    <td className="p-1 border bg-slate-100 font-black"><input type="number" step="0.5" className="w-full p-1 bg-transparent text-center outline-none" value={d.totalCalcDays || ''} onChange={e => handleCellEdit(d.id, 'totalCalcDays', e.target.value)} /></td>
                    
                    <td className="p-1 border font-black bg-amber-50"><input type="number" className="w-full p-1 bg-transparent text-right outline-none text-amber-700" value={d.totalSalary || ''} onChange={e => handleCellEdit(d.id, 'totalSalary', e.target.value)} /></td>
                    <td className="p-1 border"><input type="number" className="w-full p-1 bg-rose-50 rounded text-right outline-none" value={d.adjMinus || ''} onChange={e => handleCellEdit(d.id, 'adjMinus', e.target.value)} /></td>
                    <td className="p-1 border"><input type="number" className="w-full p-1 bg-indigo-50 rounded text-right outline-none" value={d.adjPlus || ''} onChange={e => handleCellEdit(d.id, 'adjPlus', e.target.value)} /></td>
                    <td className="p-1 border"><input type="number" className="w-full p-1 bg-emerald-50 rounded text-right outline-none font-bold text-emerald-700 italic" value={d.incentive || ''} onChange={e => handleCellEdit(d.id, 'incentive', e.target.value)} /></td>
                    <td className="p-1 border"><input type="number" className="w-full p-1 bg-orange-50 rounded text-right outline-none font-bold" value={d.allowance || ''} onChange={e => handleCellEdit(d.id, 'allowance', e.target.value)} /></td>
                    
                    <td className="p-2 border text-right font-black text-rose-600 bg-amber-100 shadow-inner">
                       <input type="number" className="w-full p-1 bg-transparent text-right outline-none text-rose-600 font-black" value={d.totalGross || ''} onChange={e => handleCellEdit(d.id, 'totalGross', e.target.value)} />
                    </td>

                    <td className="p-1 border"><input type="number" className="w-full p-1 bg-slate-50 rounded text-right outline-none" value={d.studentLoan || ''} onChange={e => handleCellEdit(d.id, 'studentLoan', e.target.value)} /></td>
                    <td className="p-2 border text-right font-mono bg-slate-100 text-slate-600 font-bold">{d.sss.toLocaleString()}</td>
                    <td className="p-2 border text-right font-mono bg-slate-100 text-slate-600 font-bold">{d.pnd1.toLocaleString()}</td>
                    
                    <td className="p-1 border font-bold bg-emerald-50"><input type="number" className="w-full p-1 bg-transparent text-right outline-none font-black text-emerald-800" value={d.totalDeduction || ''} onChange={e => handleCellEdit(d.id, 'totalDeduction', e.target.value)} /></td>
                    
                    <td className="p-2 border text-right font-black text-blue-700 bg-blue-50/50 shadow-inner">
                       <input type="number" className="w-full p-1 bg-transparent text-right outline-none text-blue-700 font-black" value={d.netPay || ''} onChange={e => handleCellEdit(d.id, 'netPay', e.target.value)} />
                    </td>
                    <td className="p-1 border"><input className="w-full p-1 bg-transparent border-none text-[8px] outline-none" placeholder="..." value={d.remark} onChange={e => handleCellEdit(d.id, 'remark', e.target.value)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        
        <div className="flex gap-4">
          <button 
            onClick={() => onConfirm(payrollData, monthsTh[selectedMonth-1], selectedYear.toString(), period.label)}
            className="flex-1 py-5 bg-blue-700 text-white rounded-[2rem] font-black text-xl shadow-2xl active:scale-95 transition-all mt-6 hover:bg-blue-800 shadow-blue-200"
          >
            🧧 บันทึก & อัปโหลดสลิปรายงวด
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminSummary;
