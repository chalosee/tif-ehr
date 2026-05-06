
import React, { useState } from 'react';
import { TimeRecord, LeaveRecord, User, RecordStatus } from '../types';

interface ApprovalProps {
  allUsers: User[];
  timeRecords: TimeRecord[];
  leaveRecords: LeaveRecord[];
  onUpdateStatus: (id: string, type: 'time' | 'leave', status: RecordStatus, comment?: string) => Promise<void>;
  onBack: () => void;
}

type ModalType = 'APPROVE' | 'REJECT' | 'BATCH' | 'SUCCESS' | null;

const Approval: React.FC<ApprovalProps> = ({ allUsers, timeRecords, leaveRecords, onUpdateStatus, onBack }) => {
  const [tab, setTab] = useState<'TIME' | 'LEAVE'>('TIME');
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [selectedItem, setSelectedItem] = useState<{ id: string; type: 'time' | 'leave'; name: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const getUserName = (id: string) => allUsers.find(u => String(u.id) === String(id))?.name || 'ไม่ระบุนาม';

  const handleOpenApprove = (id: string, type: 'time' | 'leave') => {
    setSelectedItem({ id, type, name: getUserName(type === 'time' ? timeRecords.find(r => r.id === id)?.userId || '' : leaveRecords.find(r => r.id === id)?.userId || '') });
    setActiveModal('APPROVE');
  };

  const handleOpenReject = (id: string, type: 'time' | 'leave') => {
    setSelectedItem({ id, type, name: getUserName(type === 'time' ? timeRecords.find(r => r.id === id)?.userId || '' : leaveRecords.find(r => r.id === id)?.userId || '') });
    setRejectReason('');
    setActiveModal('REJECT');
  };

  const handleConfirmAction = async () => {
    if (!selectedItem) return;
    setIsProcessing(true);
    
    const status = activeModal === 'APPROVE' ? RecordStatus.APPROVED : RecordStatus.REJECTED;
    await onUpdateStatus(selectedItem.id, selectedItem.type, status, rejectReason);
    
    setIsProcessing(false);
    setActiveModal('SUCCESS');
    setSelectedItem(null);
  };

  const handleBatchApprove = async () => {
    setIsProcessing(true);
    const list = tab === 'TIME' ? timeRecords : leaveRecords;
    const type = tab === 'TIME' ? 'time' : 'leave';
    
    for (const item of list) {
      await onUpdateStatus(item.id, type, RecordStatus.APPROVED);
    }
    
    setIsProcessing(false);
    setActiveModal('SUCCESS');
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 font-['Kanit'] text-slate-800 relative">
      {/* Header */}
      <div className="p-4 bg-rose-600 text-white flex items-center sticky top-0 z-30 shadow-lg">
        <button onClick={onBack} className="mr-4 text-2xl active:scale-90 transition-transform">←</button>
        <div className="flex-1">
          <h2 className="text-xl font-bold leading-none italic uppercase tracking-tight">Pending <span className="text-rose-200">Approval</span></h2>
          <p className="text-[10px] opacity-70 uppercase tracking-widest font-bold mt-1">ศูนย์กลางการอนุมัติและตีกลับ</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-white shadow-sm border-b border-gray-100 sticky top-[64px] z-20">
        <button 
          onClick={() => setTab('TIME')}
          className={`flex-1 py-4 font-bold text-sm transition-all border-b-4 flex items-center justify-center gap-2 ${tab === 'TIME' ? 'border-rose-500 text-rose-500 bg-rose-50/30' : 'border-transparent text-gray-400'}`}
        >
          <span>⏰</span> ลงเวลา ({timeRecords.length})
        </button>
        <button 
          onClick={() => setTab('LEAVE')}
          className={`flex-1 py-4 font-bold text-sm transition-all border-b-4 flex items-center justify-center gap-2 ${tab === 'LEAVE' ? 'border-rose-500 text-rose-500 bg-rose-50/30' : 'border-transparent text-gray-400'}`}
        >
          <span>📅</span> ใบลา ({leaveRecords.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-24">
        {/* Approve All Button */}
        {(tab === 'TIME' ? timeRecords : leaveRecords).length > 1 && (
          <button 
            onClick={() => setActiveModal('BATCH')}
            className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black shadow-lg shadow-emerald-50 active:scale-95 transition-all flex items-center justify-center gap-2 text-sm sticky top-0 z-10"
          >
            ✅ อนุมัติทั้งหมด ({tab === 'TIME' ? timeRecords.length : leaveRecords.length} รายการ)
          </button>
        )}

        {tab === 'TIME' ? (
          timeRecords.length === 0 ? <EmptyState /> : (
            timeRecords.map(r => (
              <div key={r.id} className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100 animate-in fade-in slide-in-from-bottom duration-300">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-black text-slate-800 text-base">{getUserName(r.userId)}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ID: {r.userId} • วันที่ {r.date}</p>
                  </div>
                  <span className="bg-orange-50 text-orange-600 text-[10px] font-black px-3 py-1 rounded-full uppercase border border-orange-100">{r.shift}</span>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl flex justify-between items-center mb-5 shadow-inner">
                   <div>
                     <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">เวลาเข้า-ออก</p>
                     <p className="text-sm font-black text-slate-700 font-mono">{r.checkIn} - {r.checkOut}</p>
                   </div>
                   <div className="text-right">
                     <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">รวม / OT</p>
                     <p className="text-sm font-black text-indigo-600">{r.totalHours} ชม. / <span className="text-orange-600">OT {r.otHours}</span></p>
                   </div>
                </div>
                {r.note && (
                  <div className="mb-4 text-xs p-3 bg-amber-50 rounded-xl border border-amber-100 text-amber-800 italic">
                    <span className="font-black not-italic block mb-1 text-[9px] uppercase tracking-widest text-amber-500">บันทึกพนักงาน:</span>
                    "{r.note}"
                  </div>
                )}
                <div className="flex gap-2">
                  <button onClick={() => handleOpenApprove(r.id, 'time')} className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl text-sm font-black shadow-lg shadow-emerald-50 active:scale-95 transition-all">อนุมัติ</button>
                  <button onClick={() => handleOpenReject(r.id, 'time')} className="flex-1 py-4 bg-white border-2 border-rose-500 text-rose-500 rounded-2xl text-sm font-black active:scale-95 transition-all">ตีกลับ</button>
                </div>
              </div>
            ))
          )
        ) : (
          leaveRecords.length === 0 ? <EmptyState /> : (
            leaveRecords.map(r => (
              <div key={r.id} className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100 animate-in fade-in slide-in-from-bottom duration-300">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-black text-slate-800 text-base">{getUserName(r.userId)}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">รหัสพนักงาน: {r.userId}</p>
                  </div>
                  <span className="bg-blue-50 text-blue-600 text-[10px] font-black px-3 py-1 rounded-full uppercase border border-blue-100 shadow-sm">{r.type}</span>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl mb-4 shadow-inner">
                  <p className="text-[10px] text-slate-400 font-bold uppercase mb-1 tracking-widest">ช่วงวันที่ขอลา</p>
                  <p className="text-sm font-black text-slate-700">{r.startDate} ถึง {r.endDate} <span className="text-blue-500 font-bold">({r.duration})</span></p>
                </div>
                <div className="mb-5">
                   <p className="text-[10px] text-slate-400 font-bold uppercase mb-1 tracking-widest">เหตุผลการลา</p>
                   <p className="text-sm bg-white p-3 rounded-xl border border-slate-100 italic text-slate-600">"{r.reason}"</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleOpenApprove(r.id, 'leave')} className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl text-sm font-black shadow-lg shadow-emerald-50 active:scale-95 transition-all">อนุมัติ</button>
                  <button onClick={() => handleOpenReject(r.id, 'leave')} className="flex-1 py-4 bg-white border-2 border-rose-500 text-rose-500 rounded-2xl text-sm font-black active:scale-95 transition-all">ตีกลับ</button>
                </div>
              </div>
            ))
          )
        )}
      </div>

      {/* --- CUSTOM MODALS SYSTEM --- */}
      
      {activeModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-sm rounded-[3rem] shadow-2xl overflow-hidden border border-white animate-in zoom-in duration-300">
            
            {/* Modal Header */}
            <div className={`p-8 text-white text-center relative ${activeModal === 'REJECT' ? 'bg-rose-600' : activeModal === 'SUCCESS' ? 'bg-emerald-500' : 'bg-blue-700'}`}>
               <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">
                 {activeModal === 'APPROVE' ? '✅' : activeModal === 'REJECT' ? '🚫' : activeModal === 'BATCH' ? '📦' : '✨'}
               </div>
               <h3 className="text-xl font-black italic tracking-tighter uppercase">
                 {activeModal === 'APPROVE' ? 'ยืนยันการอนุมัติ' : activeModal === 'REJECT' ? 'ยืนยันการตีกลับ' : activeModal === 'BATCH' ? 'อนุมัติทั้งหมด' : 'ดำเนินการสำเร็จ'}
               </h3>
            </div>

            {/* Modal Content */}
            <div className="p-8 space-y-6">
               {activeModal === 'SUCCESS' ? (
                 <div className="text-center space-y-2">
                    <p className="text-slate-600 font-bold">ทำรายการเรียบร้อยแล้ว</p>
                    <button onClick={() => setActiveModal(null)} className="w-full mt-4 py-4 bg-slate-900 text-white rounded-2xl font-black active:scale-95">ตกลง</button>
                 </div>
               ) : (
                 <>
                   <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">รายการของ</p>
                      <p className="text-lg font-black text-slate-800">{activeModal === 'BATCH' ? `ทั้งหมด ${tab === 'TIME' ? timeRecords.length : leaveRecords.length} รายการ` : selectedItem?.name}</p>
                   </div>

                   {activeModal === 'REJECT' && (
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-rose-600 uppercase tracking-widest ml-1">เหตุผลที่ตีกลับ (จำเป็น)</label>
                        <textarea 
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="ระบุสาเหตุเพื่อให้พนักงานแก้ไข..."
                          className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-rose-50 text-sm font-bold outline-none focus:border-rose-500 transition-all h-24 resize-none"
                        />
                     </div>
                   )}

                   <div className="flex flex-col gap-3">
                      <button 
                        onClick={activeModal === 'BATCH' ? handleBatchApprove : handleConfirmAction} 
                        disabled={isProcessing || (activeModal === 'REJECT' && !rejectReason.trim())}
                        className={`w-full py-4 rounded-2xl font-black text-lg shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2 ${activeModal === 'REJECT' ? 'bg-rose-600 shadow-rose-100' : 'bg-emerald-600 shadow-emerald-100'} text-white disabled:bg-slate-300 disabled:shadow-none`}
                      >
                        {isProcessing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : 'ยืนยันดำเนินการ'}
                      </button>
                      <button onClick={() => { if(!isProcessing) setActiveModal(null); }} className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-lg active:scale-95 transition-all">ยกเลิก</button>
                   </div>
                 </>
               )}
            </div>
          </div>
        </div>
      )}
      
      <div className="p-4 bg-slate-100 border-t border-slate-200 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
         ** รายการที่ตีกลับจะไปแสดงผลที่หน้าประวัติพนักงานพร้อมเหตุผล **
      </div>
    </div>
  );
};

const EmptyState = () => (
  <div className="flex flex-col items-center justify-center py-24 text-slate-300 bg-white rounded-[3rem] border-2 border-dashed border-slate-100 m-4 shadow-inner">
    <span className="text-6xl mb-4 grayscale opacity-30 animate-pulse">✨</span>
    <p className="font-black uppercase tracking-widest text-[10px]">ยอดเยี่ยม! ตรวจสอบรายการครบถ้วนแล้ว</p>
  </div>
);

export default Approval;
