
import React, { useState } from 'react';
import { User, TimeRecord, LeaveRecord, RecordStatus } from '../types';

interface HistoryProps {
  user: User;
  timeRecords: TimeRecord[];
  leaveRecords: LeaveRecord[];
  onBack: () => void;
}

const History: React.FC<HistoryProps> = ({ user, timeRecords, leaveRecords, onBack }) => {
  const [tab, setTab] = useState<'TIME' | 'LEAVE'>('TIME');

  const totalHours = timeRecords.reduce((acc, curr) => acc + curr.totalHours, 0);
  const totalOt = timeRecords.reduce((acc, curr) => acc + curr.otHours, 0);

  const getStatusColor = (status: RecordStatus) => {
    switch (status) {
      case RecordStatus.APPROVED: return 'bg-green-100 text-green-700';
      case RecordStatus.PENDING: return 'bg-yellow-100 text-yellow-700';
      case RecordStatus.REJECTED: return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <div className="p-4 bg-indigo-600 text-white flex items-center">
        <button onClick={onBack} className="mr-4 text-2xl">←</button>
        <h2 className="text-xl font-bold">ประวัติย้อนหลัง</h2>
      </div>

      {/* Tabs */}
      <div className="flex bg-white shadow-sm">
        <button 
          onClick={() => setTab('TIME')}
          className={`flex-1 py-3 font-medium text-sm transition-all border-b-2 ${tab === 'TIME' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400'}`}
        >
          ลงเวลาทำงาน
        </button>
        <button 
          onClick={() => setTab('LEAVE')}
          className={`flex-1 py-3 font-medium text-sm transition-all border-b-2 ${tab === 'LEAVE' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400'}`}
        >
          ประวัติการลา
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {tab === 'TIME' ? (
          <>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm text-center">
                <p className="text-xs text-gray-400">ชม. ทั้งหมด</p>
                <p className="text-xl font-bold text-indigo-600">{totalHours.toFixed(1)}</p>
              </div>
              <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm text-center">
                <p className="text-xs text-gray-400">OT ทั้งหมด</p>
                <p className="text-xl font-bold text-orange-500">{totalOt.toFixed(1)}</p>
              </div>
            </div>
            
            {timeRecords.length === 0 ? (
              <p className="text-center text-gray-400 py-10">ไม่พบข้อมูล</p>
            ) : (
              timeRecords.map(record => (
                <div key={record.id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-bold text-gray-700">{record.date}</span>
                    <span className={`text-[10px] px-2 py-1 rounded-full font-semibold ${getStatusColor(record.status)}`}>
                      {record.status}
                    </span>
                  </div>
                  <div className="flex text-sm text-gray-500 justify-between">
                    <span>{record.checkIn} - {record.checkOut}</span>
                    <span className="text-gray-700">รวม {record.totalHours} ชม. (OT: {record.otHours})</span>
                  </div>
                  {record.comment && (
                    <div className="mt-2 text-xs bg-red-50 p-2 rounded text-red-600">
                      <strong>เหตุผลตีกลับ:</strong> {record.comment}
                    </div>
                  )}
                </div>
              ))
            )}
          </>
        ) : (
          <>
            {leaveRecords.length === 0 ? (
              <p className="text-center text-gray-400 py-10">ไม่พบข้อมูล</p>
            ) : (
              leaveRecords.map(record => (
                <div key={record.id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="font-bold text-gray-700 block">{record.type}</span>
                      <span className="text-xs text-gray-400">{record.startDate} ถึง {record.endDate}</span>
                    </div>
                    <span className={`text-[10px] px-2 py-1 rounded-full font-semibold ${getStatusColor(record.status)}`}>
                      {record.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 italic">"{record.reason}"</p>
                  {record.comment && (
                    <div className="mt-2 text-xs bg-red-50 p-2 rounded text-red-600">
                      <strong>เหตุผลตีกลับ:</strong> {record.comment}
                    </div>
                  )}
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default History;
