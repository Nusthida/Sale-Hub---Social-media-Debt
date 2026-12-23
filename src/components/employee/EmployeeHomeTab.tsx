import React from 'react';
import { AlertCircle, ArrowRight, PlusCircle } from 'lucide-react';
import { Avatar } from '../Avatar';
import { calcEmployeeCreditStats, formatTHB, getActivateProgress } from '../../lib/analytics';
import type { ActivateCriteria, SalesEntry, SocialActivity, UserAccount } from '../../types/models';

interface EmployeeHomeTabProps {
  user: UserAccount;
  entries: SalesEntry[];
  activities: SocialActivity[];
  criteria: ActivateCriteria;
  periodLabel: string;
  onNavigate: (tab: string) => void;
}

export const EmployeeHomeTab: React.FC<EmployeeHomeTabProps> = ({
  user,
  entries,
  activities,
  criteria,
  periodLabel,
  onNavigate,
}) => {
  const stats = calcEmployeeCreditStats(user.emp_id, entries);
  const myEntries = entries.filter((e) => e.emp_id === user.emp_id);
  const returnedCount = myEntries.filter((e) => e.status === 'ส่งกลับ').length;
  const prog = user.is_social_member
    ? getActivateProgress(user.emp_id, activities, criteria)
    : null;

  return (
    <div className="space-y-6">
      {/* Primary Welcome & Action Banner */}
      <section className="bg-[#002D63] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <Avatar
            src={user.avatar_url}
            name={`${user.first_name} ${user.last_name}`}
            className="w-14 h-14 rounded-xl border border-white/25"
          />
          <div>
            <h1 className="text-xl font-bold leading-tight">
              {user.first_name} {user.last_name}
            </h1>
            <p className="text-xs text-blue-100 mt-1">
              {user.position_code} · {user.branch_name} · รอบเดือน {periodLabel}
              {user.is_social_member ? ' · สมาชิก Social Media Club' : ' · พนักงานขายทั่วไป'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="md:hidden mt-1.5 text-xs text-orange-200 underline underline-offset-2"
            >
              โปรไฟล์ / ออกจากระบบ
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('sales')}
          className="px-5 py-3 bg-[#F68B1F] hover:bg-[#E07810] text-white font-semibold text-sm rounded-xl transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <PlusCircle className="h-4 w-4" />
          <span>บันทึกยอดขาย</span>
        </button>
      </section>

      {returnedCount > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              มีรายการยอดขายถูกส่งกลับเพื่อตรวจสอบ <strong>{returnedCount} รายการ</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="font-semibold text-rose-700 hover:underline whitespace-nowrap"
          >
            ดูรายการ
          </button>
        </div>
      )}

      {/* Core Totals Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">เครดิตยอดขายสุทธิ (รวม Refer 50:50)</p>
          <p className="text-2xl font-bold text-[#002D63] tabular-nums font-mono mt-1.5">
            {formatTHB(stats.netCreditAmount)} <span className="text-sm font-sans font-medium text-slate-500">฿</span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">ยอดรวบหนี้ (Debt Expert)</p>
          <p className="text-2xl font-bold text-[#0056B3] tabular-nums font-mono mt-1.5">
            {formatTHB(stats.debtTotal)} <span className="text-sm font-sans font-medium text-slate-500">฿</span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">
            {user.is_social_member ? 'ยอดที่ได้จาก Social' : 'ยอดบันทึกเต็ม (ก่อนแบ่ง)'}
          </p>
          <p className="text-2xl font-bold text-[#F68B1F] tabular-nums font-mono mt-1.5">
            {formatTHB(user.is_social_member ? stats.socialTotal : stats.totalAmount)}{' '}
            <span className="text-sm font-sans font-medium text-slate-500">฿</span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">เครดิต Refer 50:50 (รับเข้า)</p>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums font-mono mt-1.5">
            +{formatTHB(stats.referSplitReceived)}{' '}
            <span className="text-sm font-sans font-medium text-slate-500">฿</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            แบ่งออกให้ผู้แนะนำ {formatTHB(stats.referSplitGiven)} ฿
          </p>
        </div>
      </section>

      {/* 4-Group Sales Matrix */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#002D63]">
            สรุปยอดขาย 4 กลุ่ม (ยอดชุดเดียว ไม่นับซ้ำ)
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            จำนวน {stats.totalCases} เคส · ใช้ Agent {stats.totalAgents} ครั้ง
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p className="text-slate-500">1. รวบหนี้จาก Social</p>
            <p className="text-lg font-bold text-[#F68B1F] tabular-nums font-mono mt-1">
              {user.is_social_member ? `${formatTHB(stats.debtSocial)} ฿` : '-'}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p className="text-slate-500">2. รวบหนี้ช่องทางปกติ</p>
            <p className="text-lg font-bold text-[#0056B3] tabular-nums font-mono mt-1">
              {formatTHB(stats.debtNormal)} ฿
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p className="text-slate-500">3. Social (ไม่ใช่รวบหนี้)</p>
            <p className="text-lg font-bold text-slate-800 tabular-nums font-mono mt-1">
              {user.is_social_member ? `${formatTHB(stats.nonDebtSocial)} ฿` : '-'}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p className="text-slate-500">4. ยอดขายปกติ</p>
            <p className="text-lg font-bold text-slate-800 tabular-nums font-mono mt-1">
              {formatTHB(stats.nonDebtNormal)} ฿
            </p>
          </div>
        </div>
      </section>

      {/* Social Activate Progress (Only Social Members) */}
      {user.is_social_member && prog && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#002D63]">
                ความคืบหน้า Activate ประจำเดือน {periodLabel}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                ปิดรอบส่งงาน {criteria.submit_deadline} · นับเฉพาะกิจกรรมที่ผ่านการตรวจสอบ
              </p>
            </div>
            <span
              className={`text-xs font-semibold ${
                prog.isActivated ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {prog.isActivated ? 'ผ่านเกณฑ์ Active แล้ว' : 'กำลังสะสมกิจกรรม'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center">
            {[
              { label: 'Post', val: prog.post, min: criteria.min_post },
              { label: 'Clip', val: prog.clip, min: criteria.min_clip },
              { label: 'Live', val: prog.live, min: criteria.min_live },
            ].map((item) => {
              const pct = Math.min(100, Math.round((item.val / Math.max(1, item.min)) * 100));
              return (
                <div key={item.label} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="text-xs text-slate-500">{item.label}</div>
                  <div className="text-xl font-bold text-[#002D63] tabular-nums font-mono">
                    {item.val}/{item.min}
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        item.val >= item.min ? 'bg-emerald-600' : 'bg-[#F68B1F]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('card')}
              className="text-xs font-semibold text-[#002D63] hover:text-[#0056B3] inline-flex items-center gap-1"
            >
              <span>จัดการการ์ด Social 16:9</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('activities')}
              className="text-xs font-semibold text-[#F68B1F] hover:text-[#E07810] inline-flex items-center gap-1"
            >
              <span>ลงตาราง Live และส่งกิจกรรม</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
