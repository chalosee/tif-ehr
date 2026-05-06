
import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { WEB_APP_URL } from '../services/SheetService';

interface LoginProps {
  onLogin: (user: User) => void;
  users: User[]; 
  cloudError?: string | null;
  onRetry?: () => void;
  onOffline?: () => void;
  isOfflineMode?: boolean;
}

const Login: React.FC<LoginProps> = ({ onLogin, users, cloudError, onRetry, onOffline, isOfflineMode }) => {
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const isUsingCloud = WEB_APP_URL !== '' && !isOfflineMode;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError('');
    
    setTimeout(() => {
      const cleanInputId = String(employeeId).trim();
      const cleanInputPass = String(password).trim();

      const user = users.find(u => String(u.id).trim() === cleanInputId);

      if (!user) {
        setLoginError(`ไม่พบรหัสพนักงาน "${cleanInputId}" ในระบบ`);
        setIsLoggingIn(false);
        return;
      }

      const dbPassword = String(user.password || '').trim();
      
      if (dbPassword === cleanInputPass) {
        onLogin(user);
      } else {
        setLoginError('รหัสผ่านไม่ถูกต้อง');
      }
      setIsLoggingIn(false);
    }, 400);
  };

  const openTestUrl = () => {
    window.open(`${WEB_APP_URL}?action=getEmployees`, '_blank');
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-12 bg-slate-100 font-['Kanit']">
      <div className="w-full max-w-sm bg-white p-8 sm:p-10 rounded-[3rem] shadow-2xl shadow-blue-200/50 border border-white">
        
        {/* Connection Diagnostics */}
        {cloudError && (
          <div className="mb-6 animate-in fade-in zoom-in duration-300">
            <div className="bg-red-50 border border-red-100 rounded-[2.5rem] p-6 text-center">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl animate-pulse">📡</span>
              </div>
              <h3 className="text-red-700 font-black text-xs uppercase tracking-wider mb-2">Error: Failed to Fetch</h3>
              
              <div className="text-[10px] text-red-500 text-left space-y-3 mb-4 bg-white/50 p-4 rounded-2xl border border-red-50">
                <p className="font-bold border-b border-red-100 pb-1">วิธีแก้ที่ได้ผลที่สุด:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>เปิดแอปใน <b>Incognito Mode</b> (หน้าต่างไม่ระบุตัวตน)</li>
                  <li>ตรวจสอบว่าตั้งค่า <b>Deploy &gt; Anyone</b> หรือยัง?</li>
                </ol>
                <button 
                  onClick={openTestUrl}
                  className="w-full py-1.5 mt-2 bg-white text-blue-600 border border-blue-200 rounded-lg font-bold hover:bg-blue-50 transition-colors"
                >
                  🔍 คลิกทดสอบเปิดลิงก์ API โดยตรง
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <button 
                  onClick={onRetry}
                  className="w-full py-3 bg-red-600 text-white text-[11px] font-black rounded-full hover:bg-red-700 active:scale-95 transition-all shadow-md"
                >
                  🔄 รีเฟรชการเชื่อมต่อ
                </button>
                <button 
                  onClick={onOffline}
                  className="w-full py-3 bg-slate-800 text-white text-[11px] font-black rounded-full hover:bg-black active:scale-95 transition-all"
                >
                  🚀 เข้าหน้า Demo (โหมดออฟไลน์)
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="text-center mb-8">
          <h1 className="text-4xl font-black text-slate-800 tracking-tighter italic">HR<span className="text-blue-600">CLOUD</span></h1>
          <p className="text-slate-400 mt-2 text-[10px] font-bold uppercase tracking-[0.3em]">ระบบจัดการโรงงานอัจฉริยะ</p>
        </div>

        {/* Connection Badge */}
        {!cloudError && (
          <div className="flex justify-center mb-8">
            <div className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center gap-2 border ${isUsingCloud && users.length > 0 ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isUsingCloud && users.length > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
              {isUsingCloud && users.length > 0 ? 'Cloud Connected' : (isOfflineMode ? 'Demo Mode' : 'Connecting...')}
            </div>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">ID พนักงาน</label>
            <input
              type="text"
              className="w-full px-6 py-4 rounded-[1.5rem] bg-slate-50 border-2 border-slate-50 focus:border-blue-500 focus:bg-white outline-none transition-all font-black text-lg text-slate-700"
              placeholder="10XXX"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5 relative">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">รหัสผ่าน</label>
            <input
              type={showPass ? "text" : "password"}
              className="w-full px-6 py-4 rounded-[1.5rem] bg-slate-50 border-2 border-slate-50 focus:border-blue-500 focus:bg-white outline-none transition-all font-black text-lg text-slate-700"
              placeholder="••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button 
              type="button" 
              onClick={() => setShowPass(!showPass)}
              className="absolute right-5 top-[38px] text-slate-300 hover:text-blue-600"
            >
              {showPass ? '👁️' : '🔒'}
            </button>
          </div>

          {loginError && (
            <div className="p-4 bg-red-50 text-red-600 text-[11px] font-black rounded-2xl text-center border border-red-100 animate-bounce">
              ⚠️ {loginError}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoggingIn || (users.length === 0 && !cloudError)}
            className={`w-full py-5 ${isLoggingIn || (users.length === 0 && !cloudError) ? 'bg-slate-300 cursor-not-allowed' : 'bg-slate-900 hover:bg-black shadow-xl shadow-slate-200'} text-white rounded-[1.5rem] font-black text-xl transition-all active:scale-95 flex items-center justify-center`}
          >
            {isLoggingIn ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                กำลังตรวจสอบ...
              </div>
            ) : 'เข้าสู่ระบบ'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
