import React, { useMemo, useState } from 'react';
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
import { RotateCcw } from 'lucide-react';
import { calcSalesStats, formatTHB, getActivateProgress, THAI_MONTHS } from '../../lib/analytics';
import { useStore } from '../../context/StoreContext';

const GROUP_COLORS = ['#F68B1F', '#0056B3', '#FB923C', '#94A3B8'];

export const AdminAnalyticsModule: React.FC = () => {
  const { db } = useStore();
  const [viewMode, setViewMode] = useState<'overview' | 'social' | 'debt' | 'refer'>('overview');
  const [posFilter, setPosFilter] = useState('ALL');
  const [zoneFilter, setZoneFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [productFilter, setProductFilter] = useState('ALL');
  const [selectedMonths, setSelectedMonths] = useState<number[]>([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

  const userMap = useMemo(() => new Map((db?.users || []).map((u) => [u.emp_id, u])), [db?.users]);
  const prodMap = useMemo(() => new Map((db?.products || []).map((p) => [p.product_code, p])), [db?.products]);

  const filteredEntries = useMemo(() => {
    if (!db) return [];
    return db.sales_entries
      .filter((e) => {
        const u = userMap.get(e.emp_id);
        if (posFilter !== 'ALL' && u?.position_code !== posFilter) return false;
        if (zoneFilter.trim() && !(u?.zone || '').toLowerCase().includes(zoneFilter.trim().toLowerCase())) return false;
        if (regionFilter.trim() && !(u?.region || '').toLowerCase().includes(regionFilter.trim().toLowerCase())) return false;
        if (branchFilter.trim() && !e.branch_name.toLowerCase().includes(branchFilter.trim().toLowerCase())) return false;
        if (!selectedMonths.includes(e.target_month)) return false;
        return true;
      })
      .map((e) => ({
        ...e,
        items: e.items.filter((it) => {
          const prod = prodMap.get(it.product_code);
          if (categoryFilter !== 'ALL' && prod?.category !== categoryFilter) return false;
          if (productFilter !== 'ALL' && it.product_code !== productFilter) return false;
          return true;
        }),
      }))
      .filter((e) => e.items.length > 0);
  }, [db, userMap, prodMap, posFilter, zoneFilter, regionFilter, branchFilter, categoryFilter, productFilter, selectedMonths]);

  if (!db) return null;

  const stats = calcSalesStats(filteredEntries);
  const socialMembers = db.users.filter((u) => u.is_social_member && u.role !== 'project_admin');
  const activeSocialCount = socialMembers.filter(
    (u) => getActivateProgress(u.emp_id, db.social_activities, db.activate_criteria).isActivated,
  ).length;
  const doneLiveCount = db.social_activities.filter(
    (a) => a.activity_type === 'Live' && a.activity_status === 'ทำแล้ว',
  ).length;
  const salesPerLive = doneLiveCount > 0 ? Math.round(stats.byPlatform['TikTok Live'] / doneLiveCount) : 0;

  const monthlyBarData = THAI_MONTHS.map((label, idx) => ({
    month: label,
    amount: Math.round(stats.byMonth[idx] || 0),
  }));

  const fourGroupData = [
    { name: 'รวบหนี้ + Social', value: Math.round(stats.debtSocial) },
    { name: 'รวบหนี้ปกติ', value: Math.round(stats.debtNormal) },
    { name: 'Social ทั่วไป', value: Math.round(stats.nonDebtSocial) },
    { name: 'ยอดขายปกติ', value: Math.round(stats.nonDebtNormal) },
  ].filter((d) => d.value > 0);

  const platformData = [
    { name: 'TikTok Live', value: Math.round(stats.byPlatform['TikTok Live']) },
    { name: 'TikTok Clip', value: Math.round(stats.byPlatform['TikTok Clip']) },
    { name: 'Facebook', value: Math.round(stats.byPlatform.Facebook) },
  ];

  const referItems = filteredEntries.flatMap((e) =>
    e.items
      .filter((it) => it.is_refer)
      .map((it) => {
        const owner = userMap.get(e.emp_id);
        const ref = userMap.get(it.referrer_emp_id);
        return {
          entry_id: e.entry_id,
          sales_date: e.sales_date,
          owner_name: owner ? `${owner.first_name} ${owner.last_name}` : e.emp_id,
          ref_name: ref ? `${ref.first_name} ${ref.last_name}` : it.referrer_emp_id,
          product_name: prodMap.get(it.product_code)?.product_name || it.product_code,
          amount: it.amount,
        };
      }),
  );

  const toggleMonth = (m: number) => {
    setSelectedMonths((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m].sort((a, b) => a - b),
    );
  };

  const resetFilters = () => {
    setPosFilter('ALL');
    setZoneFilter('');
    setRegionFilter('');
    setBranchFilter('');
    setCategoryFilter('ALL');
    setProductFilter('ALL');
    setSelectedMonths([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  };

  return (
    <div className="space-y-5">
      {/* Multi-Dimension Filter Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#002D63]">ตัวกรองข้อมูลหลายมิติ</h2>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-rose-600 hover:underline inline-flex items-center gap-1"
          >
            <RotateCcw className="h-3 w-3" />
            <span>รีเซ็ตตัวกรอง</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <select value={posFilter} onChange={(e) => setPosFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 outline-none">
            <option value="ALL">ทุกตำแหน่ง</option>
            {db.positions.filter((p) => p.is_sales).map((p) => (
              <option key={p.position_code} value={p.position_code}>{p.position_code}</option>
            ))}
          </select>
          <input value={zoneFilter} onChange={(e) => setZoneFilter(e.target.value)} placeholder="ค้นหาเขต..." className="px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 outline-none" />
          <input value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} placeholder="ค้นหาภาค..." className="px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 outline-none" />
          <input value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} placeholder="ค้นหาสาขา..." className="px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 outline-none" />
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setProductFilter('ALL');
            }}
            className="px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 outline-none"
          >
            <option value="ALL">ทุกหมวดหลัก</option>
            {['Home Loan', 'Auto Loan', 'Unsecure Loan', 'BA Life', 'BA Non life'].map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 outline-none">
            <option value="ALL">ทุกผลิตภัณฑ์ย่อย</option>
            {db.products
              .filter((p) => categoryFilter === 'ALL' || p.category === categoryFilter)
              .map((p) => (
                <option key={p.product_code} value={p.product_code}>
                  {p.category} · {p.product_name}
                </option>
              ))}
          </select>
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">เลือกเดือนผลงาน</span>
            <div className="space-x-3 text-[11px]">
              <button type="button" onClick={() => setSelectedMonths([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])} className="text-[#0056B3] font-semibold hover:underline">
                เลือกทั้งหมด
              </button>
              <button type="button" onClick={() => setSelectedMonths([])} className="text-slate-500 hover:underline">
                ล้างทั้งหมด
              </button>
            </div>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5 text-xs">
            {THAI_MONTHS.map((m, idx) => {
              const num = idx + 1;
              const checked = selectedMonths.includes(num);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleMonth(num)}
                  className={`py-1.5 rounded-lg border text-center transition-colors ${
                    checked
                      ? 'bg-[#002D63] border-[#002D63] text-white font-semibold'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sub-view Switch */}
      <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-lg text-xs font-medium gap-1">
        {[
          { id: 'overview', label: 'ภาพรวมโครงการ' },
          { id: 'social', label: 'มุมมอง Social Club' },
          { id: 'debt', label: 'มุมมอง Debt Expert' },
          { id: 'refer', label: `ยอด Refer 50:50 (${referItems.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setViewMode(t.id as typeof viewMode)}
            className={`px-3.5 py-1.5 rounded-md whitespace-nowrap ${
              viewMode === t.id ? 'bg-white text-[#002D63] font-semibold' : 'text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">ยอดขายรวมตามตัวกรอง</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#002D63] mt-1">
            {formatTHB(stats.totalAmount)} ฿
          </p>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">{stats.totalCases} เคส · Agent {stats.totalAgents} ครั้ง</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">ยอด Debt Expert รวม</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0056B3] mt-1">
            {formatTHB(stats.debtTotal)} ฿
          </p>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {Math.round((stats.debtTotal / Math.max(1, stats.totalAmount)) * 100)}% ของยอดรวม
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">ยอดจาก Social รวม</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#F68B1F] mt-1">
            {formatTHB(stats.socialTotal)} ฿
          </p>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {Math.round((stats.socialTotal / Math.max(1, stats.totalAmount)) * 100)}% ของยอดรวม
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">สมาชิก Social Active</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {activeSocialCount} / {socialMembers.length}
          </p>
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            Refer รวม {formatTHB(stats.referGrossAmount)} ฿
          </p>
        </div>
      </div>

      {viewMode === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-[#002D63] mb-3">เทรนด์ยอดขายรายเดือน (บาท)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyBarData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickFormatter={(v) => `${Math.round(v / 1000000)}M`} />
                  <Tooltip formatter={(v: unknown) => [`${formatTHB(Number(v))} ฿`, 'ยอดขาย']} />
                  <Bar dataKey="amount" fill="#002D63" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-[#002D63] mb-3">สัดส่วนยอดขาย 4 กลุ่ม</h3>
            {fourGroupData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-xs text-slate-400">ไม่พบข้อมูลตามตัวกรอง</div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={fourGroupData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={86} paddingAngle={2}>
                      {fourGroupData.map((d, idx) => (
                        <Cell key={d.name} fill={GROUP_COLORS[idx % GROUP_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: unknown) => [`${formatTHB(Number(v))} ฿`, 'ยอดขาย']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode === 'social' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">ยอดเฉลี่ยต่อ 1 TikTok Live</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#F68B1F] mt-1">
                {formatTHB(salesPerLive)} ฿
              </p>
              <p className="text-[11px] text-slate-400 mt-1">จาก {doneLiveCount} ไลฟ์ที่เสร็จสิ้น</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500">อัตรา Active ของสมาชิก</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
                {Math.round((activeSocialCount / Math.max(1, socialMembers.length)) * 100)}%
              </p>
            </div>
          </div>
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-[#002D63] mb-3">ยอดขาย Social แยกแพลตฟอร์ม</h3>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={platformData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickFormatter={(v) => `${Math.round(v / 1000000)}M`} />
                  <Tooltip formatter={(v: unknown) => [`${formatTHB(Number(v))} ฿`, 'ยอดขาย']} />
                  <Bar dataKey="value" fill="#F68B1F" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'debt' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#002D63]">ยอดรวบหนี้ (Debt Expert) แยกช่องทางและผลิตภัณฑ์</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <span className="text-slate-500">รวบหนี้จาก Social</span>
              <p className="text-xl font-bold font-mono tabular-nums text-[#F68B1F] mt-1">{formatTHB(stats.debtSocial)} ฿</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <span className="text-slate-500">รวบหนี้ช่องทางปกติ</span>
              <p className="text-xl font-bold font-mono tabular-nums text-[#0056B3] mt-1">{formatTHB(stats.debtNormal)} ฿</p>
            </div>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {Object.entries(stats.debtByProduct).map(([code, amt]) => (
              <div key={code} className="py-2.5 flex justify-between items-center">
                <span className="font-medium text-slate-800">{prodMap.get(code)?.product_name || code}</span>
                <span className="font-mono tabular-nums font-semibold text-[#002D63]">{formatTHB(amt)} ฿</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'refer' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-[#002D63]">รายการแบ่งเครดิต Refer 50:50</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">เลขที่ใบ</th>
                  <th className="px-4 py-3 font-semibold">วันที่</th>
                  <th className="px-4 py-3 font-semibold">เจ้าของเคส (50%)</th>
                  <th className="px-4 py-3 font-semibold">ผู้แนะนำ Refer (50%)</th>
                  <th className="px-4 py-3 font-semibold">ผลิตภัณฑ์</th>
                  <th className="px-4 py-3 text-right font-semibold">ยอดเต็ม</th>
                  <th className="px-4 py-3 text-right font-semibold">ฝ่ายละ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {referItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">ไม่พบรายการ Refer ตามตัวกรอง</td>
                  </tr>
                ) : (
                  referItems.map((r, i) => (
                    <tr key={`${r.entry_id}-${i}`} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-[#002D63]">{r.entry_id}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-600">{r.sales_date}</td>
                      <td className="px-4 py-3 text-slate-800">{r.owner_name}</td>
                      <td className="px-4 py-3 text-emerald-700 font-medium">{r.ref_name}</td>
                      <td className="px-4 py-3 text-slate-600">{r.product_name}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatTHB(r.amount)} ฿</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#002D63]">
                        {formatTHB(r.amount * 0.5)} ฿
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
