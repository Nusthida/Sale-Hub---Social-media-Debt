import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, KeyRound, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { Modal } from '../Modal';
import { useStore } from '../../context/StoreContext';
import type { EmployeeMaster } from '../../types/models';

type AuthMode = 'login' | 'register' | 'reset';

const DEMO_ACCOUNTS = [
  { id: '18733', label: 'สมาชิก Social (CLSA)', name: 'จิรัชญา' },
  { id: '10002', label: 'พนักงานทั่วไป (CFSA)', name: 'สมชาย' },
  { id: '30001', label: 'หัวหน้าทีม (CLSM)', name: 'ธนกร' },
];

export const EmployeeAuthView: React.FC = () => {
  const { db, loginEmployee, completeTempPinChange, registerEmployee, requestResetPin, showToast } = useStore();
  const [mode, setMode] = useState<AuthMode>('login');

  // Login state
  const [loginId, setLoginId] = useState('18733');
  const [loginPin, setLoginPin] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  // Forced PIN change modal
  const [tempPinUserEmpId, setTempPinUserEmpId] = useState<string | null>(null);
  const [newPin1, setNewPin1] = useState('');
  const [newPin2, setNewPin2] = useState('');

  // Register state
  const [regEmpId, setRegEmpId] = useState('10099');
  const [lookedUpMaster, setLookedUpMaster] = useState<EmployeeMaster | null>(null);
  const [regEmail, setRegEmail] = useState('');
  const [regPin, setRegPin] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [wantSocial, setWantSocial] = useState(false);
  const [regFb, setRegFb] = useState('');
  const [regTiktok, setRegTiktok] = useState('');
  const [regTagline, setRegTagline] = useState('');
  const [acceptCardPublic, setAcceptCardPublic] = useState(false);

  // Reset PIN state
  const [resetEmpId, setResetEmpId] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginId.trim() || !loginPin.trim()) {
      showToast('กรุณากรอกรหัสพนักงานและรหัส PIN 6 หลัก', 'error');
      return;
    }
    setLoginBusy(true);
    const res = await loginEmployee(loginId, loginPin);
    setLoginBusy(false);

    if (!res.ok) {
      showToast(res.error || 'เข้าสู่ระบบไม่สำเร็จ', 'error');
      return;
    }
    if (res.requiresPinChange && res.user) {
      setTempPinUserEmpId(res.user.emp_id);
      setNewPin1('');
      setNewPin2('');
      showToast('เข้าสู่ระบบด้วย One-Time PIN สำเร็จ กรุณาตั้งรหัส PIN ใหม่', 'info');
      return;
    }
    if (res.user) {
      showToast(`ยินดีต้อนรับคุณ${res.user.first_name} ${res.user.last_name}`, 'success');
    }
  };

  const handleSaveNewPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempPinUserEmpId) return;
    if (newPin1 !== newPin2) {
      showToast('รหัส PIN ใหม่ทั้งสองช่องไม่ตรงกัน', 'error');
      return;
    }
    const res = await completeTempPinChange(tempPinUserEmpId, newPin1, false);
    if (!res.ok) {
      showToast(res.error || 'ไม่สามารถเปลี่ยนรหัส PIN ได้', 'error');
      return;
    }
    setTempPinUserEmpId(null);
    showToast('ตั้งรหัส PIN ใหม่เรียบร้อย เข้าสู่ระบบแล้ว', 'success');
  };

  const handleLookupMaster = () => {
    if (!db) return;
    const found = db.employees_master.find((m) => m.emp_id === regEmpId.trim());
    if (!found) {
      setLookedUpMaster(null);
      showToast('ไม่พบรหัสพนักงานนี้ในฐานข้อมูล Master DB', 'error');
      return;
    }
    setLookedUpMaster(found);
    showToast(`ดึงข้อมูลตั้งต้นของ ${found.first_name} ${found.last_name} สำเร็จ`, 'info');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await registerEmployee({
      emp_id: regEmpId,
      pin: regPin,
      login_email: regEmail,
      accept_terms: acceptTerms,
      accept_privacy: acceptPrivacy,
      want_social: wantSocial,
      fb_channel: regFb,
      tiktok_channel: regTiktok,
      tagline: regTagline,
      accept_card_public: acceptCardPublic,
    });
    if (!res.ok) {
      showToast(res.error || 'ลงทะเบียนไม่สำเร็จ', 'error');
      return;
    }
    showToast('ส่งข้อมูลลงทะเบียนสำเร็จ กรุณารอ Admin อนุมัติสิทธิ์เข้าใช้งาน', 'success');
    setMode('login');
    setLoginId(regEmpId.trim());
    setLoginPin('');
  };

  const handleResetRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const res = requestResetPin(resetEmpId);
    if (!res.ok) {
      showToast(res.error || 'ไม่พบรหัสพนักงานนี้', 'error');
      return;
    }
    showToast('ส่งคำขอ Reset PIN ไปยัง Admin เรียบร้อยแล้ว', 'success');
    setResetEmpId('');
    setMode('login');
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col">
      {/* Clean single-row top bar */}
      <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between gap-8">
        <span className="text-lg font-bold tracking-tight text-[#002D63] whitespace-nowrap shrink-0">
          Sales Hub
        </span>
        <div className="flex items-center gap-4 shrink-0">
          <Link
            to="/admin"
            className="text-sm font-medium text-slate-600 hover:text-[#002D63] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>สำหรับผู้ดูแลระบบ</span>
          </Link>
        </div>
      </header>

      {/* Main Centered Split Layout */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left editorial introduction */}
          <div className="lg:col-span-6 bg-[#002D63] text-white rounded-2xl p-8 lg:p-10 flex flex-col justify-between">
            <div className="space-y-4">
              <p className="text-xs font-medium text-orange-300">
                Social Media Club · Debt Expert
              </p>
              <h1 className="text-3xl font-bold leading-snug text-balance">
                บันทึกยอดขายชุดเดียว ไม่นับซ้ำ แยกสิทธิ์อัตโนมัติ
              </h1>
              <p className="text-sm text-blue-100 leading-relaxed max-w-md">
                ระบบกลางสำหรับพนักงานขายทุกคน รองรับการคีย์หลายผลิตภัณฑ์ในใบเดียว การแบ่งเครดิต Refer 50:50 ตาราง Live และการ์ดสมาชิก Social Media 16:9
              </p>
            </div>

            <div className="pt-8 mt-8 border-t border-white/15 space-y-3">
              <p className="text-xs text-blue-200">
                บัญชีทดสอบ (รหัส PIN เริ่มต้น: <span className="font-mono text-white font-semibold">123456</span>)
              </p>
              <div className="flex flex-wrap gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setLoginId(acc.id);
                      setLoginPin('123456');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-left transition-colors text-xs whitespace-nowrap"
                  >
                    <span className="font-mono font-semibold text-white">{acc.id}</span>
                    <span className="text-blue-200 ml-1.5">{acc.name} · {acc.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right auth card */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-7 lg:p-8 flex flex-col justify-center">
            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-1">
                  <h2 className="text-xl font-bold text-[#002D63]">เข้าสู่ระบบพนักงาน</h2>
                  <p className="text-xs text-slate-500">กรอกรหัสพนักงานและรหัส PIN 6 หลัก (หรือ One-Time PIN)</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="emp-login-id" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      รหัสพนักงาน
                    </label>
                    <input
                      id="emp-login-id"
                      type="text"
                      value={loginId}
                      onChange={(e) => setLoginId(e.target.value)}
                      placeholder="เช่น 18733"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl outline-none focus:border-[#0056B3] focus:ring-2 focus:ring-[#0056B3]/15"
                    />
                  </div>
                  <div>
                    <label htmlFor="emp-login-pin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      รหัส PIN 6 หลัก
                    </label>
                    <input
                      id="emp-login-pin"
                      type="password"
                      maxLength={6}
                      value={loginPin}
                      onChange={(e) => setLoginPin(e.target.value)}
                      placeholder="••••••"
                      className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest border border-slate-300 rounded-xl outline-none focus:border-[#0056B3] focus:ring-2 focus:ring-[#0056B3]/15"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loginBusy}
                  className="w-full py-3 bg-[#002D63] hover:bg-[#0056B3] text-white font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Lock className="h-4 w-4" />
                  <span>{loginBusy ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-xs">
                  <button
                    type="button"
                    onClick={() => setMode('register')}
                    className="font-semibold text-[#F68B1F] hover:text-[#E07810] inline-flex items-center gap-1"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>ลงทะเบียนพนักงานใหม่</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('reset')}
                    className="font-medium text-slate-500 hover:text-[#002D63] inline-flex items-center gap-1"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>ลืมรหัส PIN</span>
                  </button>
                </div>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#002D63]">ลงทะเบียนเข้าใช้งาน</h2>
                    <p className="text-xs text-slate-500">ตรวจสอบสิทธิ์อัตโนมัติจากฐานข้อมูล Master DB (ลองรหัส 10099)</p>
                  </div>
                  <button type="button" onClick={() => setMode('login')} className="text-xs font-medium text-slate-500 hover:text-[#002D63]">
                    กลับหน้าเข้าสู่ระบบ
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={regEmpId}
                    onChange={(e) => setRegEmpId(e.target.value)}
                    placeholder="รหัสพนักงาน เช่น 10099"
                    className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
                  />
                  <button
                    type="button"
                    onClick={handleLookupMaster}
                    className="px-4 py-2 bg-[#002D63] hover:bg-[#0056B3] text-white text-xs font-semibold rounded-xl whitespace-nowrap"
                  >
                    ดึงข้อมูล HR
                  </button>
                </div>

                {lookedUpMaster && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-400 block">ชื่อ-นามสกุล</span>
                      <span className="font-semibold text-slate-800">{lookedUpMaster.first_name} {lookedUpMaster.last_name}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">ตำแหน่ง</span>
                      <span className="font-semibold text-[#002D63]">{lookedUpMaster.position_code}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">สาขา / เขต</span>
                      <span className="font-medium text-slate-700">{lookedUpMaster.branch_name} · {lookedUpMaster.zone}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">ภาค</span>
                      <span className="font-medium text-slate-700">{lookedUpMaster.region}</span>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">อีเมลบริษัท</label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@company.example"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">ตั้งรหัส PIN 6 หลัก *</label>
                    <input
                      type="password"
                      maxLength={6}
                      value={regPin}
                      onChange={(e) => setRegPin(e.target.value)}
                      placeholder="ตัวเลข 6 หลัก"
                      className="w-full px-3 py-2 font-mono tracking-widest border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
                    />
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} className="mt-0.5 accent-[#002D63]" />
                    <span className="text-slate-700">ยอมรับเงื่อนไขการใช้งาน และจะไม่บันทึกข้อมูลส่วนบุคคลของลูกค้าลงระบบ</span>
                  </label>
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input type="checkbox" checked={acceptPrivacy} onChange={(e) => setAcceptPrivacy(e.target.checked)} className="mt-0.5 accent-[#002D63]" />
                    <span className="text-slate-700">ยอมรับประกาศความเป็นส่วนตัว (Privacy Notice v2.0)</span>
                  </label>
                </div>

                <div className="border border-slate-200 rounded-xl p-3.5 space-y-2.5 bg-slate-50/70">
                  <label className="flex items-center justify-between gap-2 cursor-pointer text-xs font-semibold text-[#002D63]">
                    <span>สมัครเป็นสมาชิก Social Media Club ด้วย</span>
                    <input type="checkbox" checked={wantSocial} onChange={(e) => setWantSocial(e.target.checked)} className="h-4 w-4 accent-[#F68B1F]" />
                  </label>
                  {wantSocial && (
                    <div className="space-y-2 pt-2 border-t border-slate-200 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={regFb}
                          onChange={(e) => setRegFb(e.target.value)}
                          placeholder="ชื่อช่อง Facebook"
                          className="px-3 py-2 bg-white border border-slate-300 rounded-lg outline-none focus:border-[#0056B3]"
                        />
                        <input
                          type="text"
                          value={regTiktok}
                          onChange={(e) => setRegTiktok(e.target.value)}
                          placeholder="ชื่อช่อง TikTok"
                          className="px-3 py-2 bg-white border border-slate-300 rounded-lg outline-none focus:border-[#0056B3]"
                        />
                      </div>
                      <input
                        type="text"
                        value={regTagline}
                        onChange={(e) => setRegTagline(e.target.value)}
                        placeholder="คำแนะนำตัวบนการ์ด (Tagline)"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg outline-none focus:border-[#0056B3]"
                      />
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input type="checkbox" checked={acceptCardPublic} onChange={(e) => setAcceptCardPublic(e.target.checked)} className="mt-0.5 accent-[#F68B1F]" />
                        <span className="text-slate-600">ยินยอมให้แสดงรูปโปรไฟล์และชื่อช่องบนการ์ดสมาชิก Social Media Club ของโครงการ (PDPA)</span>
                      </label>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#F68B1F] hover:bg-[#E07810] text-white font-semibold text-sm rounded-xl transition-colors"
                >
                  ส่งข้อมูลลงทะเบียน (รอ Admin อนุมัติ)
                </button>
              </form>
            )}

            {mode === 'reset' && (
              <form onSubmit={handleResetRequest} className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-lg font-bold text-[#002D63]">ขอ Reset รหัส PIN</h2>
                  <button type="button" onClick={() => setMode('login')} className="text-xs font-medium text-slate-500 hover:text-[#002D63]">
                    กลับหน้าเข้าสู่ระบบ
                  </button>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  กรอกรหัสพนักงานของคุณ เพื่อส่งคำขอให้ผู้ดูแลระบบสร้าง One-Time PIN ชั่วคราวสำหรับเข้าสู่ระบบและตั้งรหัสใหม่
                </p>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">รหัสพนักงาน</label>
                  <input
                    type="text"
                    value={resetEmpId}
                    onChange={(e) => setResetEmpId(e.target.value)}
                    placeholder="เช่น 10004"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#002D63] hover:bg-[#0056B3] text-white font-semibold text-sm rounded-xl transition-colors"
                >
                  ส่งคำขอ Reset PIN ไปยัง Admin
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* Forced Temp PIN Change Modal */}
      <Modal
        open={Boolean(tempPinUserEmpId)}
        onClose={() => setTempPinUserEmpId(null)}
        title="ตั้งรหัส PIN ใหม่"
        subtitle="คุณเข้าสู่ระบบด้วย One-Time PIN กรุณาตั้งรหัสผ่านถาวร 6 หลัก"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveNewPin} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">รหัส PIN ใหม่ (ตัวเลข 6 หลัก)</label>
            <input
              type="password"
              maxLength={6}
              value={newPin1}
              onChange={(e) => setNewPin1(e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-mono tracking-widest border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
              placeholder="••••••"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">ยืนยันรหัส PIN ใหม่</label>
            <input
              type="password"
              maxLength={6}
              value={newPin2}
              onChange={(e) => setNewPin2(e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-mono tracking-widest border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
              placeholder="••••••"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl"
          >
            ยืนยันตั้งรหัส PIN ใหม่
          </button>
        </form>
      </Modal>
    </div>
  );
};
