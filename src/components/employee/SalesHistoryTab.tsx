import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { calcEmployeeCreditStats, formatTHB, THAI_MONTHS } from '../../lib/analytics';
import type { Product, SalesEntry, UserAccount } from '../../types/models';

interface SalesHistoryTabProps {
  user: UserAccount;
  entries: SalesEntry[];
  users: UserAccount[];
  products: Product[];
}

const PIE_COLORS = ['#002D63', '#0056B3', '#F68B1F', '#16A34A', '#64748B', '#0891B2'];

export const SalesHistoryTab: React.FC<SalesHistoryTabProps> = ({
  user,
  entries,
  users,
  products,
}) => {
  const prodMap = useMemo(() => new Map(products.map((p) => [p.product_code, p])), [products]);
  const userMap = useMemo(() => new Map(users.map((u) => [u.emp_id, u])), [users]);

  const myEntries = useMemo(
    () => entries.filter((e) => e.emp_id === user.emp_id),
    [entries, user.emp_id],
  );

  const incomingRefers = useMemo(() => {
    const list: Array<{
      entry_id: string;
      sales_date: string;
      owner_name: string;
      product_name: string;
      full_amount: number;
      my_share: number;
      status: string;
    }> = [];
    for (const e of entries) {
      if (e.emp_id === user.emp_id || e.status === 'ยกเลิก') continue;
      for (const it of e.items) {
        if (it.is_refer && it.referrer_emp_id === user.emp_id) {
          const owner = userMap.get(e.emp_id);
          list.push({
            entry_id: e.entry_id,
            sales_date: e.sales_date,
            owner_name: owner ? `${owner.first_name} ${owner.last_name}` : e.emp_id,
            product_name: prodMap.get(it.product_code)?.product_name || it.product_code,
            full_amount: it.amount,
            my_share: it.amount * 0.5,
            status: e.status,
          });
        }
      }
    }
    return list;
  }, [entries, user.emp_id, prodMap, userMap]);

  const stats = useMemo(() => calcEmployeeCreditStats(user.emp_id, entries), [user.emp_id, entries]);

  const barData = THAI_MONTHS.map((label, i) => ({
    month: label,
    amount: Math.round(stats.byMonth[i] || 0),
  }));

  const pieData = Object.entries(stats.byProduct)
    .filter(([, val]) => val > 0)
    .map(([code, val]) => ({
      name: prodMap.get(code)?.product_code || code,
      value: Math.round(val),
    }));

  const statusTextClass = (status: string) => {
    if (status === 'ผ่าน') return 'text-emerald-700 font-semibold';
    if (status === 'ส่งกลับ') return 'text-rose-700 font-semibold';
    return 'text-amber-700 font-semibold';
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#002D63] mb-3">
            กราฟยอดเครดิตรายเดือน (ม.ค. – ธ.ค.)
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: unknown) => [`${formatTHB(Number(v))} ฿`, 'ยอดเครดิต']} />
                <Bar dataKey="amount" fill="#002D63" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#002D63] mb-3">
            สัดส่วนยอดเครดิตตามผลิตภัณฑ์
          </h2>
          {pieData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400">
              ยังไม่มีข้อมูลยอดขาย
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2}>
                    {pieData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: unknown) => [`${formatTHB(Number(v))} ฿`, 'ยอด']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Incoming Refer 50:50 */}
      {incomingRefers.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-[#002D63]">
              เคส Refer 50:50 ที่ได้รับเครดิตจากเพื่อนร่วมงาน ({incomingRefers.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">เลขที่ใบ</th>
                  <th className="px-4 py-3 font-semibold">วันที่</th>
                  <th className="px-4 py-3 font-semibold">ผู้บันทึก</th>
                  <th className="px-4 py-3 font-semibold">ผลิตภัณฑ์</th>
                  <th className="px-4 py-3 text-right font-semibold">ยอดเต็ม</th>
                  <th className="px-4 py-3 text-right font-semibold">ส่วนแบ่งของคุณ (50%)</th>
                  <th className="px-4 py-3 font-semibold">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {incomingRefers.map((r, i) => (
                  <tr key={`${r.entry_id}-${i}`} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-[#002D63]">{r.entry_id}</td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600">{r.sales_date}</td>
                    <td className="px-4 py-3 text-slate-800">{r.owner_name}</td>
                    <td className="px-4 py-3 text-slate-700">{r.product_name}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-500">{formatTHB(r.full_amount)} ฿</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-emerald-700">+{formatTHB(r.my_share)} ฿</td>
                    <td className={`px-4 py-3 ${statusTextClass(r.status)}`}>{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Own Submitted Entries */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[#002D63]">
          ประวัติการบันทึกยอดขายของฉัน ({myEntries.length} ใบ)
        </h2>

        {myEntries.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-400">
            ยังไม่มีประวัติการบันทึกยอดขาย
          </div>
        ) : (
          myEntries.map((entry) => {
            const fullSum = entry.items.reduce((s, it) => s + it.amount, 0);
            return (
              <div key={entry.entry_id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-[#002D63] text-sm">{entry.entry_id}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">{entry.sales_date}</span>
                    <span>·</span>
                    <span>เดือน {entry.target_month}</span>
                    <span>·</span>
                    <span>Agent {entry.agent_count} ครั้ง</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-mono tabular-nums font-bold text-[#002D63] text-sm">
                      {formatTHB(fullSum)} ฿
                    </span>
                    <span className={statusTextClass(entry.status)}>{entry.status}</span>
                  </div>
                </div>

                {entry.review_note && (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                    หมายเหตุตรวจสอบ: {entry.review_note}
                  </p>
                )}

                <div className="divide-y divide-slate-100">
                  {entry.items.map((it) => {
                    const p = prodMap.get(it.product_code);
                    const tags: string[] = [];
                    if (it.is_debt) tags.push('รวบหนี้');
                    if (it.is_social) tags.push(`Social ${it.platform || ''}`.trim());
                    if (it.is_refer) tags.push(`Refer 50:50 (${it.referrer_emp_id})`);
                    return (
                      <div key={it.item_id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-medium text-slate-800">{p?.product_name || it.product_code}</span>
                          <span className="text-slate-500 ml-2">
                            {it.qty} {p?.unit_label || 'รายการ'}
                            {tags.length > 0 ? ` · ${tags.join(' · ')}` : ''}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums font-semibold text-[#002D63]">
                          {formatTHB(it.amount)} ฿
                          {it.is_refer && (
                            <span className="text-emerald-700 font-normal ml-1.5">
                              (สุทธิ {formatTHB(it.amount * 0.5)})
                            </span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
};
