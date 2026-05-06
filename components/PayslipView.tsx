
import React, { useState, useMemo, useRef } from 'react';
import { Payslip, User, TimeRecord, LeaveRecord, LeaveType, RecordStatus } from '../types';

interface PayslipViewProps {
  userId: string;
  employees: User[];
  payslips: Payslip[];
  timeRecords: TimeRecord[];
  leaveRecords: LeaveRecord[];
  onBack: () => void;
}

const PayslipView: React.FC<PayslipViewProps> = ({ userId, employees, payslips, timeRecords, leaveRecords, onBack }) => {
  const [selectedPayslip, setSelectedPayslip] = useState<Payslip | null>(null);
  const slipRef = useRef<HTMLDivElement>(null);
  const user = useMemo(() => employees.find(u => String(u.id) === String(userId)), [employees, userId]);
  
  const formatCurrency = (num: number) => (num || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="flex flex-col h-full bg-slate-100 font-['Kanit']">
      <div className="p-4 bg-[#0a2647] text-white flex items-center sticky top-0 z-10 shadow-md">
        <button onClick={() => selectedPayslip ? setSelectedPayslip(null) : onBack()} className="mr-4 text-2xl">←</button>
        <h2 className="text-xl font-bold">{selectedPayslip ? 'ใบแจ้งรายได้' : 'สลิปเงินเดือน'}</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-12">
        {selectedPayslip ? (
          <div ref={slipRef} className="bg-white rounded-xl shadow-xl overflow-hidden border border-gray-200 animate-in zoom-in duration-300">
            <div className="bg-[#0a2647] text-white py-3 px-6 flex justify-between items-center">
              <h3 className="text-lg font-bold italic tracking-tighter">ใบแจ้งรายได้ (PAY SLIP)</h3>
              <span className="text-[10px] font-black uppercase tracking-widest bg-blue-500/30 px-3 py-1 rounded-full border border-blue-400/30">OFFICIAL</span>
            </div>

            <div className="p-4 sm:p-6 space-y-6">
              <div className="grid grid-cols-1 gap-4">
                <div className="p-4 border rounded-lg bg-slate-50 border-slate-200 shadow-inner">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Employee Information</p>
                  <p className="text-base font-black text-slate-800">{user?.name} [{userId}]</p>
                  <p className="text-sm font-bold text-indigo-600">{selectedPayslip.month} {selectedPayslip.year} • งวด: {selectedPayslip.period}</p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden bg-white shadow-sm">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#eef2f7] text-[#0a2647]">
                    <tr><th className="p-2.5 font-black uppercase italic tracking-wider text-[10px]">รายได้ (Incomes)</th><th className="p-2.5 text-right font-black uppercase italic tracking-wider text-[10px]">จำนวนเงิน (บาท)</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr><td className="p-2.5 font-bold">เงินเดือน / ค่าแรงพื้นฐาน</td><td className="p-2.5 text-right font-mono font-black">{formatCurrency(selectedPayslip.basicSalary)}</td></tr>
                    {selectedPayslip.reward > 0 && <tr><td className="p-2.5 font-bold text-emerald-700 italic">เบี้ยขยัน / Incentive (+)</td><td className="p-2.5 text-right font-mono font-black text-emerald-600">+{formatCurrency(selectedPayslip.reward)}</td></tr>}
                    {selectedPayslip.allowance > 0 && <tr><td className="p-2.5 font-bold">เบี้ยเลี้ยง / ค่าขนส่ง</td><td className="p-2.5 text-right font-mono font-black">+{formatCurrency(selectedPayslip.allowance)}</td></tr>}
                    {selectedPayslip.deductionsOther > 0 && <tr><td className="p-2.5 font-bold text-blue-700 italic">รายการปรับปรุงรายได้ (Adj+)</td><td className="p-2.5 text-right font-mono font-black text-blue-600">+{formatCurrency(selectedPayslip.deductionsOther)}</td></tr>}
                    <tr className="bg-slate-50 font-black"><td className="p-2.5 uppercase italic">ยอดรายได้รวม (Total Earnings)</td><td className="p-2.5 text-right font-mono text-sm">฿{formatCurrency(selectedPayslip.totalIncome)}</td></tr>
                  </tbody>
                </table>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden bg-white shadow-sm">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#fef2f2] text-red-800">
                    <tr><th className="p-2.5 font-black uppercase italic tracking-wider text-[10px]">รายการหัก (Deductions)</th><th className="p-2.5 text-right font-black uppercase italic tracking-wider text-[10px]">จำนวนเงิน (บาท)</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr><td className="p-2.5 font-bold">ประกันสังคม (Social Security)</td><td className="p-2.5 text-right font-mono font-black text-red-600">-{formatCurrency(selectedPayslip.socialSecurity)}</td></tr>
                    {selectedPayslip.tax > 0 && <tr><td className="p-2.5 font-bold">ภาษีเงินได้ (PND 1)</td><td className="p-2.5 text-right font-mono font-black text-red-600">-{formatCurrency(selectedPayslip.tax)}</td></tr>}
                    {selectedPayslip.studentLoan > 0 && <tr><td className="p-2.5 font-black text-rose-700 italic">เงินกู้ยืม (กยศ.) 🏦</td><td className="p-2.5 text-right font-mono font-black text-rose-600">-{formatCurrency(selectedPayslip.studentLoan)}</td></tr>}
                    {selectedPayslip.deductionsOther < 0 && <tr><td className="p-2.5 font-bold text-rose-700 italic">รายการปรับปรุงหักอื่นๆ (Adj-)</td><td className="p-2.5 text-right font-mono font-black text-rose-600">{formatCurrency(selectedPayslip.deductionsOther)}</td></tr>}
                    <tr className="bg-red-50 font-black text-red-700"><td className="p-2.5 uppercase italic">ยอดรายการหักรวม (Total Deductions)</td><td className="p-2.5 text-right font-mono text-sm">฿{formatCurrency(selectedPayslip.totalDeduction)}</td></tr>
                  </tbody>
                </table>
              </div>

              <div className="bg-[#eef2f7] p-5 rounded-[1.5rem] border border-blue-200 shadow-md flex justify-between items-center relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full -mr-10 -mt-10"></div>
                <div className="flex flex-col relative z-10"><span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Net Pay</span><span className="text-sm font-black text-[#0a2647] italic">รายได้สุทธิ</span></div>
                <span className="text-3xl font-black text-[#0a2647] font-mono tracking-tighter relative z-10">฿{formatCurrency(selectedPayslip.netPay)}</span>
              </div>

              <div className="text-center mt-6 border-t border-slate-100 pt-6">
                <p className="text-[8px] text-gray-400 font-medium">บริษัท ไทยฮา อินโนเวทีฟฟู้ดส์ จำกัด • อ้างอิงฐานข้อมูล Master Payroll</p>
                <p className="text-[9px] text-slate-400 uppercase tracking-[0.3em] font-black pt-2">ISSUE: {selectedPayslip.issueDate} {selectedPayslip.issueTime}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <h3 className="text-slate-400 text-[10px] font-black uppercase tracking-widest px-2">History Records</h3>
            {payslips.length === 0 ? (
              <div className="text-center py-24 bg-white rounded-[3rem] border-2 border-dashed border-gray-200 text-gray-300"><p className="font-black uppercase tracking-widest text-[10px]">ไม่พบข้อมูลสลิปของคุณ</p></div>
            ) : (
              payslips.map(p => (
                <button key={p.id} onClick={() => setSelectedPayslip(p)} className="w-full bg-white p-6 rounded-[2.5rem] border-l-8 border-l-[#0a2647] shadow-sm flex justify-between items-center active:scale-[0.98] transition-all">
                  <div className="text-left"><p className="text-[10px] text-gray-400 font-black uppercase">{p.month} {p.year}</p><p className="text-base font-black text-slate-800 mt-1 italic uppercase tracking-tighter">{p.period}</p><p className="text-2xl font-black text-[#0a2647] font-mono mt-2 leading-none">฿{formatCurrency(p.netPay)}</p></div>
                  <div className="bg-slate-50 w-12 h-12 rounded-2xl flex items-center justify-center text-[#0a2647] shadow-inner"><span className="text-xl font-black">→</span></div>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PayslipView;
