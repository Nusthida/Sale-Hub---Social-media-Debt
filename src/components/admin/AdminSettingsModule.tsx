import React, { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { Modal } from '../Modal';
import { useStore } from '../../context/StoreContext';

interface AdminSettingsModuleProps {
  adminId: string;
}

const SALES_POSITIONS = ['CLSA', 'CFSA', 'CISA', 'AL', 'CLSM', 'BM'];

export const AdminSettingsModule: React.FC<AdminSettingsModuleProps> = ({ adminId }) => {
  const {
    db,
    updateActivateCriteria,
    toggleProductDebtFlag,
    toggleProductVisiblePosition,
    resetDemoDatabase,
    showToast,
  } = useStore();

  const [minPost, setMinPost] = useState(db?.activate_criteria.min_post ?? 3);
  const [minClip, setMinClip] = useState(db?.activate_criteria.min_clip ?? 2);
  const [minLive, setMinLive] = useState(db?.activate_criteria.min_live ?? 1);
  const [backdateDays, setBackdateDays] = useState(db?.activate_criteria.backdate_limit_days ?? 3);
  const [deadline, setDeadline] = useState(db?.activate_criteria.submit_deadline ?? '2026-12-28');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  if (!db) return null;

  const handleSaveCriteria = (e: React.FormEvent) => {
    e.preventDefault();
    updateActivateCriteria(
      {
        ...db.activate_criteria,
        min_post: Number(minPost) || 1,
        min_clip: Number(minClip) || 1,
        min_live: Number(minLive) || 1,
        backdate_limit_days: Math.max(0, Number(backdateDays) || 0),
        submit_deadline: deadline,
      },
      adminId,
    );
    showToast('บันทึกเกณฑ์ Activate รายเดือนเรียบร้อย', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Activate Criteria */}
        <form onSubmit={handleSaveCriteria} className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 text-xs">
          <h2 className="text-sm font-semibold text-[#002D63] border-b border-slate-100 pb-2.5">
            เกณฑ์ Activate รายเดือน ({db.current_period_label})
          </h2>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-slate-500 mb-1">Post ขั้นต่ำ</label>
              <input type="number" min={0} value={minPost} onChange={(e) => setMinPost(Number(e.target.value))} className="w-full px-2.5 py-2 font-mono border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Clip ขั้นต่ำ</label>
              <input type="number" min={0} value={minClip} onChange={(e) => setMinClip(Number(e.target.value))} className="w-full px-2.5 py-2 font-mono border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Live ขั้นต่ำ</label>
              <input type="number" min={0} value={minLive} onChange={(e) => setMinLive(Number(e.target.value))} className="w-full px-2.5 py-2 font-mono border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-slate-500 mb-1">บันทึกย้อนหลังได้ไม่เกิน (วัน)</label>
            <input type="number" min={0} value={backdateDays} onChange={(e) => setBackdateDays(Number(e.target.value))} className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">วันปิดรอบส่งกิจกรรม</label>
            <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#002D63] hover:bg-[#0056B3] text-white font-semibold rounded-xl inline-flex items-center justify-center gap-1.5">
            <Save className="h-3.5 w-3.5" />
            <span>บันทึกเกณฑ์</span>
          </button>
        </form>

        {/* Products Master */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-[#002D63]">ตั้งค่าผลิตภัณฑ์ (มีผลกับฟอร์มบันทึกยอดทันที)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">หมวดหลัก / ผลิตภัณฑ์ย่อย</th>
                  <th className="px-4 py-3 font-semibold text-center">นับยอด</th>
                  <th className="px-4 py-3 font-semibold text-center">รวบหนี้</th>
                  <th className="px-4 py-3 font-semibold">ตำแหน่งที่มองเห็น (คลิกเพื่อสลับ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.products.map((p) => (
                  <tr key={p.product_code} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <span className="block text-[11px] font-semibold text-[#0056B3]">{p.category}</span>
                      <span className="font-semibold text-slate-800">{p.product_name}</span>
                      <span className="block text-[11px] text-slate-400 font-mono">
                        {p.product_code} · หน่วยนับ: {p.unit_label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-slate-600 whitespace-nowrap">
                      {p.count_amount ? 'บาท' : '- (ไม่นับยอด)'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={p.allow_debt_flag}
                        onChange={(e) => {
                          toggleProductDebtFlag(p.product_code, e.target.checked, adminId);
                          showToast(`อัปเดตสิทธิ์รวบหนี้ของ ${p.product_code} แล้ว`, 'info');
                        }}
                        className="h-4 w-4 accent-[#0056B3] cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {SALES_POSITIONS.map((pos) => {
                          const on = p.visible_positions.includes(pos);
                          return (
                            <button
                              key={pos}
                              type="button"
                              onClick={() => toggleProductVisiblePosition(p.product_code, pos, adminId)}
                              className={`px-2 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                                on
                                  ? 'bg-[#002D63] border-[#002D63] text-white'
                                  : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
                              }`}
                            >
                              {pos}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Audit Log & Reset Demo Data */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-[#002D63]">ประวัติการเปลี่ยนแปลงระบบ (Audit Log)</h2>
          </div>
          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">เวลา</th>
                  <th className="px-4 py-2.5 font-semibold">ผู้ทำรายการ</th>
                  <th className="px-4 py-2.5 font-semibold">การกระทำ</th>
                  <th className="px-4 py-2.5 font-semibold">รายละเอียด</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.audit_logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-slate-500 whitespace-nowrap">{log.created_at}</td>
                    <td className="px-4 py-2.5 font-mono text-[#002D63]">{log.actor_emp_id}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-800 whitespace-nowrap">{log.action}</td>
                    <td className="px-4 py-2.5 text-slate-600">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
          <h2 className="text-sm font-semibold text-[#002D63]">การเชื่อมต่อฐานข้อมูล &amp; ข้อมูลจำลอง</h2>
          <p className="text-slate-600 leading-relaxed">
            ขณะนี้ระบบบันทึกข้อมูลแบบ <strong>Local Storage</strong> ในเบราว์เซอร์ เมื่อพร้อมย้ายขึ้น Supabase ให้รันไฟล์ <span className="font-mono">supabase/schema.sql</span> และตั้งค่า Environment Variables บน Netlify
          </p>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="w-full py-2.5 border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold rounded-xl inline-flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>รีเซ็ตข้อมูลจำลองกลับค่าเริ่มต้น</span>
          </button>
        </div>
      </div>

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="ยืนยันรีเซ็ตข้อมูลจำลอง"
        subtitle="การดำเนินการนี้จะคืนค่าข้อมูลทั้งหมดกลับสู่ชุดตัวอย่างเริ่มต้น"
        maxWidth="max-w-sm"
      >
        <div className="flex justify-end gap-2 text-xs">
          <button type="button" onClick={() => setConfirmResetOpen(false)} className="px-4 py-2 border border-slate-300 rounded-xl text-slate-600">
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={async () => {
              await resetDemoDatabase();
              setConfirmResetOpen(false);
              showToast('รีเซ็ตข้อมูลจำลองเรียบร้อยแล้ว', 'info');
            }}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl"
          >
            ยืนยันรีเซ็ต
          </button>
        </div>
      </Modal>
    </div>
  );
};
