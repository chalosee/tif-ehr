
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { User, UserRole, TimeRecord, LeaveRecord, RecordStatus, Announcement, ProductionRecord, ProductionPlan, Payslip, Holiday } from './types';
import { MOCK_USERS, MOCK_TIME_RECORDS, MOCK_LEAVE_RECORDS, MOCK_ANNOUNCEMENTS, MOCK_PRODUCTION_RECORDS, MOCK_PRODUCTION_PLANS, MOCK_PAYSLIPS } from './constants';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import TimeEntry from './components/TimeEntry';
import LeaveRequest from './components/LeaveRequest';
import History from './components/History';
import PayslipView from './components/PayslipView';
import Approval from './components/Approval';
import AdminSummary from './components/AdminSummary';
import AdminLeaveSummary from './components/AdminLeaveSummary';
import LeaveQuotas from './components/LeaveQuotas';
import AnnouncementsView from './components/AnnouncementsView';
import UserProfile from './components/UserProfile';
import ProductionCombined from './components/ProductionCombined';
import DailyDiary from './components/DailyDiary';
import AttendanceSummary from './components/AttendanceSummary';
import ProductionDashboard from './components/ProductionDashboard';
import ProductionMatrix from './components/ProductionMatrix';
import HolidayManager from './components/HolidayManager';
import { SheetService } from './services/SheetService';

type Screen = 'LOGIN' | 'DASHBOARD' | 'TIME_ENTRY' | 'LEAVE_REQUEST' | 'HISTORY' | 'PAYSLIP' | 'APPROVAL' | 'ADMIN_SUMMARY' | 'ADMIN_LEAVE_SUMMARY' | 'LEAVE_QUOTAS' | 'NEWS' | 'PROFILE' | 'PRODUCTION_CENTER' | 'DAILY_DIARY' | 'ATTENDANCE_SUMMARY' | 'PRODUCTION_DASHBOARD' | 'PRODUCTION_MATRIX' | 'HOLIDAY_MANAGER';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentScreen, setCurrentScreen] = useState<Screen>('LOGIN');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  
  const [statusModal, setStatusModal] = useState<{ show: boolean; title: string; message: string; type: 'success' | 'error' }>({
    show: false, title: '', message: '', type: 'success'
  });

  const [pendingBatch, setPendingBatch] = useState<{data: any[], month: string, year: string, period: string} | null>(null);

  const [allEmployees, setAllEmployees] = useState<User[]>([]);
  const [timeRecords, setTimeRecords] = useState<TimeRecord[]>([]);
  const [leaveRecords, setLeaveRecords] = useState<LeaveRecord[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [productionPlans, setProductionPlans] = useState<ProductionPlan[]>([]);
  const [productionRecords, setProductionRecords] = useState<ProductionRecord[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);

  const navigateTo = useCallback((screen: Screen) => {
    setCurrentScreen(screen);
    window.history.pushState({ screen }, '', '');
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [employees, times, leaves, news, slips, plans, prods, hols] = await Promise.all([
        SheetService.fetchEmployees(), SheetService.fetchTimeRecords(), SheetService.fetchLeaveRecords(),
        SheetService.fetchAnnouncements(), SheetService.fetchPayslips(), SheetService.fetchProductionPlans(), 
        SheetService.fetchProductionRecords(), SheetService.fetchHolidays()
      ]);
      setAllEmployees(employees); 
      setTimeRecords(times); 
      setLeaveRecords(leaves); 
      setAnnouncements(news);
      setPayslips(slips); 
      setProductionPlans(plans); 
      setProductionRecords(prods);
      setHolidays(hols);
      setIsOfflineMode(false);
      setCloudError(null);
    } catch (err) {
      console.error("Load Data Error:", err);
      setCloudError('Cloud Connection Failed');
      setAllEmployees(MOCK_USERS); setTimeRecords(MOCK_TIME_RECORDS); setIsOfflineMode(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    navigateTo('DASHBOARD');
  };

  const showAppStatus = (title: string, message: string, type: 'success' | 'error' = 'success') => {
    setStatusModal({ show: true, title, message, type });
  };

  const handleSubmission = async (action: string, data: any, screen: Screen, successMsg: string, loadingLabel: string) => {
    setIsSubmitting(true);
    setProgressLabel(loadingLabel);
    try {
      const success = await SheetService.postToCloud(action, { ...data, id: data.id || `REC-${Date.now()}` });
      if (success) {
        await loadData();
        showAppStatus('ดำเนินการสำเร็จ', successMsg);
        return true;
      } else {
        showAppStatus('ขออภัย', 'ไม่สามารถบันทึกข้อมูลลง Cloud ได้ในขณะนี้', 'error');
        return false;
      }
    } finally { 
      setIsSubmitting(false); 
      setProgressLabel('');
    }
  };

  const handleDeleteTimeRecord = async (userId: string, date: string) => {
    setIsSubmitting(true);
    setProgressLabel('กำลังลบข้อมูลลงเวลา...');
    try {
      const success = await SheetService.deleteTimeRecord(userId, date);
      if (success) {
        await loadData();
        showAppStatus('ลบข้อมูลสำเร็จ', `ลบการลงเวลาของวันที่ ${date} เรียบร้อยแล้ว`);
      } else {
        showAppStatus('ขออภัย', 'ลบข้อมูลไม่สำเร็จ', 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteLeaveRecord = async (userId: string, date: string) => {
    setIsSubmitting(true);
    setProgressLabel('กำลังลบข้อมูลการลา...');
    try {
      const success = await SheetService.deleteLeaveRecord(userId, date);
      if (success) {
        await loadData();
        showAppStatus('ลบข้อมูลสำเร็จ', `ลบประวัติการลาของวันที่ ${date} เรียบร้อยแล้ว`);
      } else {
        showAppStatus('ขออภัย', 'ลบข้อมูลไม่สำเร็จ', 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    setIsSubmitting(true);
    setProgressLabel('กำลังลบวันหยุด...');
    try {
      const success = await SheetService.deleteHoliday(id);
      if (success) {
        await loadData();
        showAppStatus('ลบวันหยุดสำเร็จ', 'ข้อมูลวันหยุดถูกลบเรียบร้อยแล้ว');
      } else {
        showAppStatus('ขออภัย', 'ลบข้อมูลไม่สำเร็จ', 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeBatchSending = async () => {
    if (!pendingBatch) return;
    const { data, month, year, period } = pendingBatch;
    setPendingBatch(null);
    setIsSubmitting(true);
    setProgressPercent(0);
    
    let successCount = 0;
    const batchId = Date.now();

    try {
      for (let i = 0; i < data.length; i++) {
        const d = data[i];
        setProgressPercent(Math.round(((i + 1) / data.length) * 100));
        setProgressLabel(`กำลังส่งสลิป [${i + 1}/${data.length}]: ${d.name}`);

        // บันทึกสลิปโดยใช้ค่าสุทธิที่คำนวณมาแล้วจาก Master Payroll (d) โดยตรง
        const singlePayslip = {
          id: `PS-${batchId}-${d.id}`,
          docno: `PS-${year}-${month}-${d.id}`,
          userid: String(d.id),
          month: month,
          year: year,
          period: period,
          issuedate: new Date().toLocaleDateString('th-TH'),
          issuetime: new Date().toLocaleTimeString('th-TH'),
          salary: Number(d.totalSalary || 0), 
          reward: Number(d.incentive || 0),
          allowance: Number(d.allowance || 0),
          ss: Number(d.sss || 0),
          tax: Number(d.pnd1 || 0),
          loan: Number(d.studentLoan || 0),
          other: Number(d.adjPlus - d.adjMinus || 0), 
          totalincome: Number(d.totalGross || 0), // ใช้ยอดรวมรายได้ที่คำนวณมาแล้ว
          totaldeduction: Number(d.totalDeduction || 0), // ใช้ยอดหักรวมที่คำนวณมาแล้ว
          netpay: Number(d.netPay || 0), // ใช้ยอดสุทธิที่คำนวณมาแล้ว
          note: d.remark || ''
        };

        const success = await SheetService.postToCloud('Payslips', singlePayslip);
        if (success) successCount++;
        await new Promise(r => setTimeout(r, 200));
      }

      showAppStatus('ส่งสลิปเรียบร้อย', `บันทึก Payroll และส่งสลิปแล้ว ${successCount} รายการ`);
      await loadData();
      navigateTo('DASHBOARD');
    } catch (err) {
      showAppStatus('เกิดข้อผิดพลาด', String(err), 'error');
    } finally {
      setIsSubmitting(false);
      setProgressLabel('');
      setProgressPercent(0);
    }
  };

  const isDesktopAdmin = currentUser?.role === UserRole.ADMIN || currentUser?.role === UserRole.SUPERVISOR;
  const containerClass = isDesktopAdmin 
    ? "max-w-md md:max-w-4xl lg:max-w-6xl mx-auto h-screen bg-white relative font-['Kanit'] shadow-2xl overflow-hidden border-x"
    : "max-w-md mx-auto h-screen bg-white relative font-['Kanit'] shadow-2xl overflow-hidden border-x";

  return (
    <div className={containerClass}>
      {(isLoading || isSubmitting) && (
        <div className="fixed inset-0 bg-slate-900/90 z-[9999] flex flex-col items-center justify-center backdrop-blur-md">
          <div className="bg-white p-8 rounded-[3rem] shadow-2xl flex flex-col items-center text-center max-w-[85%] animate-in zoom-in duration-300 border border-slate-100">
            <div className="relative mb-6">
              <div className="w-20 h-20 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center text-2xl">{isSubmitting ? '📨' : '⚙️'}</div>
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">{isSubmitting ? 'กำลังดำเนินการ...' : 'กำลังโหลดข้อมูล'}</h3>
            <p className="text-[10px] text-blue-600 font-black uppercase tracking-widest bg-blue-50 px-4 py-1 rounded-full mb-4">{progressLabel || 'กรุณารอสักครู่...'}</p>
          </div>
        </div>
      )}

      {statusModal.show && (
        <div className="fixed inset-0 bg-slate-900/40 z-[10000] flex items-center justify-center p-6 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-xs rounded-[3rem] shadow-2xl p-8 text-center border border-white">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl ${statusModal.type === 'success' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
              {statusModal.type === 'success' ? '✅' : '❌'}
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2 italic">{statusModal.title}</h3>
            <p className="text-slate-500 text-xs font-bold leading-relaxed mb-6">{statusModal.message}</p>
            <button onClick={() => setStatusModal({ ...statusModal, show: false })} className={`w-full py-3 rounded-2xl font-black text-white shadow-lg active:scale-95 transition-all ${statusModal.type === 'success' ? 'bg-emerald-600 shadow-emerald-50' : 'bg-rose-600 shadow-rose-50'}`}>ตกลง</button>
          </div>
        </div>
      )}

      {pendingBatch && (
        <div className="fixed inset-0 bg-slate-900/70 z-[9998] flex items-center justify-center p-6 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white w-full rounded-[3rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300 border border-white">
              <div className="bg-[#0a2647] p-8 text-white text-center relative">
                 <h3 className="text-2xl font-black italic tracking-tighter uppercase">ยืนยัน Master Payroll</h3>
              </div>
              <div className="p-8 space-y-6 text-center">
                 <p className="text-sm font-bold text-blue-600 italic">ส่งสลิปทั้งหมด {pendingBatch.data.length} รายการ</p>
                 <div className="flex flex-col gap-3">
                    <button onClick={executeBatchSending} className="w-full py-5 bg-blue-700 text-white rounded-2xl font-black text-lg shadow-xl shadow-blue-100 active:scale-95 transition-all">ยืนยันและเริ่มส่งสลิป</button>
                    <button onClick={() => setPendingBatch(null)} className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-lg active:scale-95 transition-all">ยกเลิก</button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {(() => {
        if (!currentUser && currentScreen !== 'LOGIN') return <Login onLogin={handleLogin} users={allEmployees} cloudError={cloudError} onRetry={loadData} onOffline={() => setIsOfflineMode(true)} isOfflineMode={isOfflineMode} />;
        switch (currentScreen) {
          case 'LOGIN': return <Login onLogin={handleLogin} users={allEmployees} cloudError={cloudError} onRetry={loadData} onOffline={() => setIsOfflineMode(true)} isOfflineMode={isOfflineMode} />;
          case 'DASHBOARD': return <Dashboard user={currentUser!} onNavigate={navigateTo} onLogout={() => setCurrentUser(null)} onSync={loadData} />;
          case 'TIME_ENTRY': return <TimeEntry user={currentUser!} onSubmit={(r) => handleSubmission('TimeRecords', { ...r, status: RecordStatus.APPROVED }, 'DASHBOARD', 'บันทึกการลงเวลาทำงานสำเร็จ', 'กำลังบันทึกเวลา...')} userRecords={timeRecords.filter(r => String(r.userId) === String(currentUser!.id))} onBack={() => navigateTo('DASHBOARD')} onUpdate={()=>{}} />;
          case 'LEAVE_REQUEST': return <LeaveRequest user={currentUser!} leaveHistory={leaveRecords.filter(r => String(r.userId) === String(currentUser!.id))} holidays={holidays} onSubmit={(r) => handleSubmission('LeaveRecords', { ...r, status: RecordStatus.PENDING }, 'DASHBOARD', 'ส่งคำขอลาสำเร็จ กรุณารอหัวหน้าอนุมัติ', 'กำลังส่งใบลา...')} onBack={() => navigateTo('DASHBOARD')} isLoading={isSubmitting} />;
          case 'HISTORY': return <History user={currentUser!} timeRecords={timeRecords.filter(r => String(r.userId) === String(currentUser!.id))} leaveRecords={leaveRecords.filter(r => String(r.userId) === String(currentUser!.id))} onBack={() => navigateTo('DASHBOARD')} />;
          case 'LEAVE_QUOTAS': return <LeaveQuotas user={currentUser!} leaveRecords={leaveRecords.filter(r => String(r.userId) === String(currentUser!.id))} holidays={holidays} onBack={() => navigateTo('DASHBOARD')} />;
          case 'ATTENDANCE_SUMMARY': return <AttendanceSummary user={currentUser!} allUsers={allEmployees} timeRecords={timeRecords} leaveRecords={leaveRecords} holidays={holidays} onBack={() => navigateTo('DASHBOARD')} onDeleteRecord={handleDeleteTimeRecord} onDeleteLeave={handleDeleteLeaveRecord} />;
          case 'PAYSLIP': return <PayslipView userId={currentUser!.id} employees={allEmployees} payslips={payslips.filter(p => String(p.userId) === String(currentUser!.id))} timeRecords={timeRecords} leaveRecords={leaveRecords} onBack={() => navigateTo('DASHBOARD')} />;
          case 'APPROVAL': return <Approval allUsers={allEmployees} timeRecords={timeRecords.filter(r => r.status === RecordStatus.PENDING)} leaveRecords={leaveRecords.filter(r => r.status === RecordStatus.PENDING)} onUpdateStatus={async (id, type, status, comment) => {
                const list = type === 'time' ? timeRecords : leaveRecords;
                const record = list.find(r => String(r.id) === String(id));
                if (record) {
                  const success = await SheetService.postToCloud(type === 'time' ? 'TimeRecords' : 'LeaveRecords', { ...record, status, comment });
                  if (success) await loadData();
                }
          }} onBack={() => navigateTo('DASHBOARD')} />;
          case 'ADMIN_SUMMARY': return <AdminSummary users={allEmployees} timeRecords={timeRecords} leaveRecords={leaveRecords} holidays={holidays} onConfirm={(data, month, year, period) => setPendingBatch({ data, month, year, period })} onBack={() => navigateTo('DASHBOARD')} />;
          case 'ADMIN_LEAVE_SUMMARY': return <AdminLeaveSummary users={allEmployees} leaveRecords={leaveRecords} holidays={holidays} onUpdateUser={async (u) => {
              setIsSubmitting(true); setProgressLabel('กำลังบันทึกสิทธิการลา...');
              const payload = { ...u, sick_leave_quota: u.leaveQuotas.sick, personal_leave_quota: u.leaveQuotas.personal, vacation_leave_quota: u.leaveQuotas.vacation };
              await SheetService.postToCloud('Employees', payload); 
              showAppStatus('อัปเดตสำเร็จ', 'แก้ไขสิทธิการลาเรียบร้อย'); await loadData(); setIsSubmitting(false);
          }} onBack={() => navigateTo('DASHBOARD')} />;
          case 'PROFILE': return <UserProfile user={currentUser!} isAdmin={currentUser!.role === UserRole.ADMIN} onUpdate={async (u) => {
              setIsSubmitting(true); setProgressLabel('กำลังบันทึกโปรไฟล์...');
              await SheetService.postToCloud('Employees', u); showAppStatus('อัปเดตสำเร็จ', 'แก้ไขข้อมูลเรียบร้อย'); await loadData(); setIsSubmitting(false);
          }} onBack={() => navigateTo('DASHBOARD')} />;
          case 'PRODUCTION_CENTER': return <ProductionCombined user={currentUser!} plans={productionPlans} records={productionRecords} holidays={holidays} allUsers={allEmployees} timeRecords={timeRecords} onSaveOutput={async (r) => handleSubmission('ProductionRecords', r, 'PRODUCTION_CENTER', 'บันทึกยอดผลผลิตสำเร็จ', 'กำลังบันทึก...')} onSavePlan={async (p) => handleSubmission('ProductionPlans', p, 'PRODUCTION_CENTER', 'บันทึกแผนงานสำเร็จ', 'กำลังบันทึก...')} onDeletePlan={SheetService.deleteProductionPlan} onDeleteRecord={SheetService.deleteProductionRecord} onBack={() => navigateTo('DASHBOARD')} />;
          case 'PRODUCTION_DASHBOARD': return <ProductionDashboard plans={productionPlans} records={productionRecords} onNavigateMatrix={() => navigateTo('PRODUCTION_MATRIX')} onBack={() => navigateTo('DASHBOARD')} />;
          case 'PRODUCTION_MATRIX': return <ProductionMatrix records={productionRecords} onBack={() => navigateTo('PRODUCTION_DASHBOARD')} />;
          case 'HOLIDAY_MANAGER': return <HolidayManager holidays={holidays} isAdmin={currentUser!.role === UserRole.ADMIN} onAdd={async (h) => {
              setIsSubmitting(true); setProgressLabel('กำลังบันทึกวันหยุด...');
              await SheetService.postToCloud('Holidays', { ...h, id: `HOL-${Date.now()}` }); 
              showAppStatus('สำเร็จ', 'บันทึกเรียบร้อย'); await loadData(); setIsSubmitting(false);
          }} onDelete={handleDeleteHoliday} onBack={() => navigateTo('DASHBOARD')} />;
          case 'NEWS': return <AnnouncementsView announcements={announcements} isAdmin={currentUser!.role === UserRole.ADMIN} onAdd={async (n) => {
              setIsSubmitting(true); setProgressLabel('กำลังบันทึกประกาศ...');
              await SheetService.postToCloud('Announcements', n); showAppStatus('สำเร็จ', 'ประกาศข่าวสำเร็จ'); await loadData(); setIsSubmitting(false);
          }} onBack={() => navigateTo('DASHBOARD')} />;
          case 'DAILY_DIARY': return <DailyDiary user={currentUser!} records={timeRecords.filter(r => String(r.userId) === String(currentUser!.id))} onBack={() => navigateTo('DASHBOARD')} />;
          default: return <Dashboard user={currentUser!} onNavigate={navigateTo} onLogout={() => setCurrentUser(null)} onSync={loadData} />;
        }
      })()}
    </div>
  );
};

export default App;
