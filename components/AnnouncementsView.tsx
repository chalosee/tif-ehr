import React, { useState } from 'react';
import { Announcement } from '../types';

interface AnnouncementsViewProps {
  announcements: Announcement[];
  isAdmin: boolean;
  onAdd: (news: Omit<Announcement, 'id'>) => void;
  onBack: () => void;
}

const CATEGORIES = [
  { value: 'General', label: '📢 ทั่วไป (General)' },
  { value: 'Holiday', label: '📅 วันหยุด (Holiday)' },
  { value: 'Safety', label: '🛡️ ความปลอดภัย (Safety)' },
  { value: 'Event', label: '🎉 กิจกรรม (Event)' }
];

const CATEGORY_LABELS: Record<string, string> = {
  'General': 'ทั่วไป',
  'Holiday': 'วันหยุด',
  'Safety': 'ความปลอดภัย',
  'Event': 'กิจกรรม'
};

const AnnouncementsView: React.FC<AnnouncementsViewProps> = ({ announcements, isAdmin, onAdd, onBack }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) return;

    onAdd({
      title,
      content,
      category,
      date: new Date().toISOString().split('T')[0]
    });
    
    // Reset and close
    setShowAddForm(false);
    setTitle('');
    setContent('');
    setCategory('General');
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Holiday': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'Safety': return 'bg-red-100 text-red-700 border-red-200';
      case 'Event': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'General':
      default: return 'bg-blue-100 text-blue-700 border-blue-200';
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-100">
      {/* Header */}
      <div className="p-4 bg-[#0a2647] text-white flex items-center sticky top-0 z-20 shadow-lg">
        <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
        <h2 className="text-xl font-bold">ข่าวสาร & ประกาศ</h2>
      </div>

      <div className="p-4 space-y-4 flex-1 overflow-y-auto pb-10">
        {isAdmin && (
          <button 
            onClick={() => setShowAddForm(!showAddForm)}
            className={`w-full p-4 rounded-2xl font-bold transition-all shadow-sm flex items-center justify-center gap-2 ${
              showAddForm 
              ? 'bg-red-50 text-red-600 border-2 border-red-200' 
              : 'bg-white text-blue-600 border-2 border-dashed border-blue-300'
            }`}
          >
            {showAddForm ? (
              <><span>✕</span> ยกเลิกการเขียน</>
            ) : (
              <><span>➕</span> สร้างประกาศใหม่</>
            )}
          </button>
        )}

        {/* Add Announcement Form */}
        {showAddForm && (
          <form 
            onSubmit={handleSubmit} 
            className="bg-white p-6 rounded-2xl shadow-xl space-y-5 border border-blue-100 animate-in slide-in-from-top duration-300"
          >
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <span className="text-blue-500 text-xl">📝</span> เขียนประกาศใหม่
            </h3>
            
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5 tracking-wider">หัวข้อประกาศ</label>
              <input 
                type="text"
                value={title} 
                onChange={e => setTitle(e.target.value)} 
                className="w-full p-3.5 bg-gray-50 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-sm" 
                placeholder="ระบุหัวข้อข่าวที่ชัดเจน" 
                required 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5 tracking-wider">หมวดหมู่ประกาศ (Dropdown)</label>
              <div className="relative">
                <select 
                  value={category} 
                  onChange={e => setCategory(e.target.value)} 
                  className="w-full p-3.5 bg-gray-50 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 appearance-none outline-none cursor-pointer pr-10 text-sm"
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                  ▼
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5 tracking-wider">รายละเอียด</label>
              <textarea 
                value={content} 
                onChange={e => setContent(e.target.value)} 
                className="w-full p-3.5 bg-gray-50 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 h-32 outline-none transition-all resize-none text-sm" 
                placeholder="ระบุรายละเอียดประกาศที่นี่..." 
                required 
              />
            </div>

            <button 
              type="submit" 
              className="w-full bg-[#0a2647] text-white py-4 rounded-xl font-bold shadow-lg active:scale-[0.98] transition-all hover:bg-blue-900"
            >
              🚀 ยืนยันการส่งประกาศ
            </button>
          </form>
        )}

        {/* List of Announcements */}
        <div className="space-y-4">
          <h3 className="text-gray-500 text-xs font-bold uppercase tracking-widest px-2 mt-4">ประกาศล่าสุดจากบริษัท</h3>
          {announcements.length === 0 ? (
            <div className="text-center py-20 bg-white/50 rounded-3xl border border-dashed border-gray-300">
              <span className="text-4xl block mb-2 opacity-30">📭</span>
              <p className="text-gray-400">ยังไม่มีประกาศใหม่ในขณะนี้</p>
            </div>
          ) : (
            announcements.map(item => (
              <div key={item.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden active:bg-gray-50 transition-colors">
                <div className="px-4 py-2 flex justify-between items-center border-b border-gray-50 bg-gray-50/50">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getCategoryColor(item.category)}`}>
                    {CATEGORY_LABELS[item.category] || item.category}
                  </span>
                  <span className="text-[10px] text-gray-400 font-medium">{item.date}</span>
                </div>
                <div className="p-5">
                  <h4 className="font-bold text-gray-800 text-lg mb-2 leading-tight">{item.title}</h4>
                  <p className="text-sm text-gray-600 leading-relaxed line-clamp-3 whitespace-pre-wrap">{item.content}</p>
                </div>
                <div className="px-5 py-3 bg-slate-50 border-t border-gray-50 flex justify-end">
                  <button className="text-xs font-bold text-blue-600 flex items-center gap-1 active:scale-95 transition-transform">
                    อ่านเพิ่มเติม <span>→</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default AnnouncementsView;