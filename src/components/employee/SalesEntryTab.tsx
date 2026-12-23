import React, { useMemo, useState } from 'react';
import { Plus, Send, Trash2 } from 'lucide-react';
import { formatTHB, getTodayISO, THAI_MONTHS_FULL } from '../../lib/analytics';
import { useStore } from '../../context/StoreContext';
import type { ProductCategory, SocialPlatform, UserAccount } from '../../types/models';

interface DraftLine {
  key: string;
  category: ProductCategory;
  product_code: string;
  qty: number;
  amount: string;
  is_debt: boolean;
  is_social: boolean;
  is_from_other: boolean;
  platform: SocialPlatform;
  related_activity_id: string;
  is_refer: boolean;
  referrer_emp_id: string;
  note: string;
}

interface SalesEntryTabProps {
  user: UserAccount;
  onSubmitted: () => void;
}

export const SalesEntryTab: React.FC<SalesEntryTabProps> = ({ user, onSubmitted }) => {
  const { db, submitSalesEntry, showToast } = useStore();

  const visibleProducts = useMemo(() => {
    if (!db) return [];
    const active = [...db.products]
      .filter((p) => p.is_active)
      .sort((a, b) => a.sort_order - b.sort_order);
    const matched = active.filter((p) => p.visible_positions.includes(user.position_code));
    return matched.length > 0 ? matched : active;
  }, [db, user.position_code]);

  const availableCategories = useMemo(() => {
    const order: ProductCategory[] = [
      'Home Loan',
      'Auto Loan',
      'Unsecure Loan',
      'BA Life',
      'BA Non life',
    ];
    const present = new Set(visibleProducts.map((p) => p.category));
    return order.filter((c) => present.has(c));
  }, [visibleProducts]);

  const myDoneActivities = useMemo(() => {
    if (!db) return [];
    return db.social_activities.filter(
      (a) => a.emp_id === user.emp_id && a.activity_status === 'ทำแล้ว',
    );
  }, [db, user.emp_id]);

  const createEmptyLine = (categoryOverride?: ProductCategory): DraftLine => {
    const cat = categoryOverride || availableCategories[0] || 'Home Loan';
    const firstProd =
      visibleProducts.find((p) => p.category === cat) || visibleProducts[0];
    return {
      key: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: firstProd?.category || cat,
      product_code: firstProd?.product_code || 'REFI',
      qty: 1,
      amount: '',
      is_debt: false,
      is_social: false,
      is_from_other: false,
      platform: 'TikTok Live',
      related_activity_id: '',
      is_refer: false,
      referrer_emp_id: '',
      note: '',
    };
  };

  const [salesDate, setSalesDate] = useState(getTodayISO());
  const [targetMonth, setTargetMonth] = useState<number>(new Date().getMonth() + 1);
  const [agentCount, setAgentCount] = useState<number>(0);
  const [lines, setLines] = useState<DraftLine[]>(() => [createEmptyLine()]);

  const updateLine = <K extends keyof DraftLine>(idx: number, key: K, val: DraftLine[K]) => {
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== idx) return line;
        const next = { ...line, [key]: val };
        if (key === 'category') {
          const catProds = visibleProducts.filter((p) => p.category === val);
          const first = catProds[0];
          if (first) {
            next.product_code = first.product_code;
            if (!first.allow_debt_flag) next.is_debt = false;
            if (!first.count_amount) next.amount = '';
          }
        }
        if (key === 'product_code') {
          const prod = visibleProducts.find((p) => p.product_code === val);
          if (prod) {
            next.category = prod.category;
            if (!prod.allow_debt_flag) next.is_debt = false;
            if (!prod.count_amount) next.amount = '';
          }
        }
        return next;
      }),
    );
  };

  const addLine = () => {
    setLines((prev) => [...prev, createEmptyLine()]);
  };

  const removeLine = (idx: number) => {
    if (lines.length <= 1) {
      showToast('ต้องมีอย่างน้อย 1 บรรทัดรายการ', 'info');
      return;
    }
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const summary = useMemo(() => {
    let total = 0;
    let debt = 0;
    let social = 0;
    let ownerNet = 0;
    let referShare = 0;
    for (const l of lines) {
      const prod = visibleProducts.find((p) => p.product_code === l.product_code);
      const amt = prod && !prod.count_amount ? 0 : Number(l.amount) || 0;
      total += amt;
      if (l.is_debt) debt += amt;
      if (user.is_social_member && l.is_social) social += amt;
      if (l.is_refer) {
        ownerNet += amt * 0.5;
        referShare += amt * 0.5;
      } else {
        ownerNet += amt;
      }
    }
    return { total, debt, social, ownerNet, referShare };
  }, [lines, user.is_social_member, visibleProducts]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitSalesEntry({
      emp_id: user.emp_id,
      sales_date: salesDate,
      target_month: targetMonth,
      agent_count: agentCount,
      items: lines.map((l) => {
        const prod = visibleProducts.find((p) => p.product_code === l.product_code);
        const amt = prod && !prod.count_amount ? 0 : Number(l.amount) || 0;
        return {
          product_code: l.product_code,
          qty: Number(l.qty) || 0,
          amount: amt,
          is_debt: l.is_debt,
          is_social: user.is_social_member ? l.is_social : false,
          is_from_other: l.is_from_other,
          platform: user.is_social_member && l.is_social ? l.platform : '',
          related_activity_id: user.is_social_member && l.is_social ? l.related_activity_id : '',
          is_refer: l.is_refer,
          referrer_emp_id: l.is_refer ? l.referrer_emp_id.trim() : '',
          split_ratio: l.is_refer ? 0.5 : 1,
          note: l.note.trim(),
        };
      }),
    });

    if (!res.ok) {
      showToast(res.error || 'ไม่สามารถบันทึกยอดขายได้', 'error');
      return;
    }

    showToast(`บันทึกใบยอดขาย ${res.entry_id} สำเร็จ ส่งให้หัวหน้าทีมตรวจสอบแล้ว`, 'success');
    setLines([createEmptyLine()]);
    setAgentCount(0);
    onSubmitted();
  };

  if (!db) return null;

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl space-y-5">
      {/* Header Metadata */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold text-[#002D63]">บันทึกยอดขาย (ฟอร์มเดียวหลายผลิตภัณฑ์)</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              แสดงผลิตภัณฑ์สำหรับตำแหน่ง {user.position_code} ({visibleProducts.length} รายการ) · ห้ามกรอกชื่อหรือเบอร์โทรลูกค้า
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">วันที่ Drawdown / วันที่ขาย</label>
            <input
              type="date"
              value={salesDate}
              onChange={(e) => setSalesDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">เดือนที่ระบุผลงาน (1–12)</label>
            <select
              value={targetMonth}
              onChange={(e) => setTargetMonth(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none focus:border-[#0056B3]"
            >
              {THAI_MONTHS_FULL.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {idx + 1}. {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">จำนวนครั้งที่ใช้ Agent</label>
            <input
              type="number"
              min={0}
              value={agentCount}
              onChange={(e) => setAgentCount(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
            />
          </div>
        </div>
      </div>

      {/* Item Lines */}
      <div className="space-y-4">
        {lines.map((line, idx) => {
          const prod = visibleProducts.find((p) => p.product_code === line.product_code);
          const refEmp = line.referrer_emp_id
            ? db.employees_master.find((m) => m.emp_id === line.referrer_emp_id.trim())
            : undefined;
          const amtNum = Number(line.amount) || 0;

          return (
            <div key={line.key} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <span className="text-xs font-semibold text-[#002D63]">รายการที่ {idx + 1}</span>
                {lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeLine(idx)}
                    className="text-xs font-medium text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>ลบบรรทัด</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                <div className="sm:col-span-3">
                  <label className="block font-semibold text-slate-700 mb-1">หมวดผลิตภัณฑ์หลัก</label>
                  <select
                    value={line.category}
                    onChange={(e) => updateLine(idx, 'category', e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none focus:border-[#0056B3] font-medium text-[#002D63]"
                  >
                    {availableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-semibold text-slate-700 mb-1">ผลิตภัณฑ์ย่อย</label>
                  <select
                    value={line.product_code}
                    onChange={(e) => updateLine(idx, 'product_code', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none focus:border-[#0056B3] font-medium"
                  >
                    {visibleProducts
                      .filter((p) => p.category === line.category)
                      .map((p) => (
                        <option key={p.product_code} value={p.product_code}>
                          {p.product_name}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    จำนวน ({prod?.unit_label || 'รายการ'})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={line.qty}
                    onChange={(e) => updateLine(idx, 'qty', Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 font-mono text-center border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block font-semibold text-slate-700 mb-1">
                    {prod?.count_amount === false ? 'ยอดเงิน' : prod?.amount_label || 'ยอดเงิน (บาท)'}
                  </label>
                  {prod?.count_amount === false ? (
                    <div className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-500 text-center">
                      ไม่นับยอดเงิน (นับจำนวน{prod.unit_label}เท่านั้น)
                    </div>
                  ) : (
                    <input
                      type="number"
                      min={0}
                      value={line.amount}
                      onChange={(e) => updateLine(idx, 'amount', e.target.value)}
                      placeholder="0"
                      className="w-full px-3 py-2 font-mono text-right font-semibold text-[#002D63] border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
                    />
                  )}
                </div>
              </div>

              {/* Independent Flags: Debt / Social / Refer 50:50 */}
              <div className="flex flex-wrap gap-3 text-xs">
                {prod?.allow_debt_flag ? (
                  <label
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border cursor-pointer transition-colors ${
                      line.is_debt
                        ? 'bg-blue-50 border-[#0056B3] text-[#0056B3] font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={line.is_debt}
                      onChange={(e) => updateLine(idx, 'is_debt', e.target.checked)}
                      className="accent-[#0056B3]"
                    />
                    <span>เป็นยอดรวบหนี้ (Debt Expert)</span>
                  </label>
                ) : (
                  <span className="px-3 py-2 text-slate-400">
                    ผลิตภัณฑ์นี้ไม่ร่วมรายการรวบหนี้
                  </span>
                )}

                {user.is_social_member && (
                  <label
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border cursor-pointer transition-colors ${
                      line.is_social
                        ? 'bg-orange-50 border-[#F68B1F] text-[#E07810] font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={line.is_social}
                      onChange={(e) => updateLine(idx, 'is_social', e.target.checked)}
                      className="accent-[#F68B1F]"
                    />
                    <span>ได้จาก Social Media</span>
                  </label>
                )}

                <label
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border cursor-pointer transition-colors ${
                    line.is_refer
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-800 font-semibold'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={line.is_refer}
                    onChange={(e) => updateLine(idx, 'is_refer', e.target.checked)}
                    className="accent-emerald-600"
                  />
                  <span>เป็นเคส Refer (แบ่งยอด 50:50)</span>
                </label>

                <label
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border cursor-pointer transition-colors ${
                    line.is_from_other
                      ? 'bg-slate-100 border-slate-400 text-slate-800 font-semibold'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={line.is_from_other}
                    onChange={(e) => updateLine(idx, 'is_from_other', e.target.checked)}
                    className="accent-slate-700"
                  />
                  <span>ช่องทางอื่นๆ</span>
                </label>
              </div>

              {/* Conditional Social Fields */}
              {user.is_social_member && line.is_social && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-orange-50/50 border border-orange-200 rounded-xl p-3.5 text-xs">
                  <div>
                    <label className="block font-semibold text-[#E07810] mb-1">ช่องทางที่ได้ยอด</label>
                    <select
                      value={line.platform}
                      onChange={(e) => updateLine(idx, 'platform', e.target.value as SocialPlatform)}
                      className="w-full px-3 py-2 border border-orange-200 rounded-lg bg-white outline-none"
                    >
                      <option value="TikTok Live">TikTok Live</option>
                      <option value="TikTok Clip">TikTok Clip</option>
                      <option value="Facebook">Facebook</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">ผูกกับ Live/Clip (ไม่บังคับ)</label>
                    <select
                      value={line.related_activity_id}
                      onChange={(e) => updateLine(idx, 'related_activity_id', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white outline-none"
                    >
                      <option value="">-- ไม่ระบุกิจกรรม --</option>
                      {myDoneActivities.map((a) => (
                        <option key={a.activity_id} value={a.activity_id}>
                          [{a.activity_type}] {a.topic} ({a.activity_date})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Conditional Refer 50:50 Fields */}
              {line.is_refer && (
                <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3.5 space-y-2 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="block font-semibold text-emerald-900 mb-1">
                        รหัสพนักงานผู้แนะนำ (Refer) *
                      </label>
                      <input
                        type="text"
                        value={line.referrer_emp_id}
                        onChange={(e) => updateLine(idx, 'referrer_emp_id', e.target.value)}
                        placeholder="เช่น 10002 หรือ 18733"
                        className="w-full px-3 py-2 font-mono bg-white border border-emerald-300 rounded-lg outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div className="space-y-1">
                      <p className="font-medium text-emerald-900">
                        {refEmp
                          ? `ผู้แนะนำ: ${refEmp.first_name} ${refEmp.last_name} (${refEmp.position_code} · ${refEmp.branch_name})`
                          : line.referrer_emp_id.trim()
                          ? 'ไม่พบรหัสพนักงานนี้ใน Master DB'
                          : 'ระบุรหัสพนักงานเพื่อคำนวณส่วนแบ่งอัตโนมัติ'}
                      </p>
                      <p className="text-[11px] text-emerald-800 font-mono tabular-nums">
                        {prod?.count_amount === false
                          ? 'แบ่ง 50:50 (รายการนี้ไม่นับยอดเงิน)'
                          : `แบ่ง 50:50 — คุณได้ ${formatTHB(amtNum * 0.5)} ฿ · ผู้แนะนำได้ ${formatTHB(amtNum * 0.5)} ฿`}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <input
                type="text"
                value={line.note}
                onChange={(e) => updateLine(idx, 'note', e.target.value)}
                placeholder="หมายเหตุสั้นๆ (ห้ามกรอกชื่อ/เลขบัตร/เบอร์โทรลูกค้า)"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 outline-none focus:border-[#0056B3]"
              />
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={addLine}
        className="w-full py-2.5 border border-dashed border-[#0056B3] text-[#0056B3] hover:bg-blue-50 rounded-xl text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5"
      >
        <Plus className="h-4 w-4" />
        <span>เพิ่มบรรทัดผลิตภัณฑ์ (คีย์ผลิตภัณฑ์เดิมซ้ำเพื่อแยก Social/ปกติ/Refer ได้)</span>
      </button>

      {/* Pre-submit Summary */}
      <div className="bg-[#002D63] text-white rounded-2xl p-6 space-y-4">
        <div className="text-xs font-semibold text-blue-200">
          สรุปยอดก่อนส่งตรวจสอบ
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-[11px] text-blue-200">ยอดเต็มใบนี้</div>
            <div className="text-base font-bold font-mono tabular-nums mt-0.5">{formatTHB(summary.total)} ฿</div>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-[11px] text-sky-200">ยอดรวบหนี้</div>
            <div className="text-base font-bold font-mono tabular-nums text-sky-200 mt-0.5">{formatTHB(summary.debt)} ฿</div>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-[11px] text-orange-200">ยอดจาก Social</div>
            <div className="text-base font-bold font-mono tabular-nums text-orange-200 mt-0.5">
              {user.is_social_member ? `${formatTHB(summary.social)} ฿` : '-'}
            </div>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-[11px] text-emerald-200">เครดิตสุทธิของคุณ</div>
            <div className="text-base font-bold font-mono tabular-nums text-emerald-200 mt-0.5">{formatTHB(summary.ownerNet)} ฿</div>
          </div>
        </div>
        {summary.referShare > 0 && (
          <p className="text-[11px] text-emerald-200 font-mono tabular-nums">
            แบ่งเครดิตให้ผู้แนะนำ (Refer 50:50) รวม {formatTHB(summary.referShare)} ฿
          </p>
        )}
        <button
          type="submit"
          className="w-full py-3 bg-[#F68B1F] hover:bg-[#E07810] text-white font-semibold text-sm rounded-xl transition-colors inline-flex items-center justify-center gap-2"
        >
          <Send className="h-4 w-4" />
          <span>ยืนยันและส่งใบบันทึกยอดขาย</span>
        </button>
      </div>
    </form>
  );
};
