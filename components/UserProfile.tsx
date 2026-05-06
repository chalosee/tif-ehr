
import React, { useState, useEffect, useCallback } from 'react';
import { User, UserRole } from '../types';

interface UserProfileProps {
  user: User;
  isAdmin: boolean;
  onUpdate: (updatedUser: User) => void;
  onBack: () => void;
}

// ย้าย InfoRow ออกมาข้างนอกเพื่อให้ Component คงที่ ไม่ Re-render ใหม่ทุกครั้งที่พิมพ์ (แก้ปัญหา Focus หลุด)
const InfoRow = React.memo(({ label, value, icon, field, type = 'text', readOnly = false, isEditing, formData, onChange }: any) => {
  const isLockedField = field && ['id', 'role', 'position', 'department', 'employmentType', 'startDate', 'baseWage'].includes(field);
  const effectiveReadOnly = readOnly || isLockedField;

  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-50 last:border-0">
      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-xl shadow-inner shrink-0">
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
        {isEditing && field && !effectiveReadOnly ? (
          <input
            className="w-full mt-1 p-2 bg-blue-50 border border-blue-100 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-blue-400 outline-none"
            value={(formData[field as keyof User] as any) || ''}
            onChange={(e) => onChange(field, e.target.value)}
            type={type}
          />
        ) : (
          <div className="flex items-center gap-2">
            <p className={`text-sm font-black ${effectiveReadOnly && isEditing ? 'text-slate-300 italic' : 'text-slate-800'}`}>
              {value || '-'}
            </p>
            {effectiveReadOnly && isEditing && isLockedField && (
              <span className="text-[8px] bg-slate-50 text-slate-300 px-1.5 py-0.5 rounded font-black uppercase tracking-tighter">Locked</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

const AVATARS = [
  { icon: '👨', label: 'ผู้ชาย' },
  { icon: '👩', label: 'ผู้หญิง' },
  { icon: '👶', label: 'เด็ก' },
  { icon: '👴', label: 'คนแก่' },
  { icon: '🐶', label: 'น้องหมา' },
  { icon: '🐱', label: 'น้องแมว' }
];

const COLORS = [
  { bg: 'from-blue-400 to-blue-600', name: 'Blue' },
  { bg: 'from-rose-400 to-rose-600', name: 'Pink' },
  { bg: 'from-amber-400 to-amber-600', name: 'Yellow' },
  { bg: 'from-emerald-400 to-emerald-600', name: 'Green' },
  { bg: 'from-purple-400 to-purple-600', name: 'Purple' },
  { bg: 'from-indigo-400 to-indigo-600', name: 'Indigo' }
];

const UserProfile: React.FC<UserProfileProps> = ({ user, isAdmin, onUpdate, onBack }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<User>(user);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  
  // Profile UI State
  const [selectedIcon, setSelectedIcon] = useState('👷');
  const [selectedBg, setSelectedBg] = useState('from-indigo-400 to-indigo-600');

  useEffect(() => {
    setFormData(user);
    if (user.role === UserRole.ADMIN) setSelectedIcon('👸');
    else if (user.role === UserRole.SUPERVISOR) setSelectedIcon('👨‍💼');
    else setSelectedIcon('👷');
  }, [user]);

  const handleInputChange = useCallback((field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  const formatDisplayDate = (dateStr?: string) => {
    if (!dateStr || dateStr === 'undefined' || dateStr === 'null' || dateStr === '-' || dateStr === '') return '-';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr; 
      return date.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch { return dateStr; }
  };

  const calculateAge = (birthDate?: string) => {
    if (!birthDate || birthDate === '-' || birthDate === '') return '-';
    try {
      const birth = new Date(birthDate);
      if (isNaN(birth.getTime())) return '-';
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
      return age >= 0 ? age : '-';
    } catch { return '-'; }
  };

  const handleSave = () => {
    onUpdate(formData);
    setIsEditing(false);
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case UserRole.ADMIN: return { label: 'ผู้ดูแลระบบ', color: 'bg-purple-100 text-purple-700' };
      case UserRole.SUPERVISOR: return { label: 'หัวหน้างาน', color: 'bg-blue-100 text-blue-700' };
      default: return { label: 'พนักงาน', color: 'bg-slate-100 text-slate-700' };
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 font-['Kanit']">
      <div className="p-4 bg-indigo-900 text-white flex items-center sticky top-0 z-20 shadow-lg">
        <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
        <h2 className="text-xl font-bold italic">PROFILE <span className="text-indigo-400">DATA</span></h2>
        <button 
          onClick={() => isEditing ? handleSave() : setIsEditing(true)} 
          className="ml-auto bg-white/20 px-5 py-2 rounded-2xl text-xs font-black active:scale-95 transition-all flex items-center gap-2"
        >
          {isEditing ? '💾 บันทึก' : '✏️ แก้ไข'}
        </button>
      </div>

      <div className="p-4 space-y-6 flex-1 overflow-y-auto pb-24">
        {/* Header Profile Card */}
        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 flex flex-col items-center text-center relative overflow-hidden">
          <div className="absolute top-0 right-0">
             <button 
               onClick={() => isAdmin && setFormData({ ...formData, isActive: !formData.isActive })}
               disabled={!isEditing || !isAdmin}
               className={`px-6 py-2 rounded-bl-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all ${formData.isActive ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'} ${isEditing && isAdmin ? 'animate-pulse cursor-pointer' : ''}`}
             >
               {formData.isActive ? 'ใช้งานปกติ' : 'พ้นสภาพ'}
             </button>
          </div>
          
          <div className="relative">
            <div className={`w-28 h-28 bg-gradient-to-tr ${selectedBg} rounded-full flex items-center justify-center text-5xl mb-4 border-4 border-white shadow-xl transition-all`}>
               {selectedIcon}
            </div>
            {isEditing && (
              <button 
                onClick={() => setShowAvatarPicker(true)}
                className="absolute bottom-4 right-0 w-10 h-10 bg-indigo-600 text-white rounded-full border-2 border-white flex items-center justify-center shadow-lg animate-bounce"
              >
                📸
              </button>
            )}
          </div>

          <h3 className="text-2xl font-black text-slate-800 leading-tight">{formData.name}</h3>
          <p className="text-indigo-600 font-bold mt-1">ชื่อเล่น: {formData.nickname || '-'}</p>
          
          <div className="flex flex-wrap justify-center gap-2 mt-5">
            <div className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-[10px] font-black rounded-xl border uppercase shadow-sm ${getRoleBadge(user.role).color}`}>
              {getRoleBadge(user.role).label}
            </div>
            <div className="inline-flex items-center px-4 py-1.5 bg-slate-50 text-slate-500 text-[10px] font-black rounded-xl border border-slate-100 uppercase shadow-sm">
              🏭 {user.department}
            </div>
          </div>
        </div>

        {/* Info Sections */}
        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
             <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
             <h4 className="text-xs font-black text-indigo-900 uppercase tracking-widest">ข้อมูลส่วนตัว</h4>
          </div>
          <div className="p-6 space-y-1">
            <InfoRow label="รหัสพนักงาน" value={formData.id} icon="🆔" field="id" isEditing={isEditing} formData={formData} onChange={handleInputChange} />
            <InfoRow label="ชื่อ-นามสกุล" value={formData.name} icon="👤" field="name" isEditing={isEditing} formData={formData} onChange={handleInputChange} />
            <InfoRow label="เลขบัตรประชาชน" value={formData.idCard} icon="💳" field="idCard" isEditing={isEditing} formData={formData} onChange={handleInputChange} />
            <InfoRow 
               label="วันเกิด" 
               value={formData.birthDate ? `${formatDisplayDate(formData.birthDate)} (อายุ ${calculateAge(formData.birthDate)} ปี)` : '-'} 
               icon="🎂" 
               field="birthDate" 
               type="date" 
               isEditing={isEditing} formData={formData} onChange={handleInputChange}
            />
            <div className="grid grid-cols-2 gap-4 pt-2">
              <InfoRow label="หมู่เลือด" value={formData.bloodType} icon="🩸" field="bloodType" isEditing={isEditing} formData={formData} onChange={handleInputChange} />
              <InfoRow label="สัญชาติ" value={formData.nationality} icon="🚩" field="nationality" isEditing={isEditing} formData={formData} onChange={handleInputChange} />
            </div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
             <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
             <h4 className="text-xs font-black text-indigo-900 uppercase tracking-widest">ข้อมูลติดต่อ</h4>
          </div>
          <div className="p-6">
            <InfoRow label="เบอร์โทรศัพท์" value={formData.phone} icon="📱" field="phone" isEditing={isEditing} formData={formData} onChange={handleInputChange} />
            <InfoRow label="ที่อยู่ปัจจุบัน" value={formData.address} icon="🏠" field="address" isEditing={isEditing} formData={formData} onChange={handleInputChange} />
            
            <div className="mt-8 p-6 bg-rose-50 rounded-[2rem] border border-rose-100 relative">
              <p className="text-[10px] font-black text-rose-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                 🚨 ติดต่อกรณีฉุกเฉิน
              </p>
              <InfoRow label="ชื่อผู้ติดต่อฉุกเฉิน" value={formData.emergencyContact} icon="🤝" field="emergencyContact" isEditing={isEditing} formData={formData} onChange={handleInputChange} />
              <InfoRow label="เบอร์โทรฉุกเฉิน" value={formData.emergencyPhone} icon="☎️" field="emergencyPhone" isEditing={isEditing} formData={formData} onChange={handleInputChange} />
            </div>
          </div>
        </div>
      </div>

      {/* Avatar Picker Modal */}
      {showAvatarPicker && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-sm rounded-[3rem] shadow-2xl overflow-hidden border border-white animate-in zoom-in duration-300">
              <div className="p-8 bg-indigo-700 text-white text-center">
                 <h3 className="text-xl font-black italic uppercase tracking-tighter">Choose Avatar</h3>
                 <p className="text-[10px] font-bold opacity-70 tracking-widest mt-1 uppercase">เลือกตัวละครและสีพื้นหลัง</p>
              </div>
              <div className="p-6 space-y-6">
                 {/* Color Picker */}
                 <div className="space-y-2">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">เลือกสีพื้นหลัง</p>
                    <div className="flex justify-between">
                       {COLORS.map(c => (
                         <button 
                           key={c.name} 
                           onClick={() => setSelectedBg(c.bg)}
                           className={`w-10 h-10 rounded-full bg-gradient-to-tr ${c.bg} border-4 transition-all ${selectedBg === c.bg ? 'border-indigo-900 scale-110 shadow-lg' : 'border-white'}`}
                         />
                       ))}
                    </div>
                 </div>

                 {/* Avatar Icons */}
                 <div className="space-y-2">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">เลือกไอคอน</p>
                    <div className="grid grid-cols-3 gap-3">
                       {AVATARS.map(a => (
                         <button 
                           key={a.label} 
                           onClick={() => setSelectedIcon(a.icon)}
                           className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-1 ${selectedIcon === a.icon ? 'bg-indigo-50 border-indigo-600 shadow-md' : 'bg-slate-50 border-transparent text-slate-400'}`}
                         >
                           <span className="text-3xl">{a.icon}</span>
                           <span className="text-[9px] font-bold">{a.label}</span>
                         </button>
                       ))}
                    </div>
                 </div>

                 <button 
                   onClick={() => setShowAvatarPicker(false)}
                   className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-xl active:scale-95 transition-all"
                 >
                   ตกลง
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default UserProfile;
