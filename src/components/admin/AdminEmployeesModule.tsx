import React, { useState } from 'react';
import { Check, Download, KeyRound, Plus, Trash2, Upload } from 'lucide-react';
import {
  exportMasterEmployees,
  exportSocialMembers,
  parseMasterEmployeesFile,
  parseSocialMembersFile,
} from '../../lib/exportImport';
import { useStore } from '../../context/StoreContext';
import type { EmployeeMaster } from '../../types/models';

interface AdminEmployeesModuleProps {
  adminId: string;
}

export const AdminEmployeesModule: React.FC<AdminEmployeesModuleProps> = ({ adminId }) => {
  const {
    db,
    approveUserAccount,
    suspendUserAccount,
    issueOneTimePin,
    approveSocialRequest,
    rejectSocialRequest,
    addMasterEmployee,
    deleteMasterEmployee,
    importMasterEmployees,
    importSocialMembers,
    showToast,
  } = useStore();

  const [subTab, setSubTab] = useState<'approvals' | 'resets' | 'social' | 'master'>('approvals');
  const [issuedOtpMap, setIssuedOtpMap] = useState<Record<string, string>>({});
  const [masterSearch, setMasterSearch] = useState('');

  // Add master form
  const [newId, setNewId] = useState('');
  const [newFirst, setNewFirst] = useState('');
  const [newLast, setNewLast] = useState('');
  const [newPos, setNewPos] = useState('CFSA');
  const [newBranch, setNewBranch] = useState('');
  const [newZone, setNewZone] = useState('');
  const [newRegion, setNewRegion] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [socialImportErrors, setSocialImportErrors] = useState<string[]>([]);
  const [socialSearch, setSocialSearch] = useState('');

  if (!db) return null;

  const pendingUsers = db.users.filter((u) => u.account_status === 'Pending');
  const resetUsers = db.users.filter((u) => u.account_status === 'ResetRequest');
  const pendingSocial = db.social_requests.filter((r) => r.status === 'Pending');
  const activeSocialMembers = db.users.filter((u) => u.is_social_member && u.role !== 'project_admin');
  const filteredSocialMembers = activeSocialMembers.filter((u) => {
    if (!socialSearch.trim()) return true;
    const q = socialSearch.trim().toLowerCase();
    return (
      u.emp_id.toLowerCase().includes(q) ||
      (u.member_id || '').toLowerCase().includes(q) ||
      `${u.first_name} ${u.last_name}`.toLowerCase().includes(q) ||
      u.branch_name.toLowerCase().includes(q) ||
      u.zone.toLowerCase().includes(q) ||
      u.region.toLowerCase().includes(q)
    );
  });
  const filteredMaster = db.employees_master.filter((m) => {
    if (!masterSearch.trim()) return true;
    const q = masterSearch.trim().toLowerCase();
    return (
      m.emp_id.includes(q) ||
      `${m.first_name} ${m.last_name}`.toLowerCase().includes(q) ||
      m.branch_name.toLowerCase().includes(q)
    );
  });

  const handleGenerateOtp = async (empId: string) => {
    const otp = await issueOneTimePin(empId, adminId);
    setIssuedOtpMap((prev) => ({ ...prev, [empId]: otp }));
    showToast(`สร้าง One-Time PIN สำหรับรหัส ${empId} สำเร็จ: ${otp}`, 'success');
  };

  const handleAddMaster = (e: React.FormEvent) => {
    e.preventDefault();
    const posObj = db.positions.find((p) => p.position_code === newPos);
    const emp: EmployeeMaster = {
      emp_id: newId.trim(),
      first_name: newFirst.trim() || 'พนักงานใหม่',
      last_name: newLast.trim() || newId.trim(),
      position_code: newPos,
      position_th: posObj?.position_name || newPos,
      branch_id: `B-${newId.trim().slice(0, 3)}`,
      branch_name: newBranch.trim() || 'สาขาสีลม',
      zone: newZone.trim() || 'สีลม RH 1',
      region: newRegion.trim() || 'ภาค 1 (กรุงเทพฯ)',
      supervisor_emp_id: '30001',
      emp_status: 'ทำงาน',
      effective_date: new Date().toISOString().split('T')[0],
    };
    const res = addMasterEmployee(emp, adminId);
    if (!res.ok) {
      showToast(res.error || 'เพิ่มพนักงานไม่สำเร็จ', 'error');
      return;
    }
    showToast(`เพิ่มรหัสพนักงาน ${emp.emp_id} เข้า Master DB เรียบร้อย`, 'success');
    setNewId('');
    setNewFirst('');
    setNewLast('');
    setNewBranch('');
    setNewZone('');
    setNewRegion('');
  };

  const handleImportMaster = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = await parseMasterEmployeesFile(file);
      setImportErrors(parsed.errors);
      if (parsed.valid.length === 0) {
        showToast('ไม่พบข้อมูลที่ถูกต้องในไฟล์ที่อัปโหลด', 'error');
        return;
      }
      const result = importMasterEmployees(parsed.valid, adminId);
      showToast(
        `นำเข้าสำเร็จ: เพิ่มใหม่ ${result.added} ราย · อัปเดต ${result.updated} ราย`,
        'success',
      );
    } catch {
      showToast('ไม่สามารถอ่านไฟล์ CSV/Excel ได้ กรุณาตรวจสอบรูปแบบไฟล์', 'error');
    }
  };

  const handleImportSocialMembers = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = await parseSocialMembersFile(file);
      setSocialImportErrors(parsed.errors);
      if (parsed.valid.length === 0) {
        showToast('ไม่พบรายชื่อสมาชิกที่ถูกต้องในไฟล์', 'error');
        return;
      }
      const result = await importSocialMembers(parsed.valid, adminId);
      showToast(
        `นำเข้าสมาชิก Social Club สำเร็จ: เพิ่มใหม่ ${result.added} ราย · อัปเดต ${result.updated} ราย`,
        'success',
      );
    } catch {
      showToast('ไม่สามารถอ่านไฟล์รายชื่อ Social Club ได้ กรุณาตรวจสอบหัวตารางไฟล์', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Segmented Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-lg text-xs font-medium gap-1">
          <button
            type="button"
            onClick={() => setSubTab('approvals')}
            className={`px-3 py-1.5 rounded-md whitespace-nowrap ${subTab === 'approvals' ? 'bg-white text-[#002D63] font-semibold' : 'text-slate-600'}`}
          >
            อนุมัติพนักงานใหม่ ({pendingUsers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('resets')}
            className={`px-3 py-1.5 rounded-md whitespace-nowrap ${subTab === 'resets' ? 'bg-white text-[#002D63] font-semibold' : 'text-slate-600'}`}
          >
            คำขอ Reset PIN ({resetUsers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('social')}
            className={`px-3 py-1.5 rounded-md whitespace-nowrap ${subTab === 'social' ? 'bg-white text-[#002D63] font-semibold' : 'text-slate-600'}`}
          >
            อนุมัติ Social Club ({pendingSocial.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('master')}
            className={`px-3 py-1.5 rounded-md whitespace-nowrap ${subTab === 'master' ? 'bg-white text-[#002D63] font-semibold' : 'text-slate-600'}`}
          >
            Master DB ({db.employees_master.length})
          </button>
        </div>

        {subTab === 'social' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-[#002D63] border border-blue-200 rounded-lg font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap">
              <Upload className="h-3.5 w-3.5" />
              <span>Import รายชื่อ Social Club</span>
              <input type="file" accept=".csv,.xlsx,.xls" onChange={handleImportSocialMembers} className="hidden" />
            </label>
            <button
              type="button"
              onClick={() => exportSocialMembers(db.users, 'csv')}
              className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => exportSocialMembers(db.users, 'xlsx')}
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Excel</span>
            </button>
          </div>
        )}
      </div>

      {/* Sub Tab 1: Approvals */}
      {subTab === 'approvals' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex justify-between items-center">
            <h2 className="text-sm font-semibold text-[#002D63]">รายชื่อบัญชีพนักงานทั้งหมดและรออนุมัติ</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">รหัสพนักงาน</th>
                  <th className="px-4 py-3 font-semibold">ชื่อ-นามสกุล</th>
                  <th className="px-4 py-3 font-semibold">ตำแหน่ง / สาขา</th>
                  <th className="px-4 py-3 font-semibold">เขต / ภาค</th>
                  <th className="px-4 py-3 font-semibold">สถานะ</th>
                  <th className="px-4 py-3 font-semibold">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.users.filter((u) => u.role !== 'project_admin').map((u) => (
                  <tr key={u.emp_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-semibold text-[#002D63]">{u.emp_id}</td>
                    <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap">
                      {u.first_name} {u.last_name}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {u.position_code} · {u.branch_name}
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {u.zone} · {u.region}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={
                          u.account_status === 'Active'
                            ? 'text-emerald-700 font-semibold'
                            : u.account_status === 'Pending'
                            ? 'text-amber-700 font-semibold'
                            : u.account_status === 'ResetRequest'
                            ? 'text-[#0056B3] font-semibold'
                            : 'text-rose-700 font-semibold'
                        }
                      >
                        {u.account_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {u.account_status !== 'Active' && (
                          <button
                            type="button"
                            onClick={() => {
                              approveUserAccount(u.emp_id, adminId);
                              showToast(`อนุมัติบัญชี ${u.emp_id} เรียบร้อย`, 'success');
                            }}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold inline-flex items-center gap-1"
                          >
                            <Check className="h-3 w-3" />
                            <span>อนุมัติ</span>
                          </button>
                        )}
                        {u.account_status === 'Active' && (
                          <button
                            type="button"
                            onClick={() => {
                              suspendUserAccount(u.emp_id, adminId);
                              showToast(`ระงับบัญชี ${u.emp_id} ชั่วคราวแล้ว`, 'info');
                            }}
                            className="px-3 py-1.5 border border-slate-300 hover:bg-rose-50 hover:text-rose-700 text-slate-600 rounded-lg font-medium"
                          >
                            ระงับ
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub Tab 2: Reset PIN */}
      {subTab === 'resets' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-[#002D63]">
              จัดการคำขอลืมรหัสผ่าน / สร้าง One-Time PIN 6 หลัก
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              เมื่อสร้าง One-Time PIN แล้ว พนักงานจะถูกบังคับเปลี่ยนเป็น PIN ถาวรทันทีเมื่อเข้าสู่ระบบ
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">รหัสพนักงาน</th>
                  <th className="px-4 py-3 font-semibold">ชื่อ-นามสกุล</th>
                  <th className="px-4 py-3 font-semibold">สถานะคำขอ</th>
                  <th className="px-4 py-3 font-semibold">One-Time PIN ล่าสุด</th>
                  <th className="px-4 py-3 font-semibold">ดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.users
                  .filter((u) => u.role !== 'project_admin')
                  .map((u) => {
                    const otp = issuedOtpMap[u.emp_id] || u.last_generated_otp;
                    return (
                      <tr key={u.emp_id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-semibold text-[#002D63]">{u.emp_id}</td>
                        <td className="px-4 py-3 text-slate-800 whitespace-nowrap">
                          {u.first_name} {u.last_name}
                        </td>
                        <td className="px-4 py-3">
                          <span className={u.account_status === 'ResetRequest' ? 'text-amber-700 font-semibold' : 'text-slate-500'}>
                            {u.account_status === 'ResetRequest' ? 'ส่งคำขอ Reset PIN' : 'ปกติ'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-[#0056B3]">
                          {otp || '-'}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleGenerateOtp(u.emp_id)}
                            className="px-3 py-1.5 bg-[#002D63] hover:bg-[#0056B3] text-white rounded-lg font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <KeyRound className="h-3 w-3" />
                            <span>สร้าง One-Time PIN</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub Tab 3: Social Club Membership Requests & Active Members */}
      {subTab === 'social' && (
        <div className="space-y-4">
          {socialImportErrors.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 space-y-1">
              <p className="font-semibold">พบข้อผิดพลาดบางแถวระหว่างนำเข้า:</p>
              {socialImportErrors.slice(0, 5).map((err) => (
                <p key={err}>{err}</p>
              ))}
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-[#002D63]">
                คำขอสมัครสมาชิก Social Media Club ({pendingSocial.length})
              </h2>
            </div>
            {pendingSocial.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">ไม่มีคำขอรออนุมัติในขณะนี้</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingSocial.map((req) => (
                  <div key={req.request_id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="text-xs space-y-1">
                      <p className="text-sm font-semibold text-[#002D63]">
                        {req.full_name} ({req.emp_id}) · {req.position_code} · {req.branch_name}
                      </p>
                      <p className="text-slate-600">
                        Facebook: <strong>{req.fb_channel}</strong> · TikTok: <strong>{req.tiktok_channel}</strong>
                      </p>
                      <p className="text-slate-500">{req.tagline}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          rejectSocialRequest(req.request_id, adminId);
                          showToast('ปฏิเสธคำขอเรียบร้อย', 'info');
                        }}
                        className="px-3.5 py-2 border border-slate-300 text-slate-600 hover:bg-rose-50 hover:text-rose-700 rounded-lg font-medium"
                      >
                        ไม่อนุมัติ
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          approveSocialRequest(req.request_id, adminId);
                          showToast(`อนุมัติ ${req.full_name} เป็นสมาชิก Social Media Club แล้ว`, 'success');
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold inline-flex items-center gap-1"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>อนุมัติ</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#002D63]">
                  รายชื่อสมาชิก Social Media Club ปัจจุบัน ({activeSocialMembers.length} คน)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  รองรับไฟล์ Member_Social.csv (id, member_id, name, position_code, region, zone, branch, pic, fb, tiktok)
                </p>
              </div>
              <input
                type="text"
                value={socialSearch}
                onChange={(e) => setSocialSearch(e.target.value)}
                placeholder="ค้นหาชื่อ, รหัส, เขต, ภาค..."
                className="w-full sm:w-64 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 outline-none focus:border-[#0056B3]"
              />
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Member ID</th>
                    <th className="px-4 py-2.5 font-semibold">รหัสพนักงาน</th>
                    <th className="px-4 py-2.5 font-semibold">ชื่อ-นามสกุล</th>
                    <th className="px-4 py-2.5 font-semibold">ตำแหน่ง</th>
                    <th className="px-4 py-2.5 font-semibold">ภาค / เขต / สาขา</th>
                    <th className="px-4 py-2.5 font-semibold">Facebook / TikTok</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSocialMembers.slice(0, 100).map((u) => (
                    <tr key={u.emp_id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono text-slate-600">{u.member_id || '-'}</td>
                      <td className="px-4 py-2.5 font-mono font-semibold text-[#002D63]">{u.emp_id}</td>
                      <td className="px-4 py-2.5 text-slate-800 whitespace-nowrap">{u.first_name} {u.last_name}</td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span className="font-mono font-semibold text-[#0056B3]">{u.position_code}</span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                        {u.region} · {u.zone} · {u.branch_name}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                        {u.fb_channel || '-'} / {u.tiktok_channel || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredSocialMembers.length > 100 && (
              <div className="px-5 py-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                แสดง 100 รายการแรกจากทั้งหมด {filteredSocialMembers.length} รายการ (ใช้ช่องค้นหาเพื่อกรองข้อมูล)
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub Tab 4: Master Employee DB + Import/Export */}
      {subTab === 'master' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#002D63]">
                  ฐานข้อมูลพนักงานที่มีสิทธิ์ลงทะเบียน (Master DB)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  รองรับคอลัมน์ emp_id, first_name, last_name, position_code, branch_name, zone, region
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-[#002D63] border border-blue-200 rounded-lg font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import CSV/Excel</span>
                  <input type="file" accept=".csv,.xlsx,.xls" onChange={handleImportMaster} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => exportMasterEmployees(db.employees_master, 'csv')}
                  className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportMasterEmployees(db.employees_master, 'xlsx')}
                  className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Excel</span>
                </button>
              </div>
            </div>

            {importErrors.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 space-y-1">
                <p className="font-semibold">พบข้อผิดพลาดบางแถวระหว่างนำเข้า:</p>
                {importErrors.slice(0, 5).map((err) => (
                  <p key={err}>{err}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleAddMaster} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-xs">
              <input value={newId} onChange={(e) => setNewId(e.target.value)} placeholder="รหัส *" className="px-2.5 py-2 bg-white border border-slate-300 rounded-lg font-mono outline-none" />
              <input value={newFirst} onChange={(e) => setNewFirst(e.target.value)} placeholder="ชื่อ" className="px-2.5 py-2 bg-white border border-slate-300 rounded-lg outline-none" />
              <input value={newLast} onChange={(e) => setNewLast(e.target.value)} placeholder="นามสกุล" className="px-2.5 py-2 bg-white border border-slate-300 rounded-lg outline-none" />
              <select value={newPos} onChange={(e) => setNewPos(e.target.value)} className="px-2.5 py-2 bg-white border border-slate-300 rounded-lg outline-none">
                {db.positions.map((p) => (
                  <option key={p.position_code} value={p.position_code}>{p.position_code}</option>
                ))}
              </select>
              <input value={newBranch} onChange={(e) => setNewBranch(e.target.value)} placeholder="สาขา" className="px-2.5 py-2 bg-white border border-slate-300 rounded-lg outline-none" />
              <input value={newZone} onChange={(e) => setNewZone(e.target.value)} placeholder="เขต" className="px-2.5 py-2 bg-white border border-slate-300 rounded-lg outline-none" />
              <input value={newRegion} onChange={(e) => setNewRegion(e.target.value)} placeholder="ภาค" className="px-2.5 py-2 bg-white border border-slate-300 rounded-lg outline-none" />
              <button type="submit" className="px-3 py-2 bg-[#002D63] hover:bg-[#0056B3] text-white font-semibold rounded-lg inline-flex items-center justify-center gap-1 whitespace-nowrap">
                <Plus className="h-3.5 w-3.5" />
                <span>เพิ่ม</span>
              </button>
            </form>

            <input
              type="text"
              value={masterSearch}
              onChange={(e) => setMasterSearch(e.target.value)}
              placeholder="ค้นหาใน Master DB..."
              className="w-full sm:w-72 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 outline-none focus:border-[#0056B3]"
            />

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">รหัส</th>
                    <th className="px-4 py-2.5 font-semibold">ชื่อ-นามสกุล</th>
                    <th className="px-4 py-2.5 font-semibold">ตำแหน่ง</th>
                    <th className="px-4 py-2.5 font-semibold">สาขา</th>
                    <th className="px-4 py-2.5 font-semibold">เขต</th>
                    <th className="px-4 py-2.5 font-semibold">ภาค</th>
                    <th className="px-4 py-2.5 font-semibold text-center">ลบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMaster.map((m) => (
                    <tr key={m.emp_id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono font-semibold text-[#002D63]">{m.emp_id}</td>
                      <td className="px-4 py-2.5 text-slate-800 whitespace-nowrap">{m.first_name} {m.last_name}</td>
                      <td className="px-4 py-2.5 text-slate-600">{m.position_code}</td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{m.branch_name}</td>
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{m.zone}</td>
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{m.region}</td>
                      <td className="px-4 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            deleteMasterEmployee(m.emp_id, adminId);
                            showToast(`ลบรหัส ${m.emp_id} ออกจาก Master DB แล้ว`, 'info');
                          }}
                          className="text-rose-500 hover:text-rose-700 p-1"
                          aria-label={`ลบ ${m.emp_id}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
