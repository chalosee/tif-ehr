
import React from 'react';
import { User, UserRole } from '../types';

interface DashboardProps {
  user: User;
  onNavigate: (screen: any) => void;
  onLogout: () => void;
  dbId?: string;
  onSync?: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onNavigate, onLogout, dbId, onSync }) => {
  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Header */}
      <div className="bg-blue-600 text-white p-6 rounded-b-3xl shadow-lg">
        <div className="flex justify-between items-start mb-6">
          <div onClick={() => onNavigate('PROFILE')} className="cursor-pointer">
            <p className="text-blue-100 text-sm">ยินดีต้อนรับ,</p>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              {user.name} <span className="text-sm bg-blue-500 px-2 py-0.5 rounded-full font-normal">แก้ไขโปรไฟล์</span>
            </h2>
          </div>
          <button 
            onClick={onLogout}
            className="p-2 bg-blue-500 rounded-full hover:bg-blue-400 active:scale-90 transition-all"
            title="ออกจากระบบ"
          >
            🚪
          </button>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/20 p-3 rounded-xl">
            <p className="text-xs opacity-80">แผนก</p>
            <p className="font-semibold text-sm">{user.department}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-xl">
            <p className="text-xs opacity-80">ประเภทจ้าง</p>
            <p className="font-semibold text-sm">{user.employmentType}</p>
          </div>
        </div>
      </div>

      {/* Sync Button for Admin */}
      {user.role === UserRole.ADMIN && onSync && (
        <div className="px-6 mt-4">
          <button 
            onClick={onSync}
            className="w-full bg-indigo-700 text-white p-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all"
          >
            <span>☁️</span>
            <span>ซิงค์ข้อมูลกับ Cloud Database</span>
          </button>
        </div>
      )}

      {/* Daily Diary Shortcut */}
      <div className="px-6 mt-4">
        <button 
          onClick={() => onNavigate('DAILY_DIARY')}
          className="w-full bg-emerald-600 text-white p-5 rounded-2xl font-black shadow-lg flex items-center gap-4 active:scale-95 transition-all text-lg"
        >
          <span className="text-3xl">📒</span>
          <div className="text-left">
            <p className="leading-none">วันนี้ฉันทำอะไรไปแล้ว?</p>
            <p className="text-xs font-normal text-emerald-100 mt-1 uppercase tracking-widest">สรุปผลงาน & รายได้วันนี้</p>
          </div>
        </button>
      </div>

      {/* Menus */}
      <div className="flex-1 p-6 overflow-y-auto pb-20">
        <h3 className="text-gray-600 font-medium mb-4 uppercase text-xs tracking-wider">เมนูหลัก</h3>
        <div className="grid grid-cols-2 gap-4 mb-8">
          <MenuButton icon="⏰" label="ลงเวลางาน" color="bg-orange-500" onClick={() => onNavigate('TIME_ENTRY')} />
          <MenuButton icon="🗓️" label="สรุปการเข้างาน" color="bg-blue-500" onClick={() => onNavigate('ATTENDANCE_SUMMARY')} />
          <MenuButton icon="📅" label="ลางาน" color="bg-green-500" onClick={() => onNavigate('LEAVE_REQUEST')} />
          <MenuButton icon="🏭" label="แผน & ผลผลิต" color="bg-cyan-600" onClick={() => onNavigate('PRODUCTION_CENTER')} />
          <MenuButton icon="📈" label="Dashboard ผลิต" color="bg-indigo-600" onClick={() => onNavigate('PRODUCTION_DASHBOARD')} />
          <MenuButton icon="📊" label="สิทธิคงเหลือ" color="bg-cyan-500" onClick={() => onNavigate('LEAVE_QUOTAS')} />
          <MenuButton icon="📋" label="ประวัติของฉัน" color="bg-indigo-500" onClick={() => onNavigate('HISTORY')} />
          <MenuButton icon="💵" label="สลิปเงินเดือน" color="bg-emerald-500" onClick={() => onNavigate('PAYSLIP')} />
          <MenuButton icon="📢" label="ข่าวสารบริษัท" color="bg-yellow-500" onClick={() => onNavigate('NEWS')} />
          <MenuButton icon="🚩" label="วันหยุดนักขัตฤกษ์" color="bg-rose-500" onClick={() => onNavigate('HOLIDAY_MANAGER')} />
        </div>

        {(user.role === UserRole.SUPERVISOR || user.role === UserRole.ADMIN) && (
          <>
            <h3 className="text-gray-600 font-medium mb-4 uppercase text-xs tracking-wider">เมนูหัวหน้างาน / แอดมิน</h3>
            <div className="grid grid-cols-1 gap-4 mb-8">
              <MenuButton icon="✅" label="การอนุมัติ (รอตรวจ)" color="bg-red-500" onClick={() => onNavigate('APPROVAL')} full />
              {user.role === UserRole.ADMIN && (
                <>
                  <MenuButton icon="💰" label="สรุปจ่ายเงินรายเดือน" color="bg-purple-600" onClick={() => onNavigate('ADMIN_SUMMARY')} full />
                  <MenuButton icon="📊" label="สรุปสิทธิวันลา (ทั้งหมด)" color="bg-teal-600" onClick={() => onNavigate('ADMIN_LEAVE_SUMMARY')} full />
                </>
              )}
            </div>
          </>
        )}
      </div>

      <div className="p-4 bg-gray-100 border-t border-gray-200 flex flex-col items-center">
        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">System Online</p>
      </div>
    </div>
  );
};

const MenuButton: React.FC<{ icon: string; label: string; color: string; onClick: () => void; full?: boolean }> = ({ icon, label, color, onClick, full }) => (
  <button 
    onClick={onClick}
    className={`${color} ${full ? 'w-full' : ''} btn-large text-white shadow-md hover:opacity-90 active:scale-95 text-sm sm:text-base`}
  >
    <span className="text-2xl">{icon}</span>
    <span className="font-medium">{label}</span>
  </button>
);

export default Dashboard;
