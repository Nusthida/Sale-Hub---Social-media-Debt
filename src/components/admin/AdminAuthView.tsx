import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export const AdminAuthView: React.FC = () => {
  const { loginAdmin, showToast } = useStore();
  const [empId, setEmpId] = useState('90001');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empId.trim() || !pin.trim()) {
      showToast('กรุณากรอกรหัสผู้ดูแลและ PIN 6 หลัก', 'error');
      return;
    }
    setBusy(true);
    const res = await loginAdmin(empId, pin);
    setBusy(false);
    if (!res.ok) {
      showToast(res.error || 'เข้าสู่ระบบ Admin ไม่สำเร็จ', 'error');
      return;
    }
    showToast('เข้าสู่ศูนย์จัดการผู้ดูแลระบบเรียบร้อย', 'success');
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between gap-8">
        <span className="text-lg font-bold tracking-tight text-[#002D63] whitespace-nowrap shrink-0">
          Sales Hub Admin
        </span>
        <Link
          to="/"
          className="text-sm font-medium text-slate-600 hover:text-[#002D63] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>กลับหน้าพนักงาน</span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-xl bg-[#002D63] text-white flex items-center justify-center">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-bold text-[#002D63]">เข้าสู่ระบบผู้ดูแลหลังบ้าน</h1>
            <p className="text-xs text-slate-500">
              จัดการสิทธิ์ผู้ใช้งาน คำขอ Reset PIN นำเข้า/ส่งออกข้อมูล และ Executive Analytics Dashboard
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label htmlFor="admin-id" className="block font-semibold text-slate-700 mb-1.5">
                รหัสผู้ดูแล / อีเมล
              </label>
              <input
                id="admin-id"
                type="text"
                value={empId}
                onChange={(e) => setEmpId(e.target.value)}
                placeholder="90001"
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
              />
            </div>
            <div>
              <label htmlFor="admin-pin" className="block font-semibold text-slate-700 mb-1.5">
                รหัส PIN 6 หลัก
              </label>
              <input
                id="admin-pin"
                type="password"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 bg-[#002D63] hover:bg-[#0056B3] text-white font-semibold text-sm rounded-xl transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              <span>{busy ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ Admin'}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>บัญชีทดสอบ: <strong className="font-mono text-slate-800">90001 / 123456</strong></span>
            <button
              type="button"
              onClick={() => {
                setEmpId('90001');
                setPin('123456');
              }}
              className="text-[#F68B1F] hover:text-[#E07810] font-semibold"
            >
              กรอกอัตโนมัติ
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
