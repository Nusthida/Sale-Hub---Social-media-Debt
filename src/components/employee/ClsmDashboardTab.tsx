import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { Avatar } from '../Avatar';
import { Modal } from '../Modal';
import { calcEmployeeCreditStats, calcSalesStats, formatTHB, getActivateProgress } from '../../lib/analytics';
import { useStore } from '../../context/StoreContext';
import type { UserAccount } from '../../types/models';

interface ClsmDashboardTabProps {
  supervisor: UserAccount;
}

export const ClsmDashboardTab: React.FC<ClsmDashboardTabProps> = ({ supervisor }) => {
  const { db, reviewSalesEntry, reviewActivity, showToast } = useStore();
  const [queueTab, setQueueTab] = useState<'sales' | 'activities'>('sales');
  const [returnTarget, setReturnTarget] = useState<{ type: 'sales' | 'activity'; id: string } | null>(null);
  const [returnReason, setReturnReason] = useState('');

  const teamMembers = useMemo(() => {
    if (!db) return [];
    return db.users.filter((u) => u.supervisor_emp_id === supervisor.emp_id);
  }, [db, supervisor.emp_id]);

  const teamIds = useMemo(() => teamMembers.map((m) => m.emp_id), [teamMembers]);

  const teamEntries = useMemo(() => {
    if (!db) return [];
    return db.sales_entries.filter((e) => teamIds.includes(e.emp_id));
  }, [db, teamIds]);

  if (!db) return null;

  const teamStats = calcSalesStats(teamEntries);
  const pendingSales = teamEntries.filter((e) => e.status === 'ส่งตรวจ');
  const pendingActs = db.social_activities.filter(
    (a) => teamIds.includes(a.emp_id) && a.review_status === 'ส่งตรวจ',
  );
  const notSubmittedCount = teamMembers.filter(
    (m) => !teamEntries.some((e) => e.emp_id === m.emp_id && e.period_month === db.current_period),
  ).length;
  const prodMap = new Map(db.products.map((p) => [p.product_code, p]));
  const userMap = new Map(db.users.map((u) => [u.emp_id, u]));

  const handleConfirmReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    const reason = returnReason.trim() || 'กรุณาตรวจสอบข้อมูลและส่งใหม่อีกครั้ง';
    if (returnTarget.type === 'sales') {
      reviewSalesEntry(returnTarget.id, 'ส่งกลับ', reason, supervisor.emp_id);
      showToast(`ส่งกลับใบยอดขาย ${returnTarget.id} เรียบร้อย`, 'info');
    } else {
      reviewActivity(returnTarget.id, 'ส่งกลับ', supervisor.emp_id, reason);
      showToast('ส่งกลับกิจกรรมเรียบร้อย', 'info');
    }
    setReturnTarget(null);
    setReturnReason('');
  };

  return (
    <div className="space-y-6">
      {/* Scope Header */}
      <section className="bg-[#002D63] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">Dashboard หัวหน้าทีม (CLSM)</h1>
          <p className="text-xs text-blue-100 mt-1">
            ขอบเขตข้อมูลลูกทีมภายใต้คุณ{supervisor.first_name} {supervisor.last_name} · {teamMembers.length} คน
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-blue-200">รายการรอตรวจสอบ</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-orange-300">
            {pendingSales.length + pendingActs.length}
          </div>
        </div>
      </section>

      {/* Team KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">ยอดขายรวมทีม (ไม่นับซ้ำ)</p>
          <p className="text-xl font-bold font-mono tabular-nums text-[#002D63] mt-1">
            {formatTHB(teamStats.totalAmount)} ฿
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">ยอดรวบหนี้ทีม (Debt Expert)</p>
          <p className="text-xl font-bold font-mono tabular-nums text-[#0056B3] mt-1">
            {formatTHB(teamStats.debtTotal)} ฿
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">ยอดจาก Social ทีม</p>
          <p className="text-xl font-bold font-mono tabular-nums text-[#F68B1F] mt-1">
            {formatTHB(teamStats.socialTotal)} ฿
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">ยังไม่ส่งยอดเดือนนี้</p>
          <p className={`text-xl font-bold font-mono tabular-nums mt-1 ${notSubmittedCount > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
            {notSubmittedCount} คน
          </p>
        </div>
      </section>

      {/* Review Queue */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h2 className="text-sm font-semibold text-[#002D63]">คิวตรวจสอบอนุมัติ</h2>
          <div className="inline-flex p-1 bg-slate-100 rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => setQueueTab('sales')}
              className={`px-3 py-1.5 rounded-md whitespace-nowrap ${
                queueTab === 'sales' ? 'bg-white text-[#002D63] font-semibold' : 'text-slate-600'
              }`}
            >
              ยอดขายรอตรวจ ({pendingSales.length})
            </button>
            <button
              type="button"
              onClick={() => setQueueTab('activities')}
              className={`px-3 py-1.5 rounded-md whitespace-nowrap ${
                queueTab === 'activities' ? 'bg-white text-[#002D63] font-semibold' : 'text-slate-600'
              }`}
            >
              กิจกรรม Social รอตรวจ ({pendingActs.length})
            </button>
          </div>
        </div>

        {queueTab === 'sales' ? (
          pendingSales.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">ไม่มีใบยอดขายรอตรวจสอบ</p>
          ) : (
            <div className="space-y-3">
              {pendingSales.map((entry) => {
                const owner = userMap.get(entry.emp_id);
                const fullTotal = entry.items.reduce((s, i) => s + i.amount, 0);
                return (
                  <div key={entry.entry_id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-sm font-semibold text-[#002D63]">
                          {owner ? `${owner.first_name} ${owner.last_name}` : entry.emp_id}
                        </span>
                        <span className="text-xs text-slate-500 ml-2 font-mono">
                          {entry.entry_id} · {entry.sales_date}
                        </span>
                      </div>
                      <span className="text-sm font-bold font-mono tabular-nums text-[#002D63]">
                        {formatTHB(fullTotal)} ฿
                      </span>
                    </div>

                    <div className="divide-y divide-slate-200/70 text-xs">
                      {entry.items.map((it) => (
                        <div key={it.item_id} className="py-1.5 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-slate-700">
                            {prodMap.get(it.product_code)?.product_name || it.product_code} ({it.qty})
                            {it.is_debt ? ' · รวบหนี้' : ''}
                            {it.is_social ? ` · Social ${it.platform}` : ''}
                            {it.is_refer ? ` · Refer 50:50 (${it.referrer_emp_id})` : ''}
                          </span>
                          <span className="font-mono tabular-nums font-medium">{formatTHB(it.amount)} ฿</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setReturnTarget({ type: 'sales', id: entry.entry_id });
                          setReturnReason('');
                        }}
                        className="px-3.5 py-2 border border-rose-300 text-rose-700 hover:bg-rose-50 bg-white text-xs font-semibold rounded-lg"
                      >
                        ส่งกลับแก้ไข
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          reviewSalesEntry(entry.entry_id, 'ผ่าน', '', supervisor.emp_id);
                          showToast(`อนุมัติใบยอดขาย ${entry.entry_id} เรียบร้อย`, 'success');
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>อนุมัติ</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : pendingActs.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">ไม่มีกิจกรรม Social รอตรวจสอบ</p>
        ) : (
          <div className="space-y-3">
            {pendingActs.map((act) => {
              const owner = userMap.get(act.emp_id);
              return (
                <div key={act.activity_id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs space-y-1">
                    <p className="text-sm font-semibold text-[#002D63]">
                      {owner ? `${owner.first_name} ${owner.last_name}` : act.emp_id} · [{act.activity_type}] {act.topic}
                    </p>
                    <p className="text-slate-600 font-mono tabular-nums">
                      {act.activity_date} · {act.platform}
                    </p>
                    {act.is_backdated && (
                      <p className="text-amber-800 font-medium">
                        เหตุผลย้อนหลัง: {act.backdate_reason}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setReturnTarget({ type: 'activity', id: act.activity_id });
                        setReturnReason('');
                      }}
                      className="px-3.5 py-2 border border-rose-300 text-rose-700 bg-white hover:bg-rose-50 text-xs font-semibold rounded-lg"
                    >
                      ส่งกลับ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        reviewActivity(act.activity_id, 'ผ่าน', supervisor.emp_id);
                        showToast('อนุมัติกิจกรรมเรียบร้อย', 'success');
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
                    >
                      อนุมัติ
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Team Summary Table */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-[#002D63]">สรุปผลงานรายบุคคลในทีม</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">พนักงาน</th>
                <th className="px-4 py-3 font-semibold">ตำแหน่ง / สาขา</th>
                <th className="px-4 py-3 text-right font-semibold">เครดิตสุทธิ</th>
                <th className="px-4 py-3 text-right font-semibold">ยอดรวบหนี้</th>
                <th className="px-4 py-3 text-right font-semibold">ยอด Social</th>
                <th className="px-4 py-3 font-semibold">สถานะ Social</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teamMembers.map((m) => {
                const ms = calcEmployeeCreditStats(m.emp_id, db.sales_entries);
                const prog = m.is_social_member
                  ? getActivateProgress(m.emp_id, db.social_activities, db.activate_criteria)
                  : null;
                return (
                  <tr key={m.emp_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar src={m.avatar_url} name={`${m.first_name} ${m.last_name}`} className="w-7 h-7 rounded-full" />
                        <span className="font-semibold text-slate-800 whitespace-nowrap">
                          {m.first_name} {m.last_name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {m.position_code} · {m.branch_name}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#002D63]">
                      {formatTHB(ms.netCreditAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0056B3]">
                      {formatTHB(ms.debtTotal)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#F68B1F]">
                      {m.is_social_member ? formatTHB(ms.socialTotal) : '-'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {m.is_social_member && prog ? (
                        <span className={prog.isActivated ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-medium'}>
                          {prog.isActivated ? 'Active' : `รอครบเกณฑ์ (${prog.post}/${prog.clip}/${prog.live})`}
                        </span>
                      ) : (
                        <span className="text-slate-400">ไม่ใช่สมาชิก</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        title="ส่งกลับรายการให้แก้ไข"
        subtitle="ระบุเหตุผลเพื่อให้พนักงานแก้ไขและส่งตรวจใหม่อีกครั้ง"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirmReturn} className="space-y-4 text-xs">
          <textarea
            rows={3}
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
            placeholder="เช่น กรุณาตรวจสอบยอดอนุมัติหรือแนบลิงก์หลักฐานเพิ่มเติม"
            className="w-full px-3 py-2.5 border border-slate-300 rounded-xl outline-none focus:border-[#0056B3] resize-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReturnTarget(null)}
              className="px-4 py-2 border border-slate-300 rounded-xl text-slate-600 font-medium"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold"
            >
              ยืนยันส่งกลับ
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
