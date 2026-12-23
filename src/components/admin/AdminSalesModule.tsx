import React, { useMemo, useState } from 'react';
import { Download, Search, Upload } from 'lucide-react';
import { formatTHB } from '../../lib/analytics';
import { exportSalesEntries, parseSalesImportFile } from '../../lib/exportImport';
import { useStore } from '../../context/StoreContext';

interface AdminSalesModuleProps {
  adminId: string;
}

export const AdminSalesModule: React.FC<AdminSalesModuleProps> = ({ adminId }) => {
  const { db, importSalesRows, showToast } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const userMap = useMemo(() => new Map((db?.users || []).map((u) => [u.emp_id, u])), [db?.users]);
  const prodMap = useMemo(() => new Map((db?.products || []).map((p) => [p.product_code, p])), [db?.products]);

  const flatRows = useMemo(() => {
    if (!db) return [];
    const rows: Array<{
      key: string;
      entry_id: string;
      sales_date: string;
      target_month: number;
      emp_id: string;
      owner_name: string;
      branch_name: string;
      category: string;
      product_name: string;
      qty: number;
      amount: number;
      is_debt: boolean;
      is_social: boolean;
      platform: string;
      is_refer: boolean;
      referrer_emp_id: string;
      status: string;
      note: string;
    }> = [];

    for (const e of db.sales_entries) {
      if (statusFilter !== 'ALL' && e.status !== statusFilter) continue;
      const u = userMap.get(e.emp_id);
      const ownerName = u ? `${u.first_name} ${u.last_name}` : e.emp_id;
      for (const it of e.items) {
        const prod = prodMap.get(it.product_code);
        const pCat = prod?.category || '';
        const pName = prod?.product_name || it.product_code;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          const hay = `${e.entry_id} ${e.emp_id} ${ownerName} ${e.branch_name} ${pCat} ${pName} ${it.referrer_emp_id}`.toLowerCase();
          if (!hay.includes(q)) continue;
        }
        rows.push({
          key: `${e.entry_id}-${it.item_id}`,
          entry_id: e.entry_id,
          sales_date: e.sales_date,
          target_month: e.target_month,
          emp_id: e.emp_id,
          owner_name: ownerName,
          branch_name: e.branch_name,
          category: pCat,
          product_name: pName,
          qty: it.qty,
          amount: it.amount,
          is_debt: it.is_debt,
          is_social: it.is_social,
          platform: it.platform,
          is_refer: it.is_refer,
          referrer_emp_id: it.referrer_emp_id,
          status: e.status,
          note: it.note,
        });
      }
    }
    return rows;
  }, [db, userMap, prodMap, search, statusFilter]);

  if (!db) return null;

  const handleImportSales = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = await parseSalesImportFile(file);
      setImportErrors(parsed.errors);
      if (parsed.valid.length === 0) {
        showToast('ไม่พบรายการยอดขายที่ถูกต้องในไฟล์', 'error');
        return;
      }
      const res = importSalesRows(parsed.valid, adminId);
      showToast(`นำเข้ายอดขายสำเร็จ ${res.added} รายการ (ข้าม ${res.skipped} รายการ)`, 'success');
    } catch {
      showToast('ไม่สามารถอ่านไฟล์ได้ กรุณาใช้เทมเพลตเดียวกับ Export CSV/Excel', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#002D63]">
            ฐานข้อมูลยอดขายพนักงานทั้งหมด ({flatRows.length} รายการ)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            ส่งออกไฟล์ CSV (UTF-8 BOM รองรับภาษาไทยใน Excel) หรือ .xlsx พร้อมคอลัมน์ส่วนแบ่ง Refer 50:50
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-[#002D63] border border-blue-200 rounded-lg font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap">
            <Upload className="h-3.5 w-3.5" />
            <span>Import CSV/Excel</span>
            <input type="file" accept=".csv,.xlsx,.xls" onChange={handleImportSales} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => exportSalesEntries(db.sales_entries, db.users, db.products, 'csv')}
            className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportSalesEntries(db.sales_entries, db.users, db.products, 'xlsx')}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {importErrors.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 space-y-1">
          <p className="font-semibold">พบข้อผิดพลาดระหว่างนำเข้า:</p>
          {importErrors.slice(0, 5).map((err) => (
            <p key={err}>{err}</p>
          ))}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap gap-2.5 text-xs">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาเลขที่ใบ, พนักงาน, สาขา, ผลิตภัณฑ์, ผู้แนะนำ Refer..."
              className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg bg-slate-50 outline-none focus:border-[#0056B3]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 outline-none"
          >
            <option value="ALL">ทุกสถานะ</option>
            <option value="ผ่าน">ผ่าน</option>
            <option value="ส่งตรวจ">ส่งตรวจ</option>
            <option value="ส่งกลับ">ส่งกลับ</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-3 font-semibold">เลขที่ใบ</th>
                <th className="px-3.5 py-3 font-semibold">วันที่</th>
                <th className="px-3.5 py-3 font-semibold">พนักงาน / สาขา</th>
                <th className="px-3.5 py-3 font-semibold">ผลิตภัณฑ์</th>
                <th className="px-3.5 py-3 text-center font-semibold">เคส</th>
                <th className="px-3.5 py-3 text-right font-semibold">ยอดเต็ม (฿)</th>
                <th className="px-3.5 py-3 font-semibold">มิติยอดขาย</th>
                <th className="px-3.5 py-3 font-semibold">Refer 50:50</th>
                <th className="px-3.5 py-3 font-semibold">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {flatRows.map((r) => {
                const tags: string[] = [];
                if (r.is_debt) tags.push('รวบหนี้');
                if (r.is_social) tags.push(`Social ${r.platform}`.trim());
                if (tags.length === 0) tags.push('ปกติ');
                return (
                  <tr key={r.key} className="hover:bg-slate-50">
                    <td className="px-3.5 py-3 font-mono text-[#002D63] whitespace-nowrap">{r.entry_id}</td>
                    <td className="px-3.5 py-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">{r.sales_date}</td>
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      <span className="font-medium text-slate-800">{r.owner_name}</span>
                      <span className="text-slate-400 ml-1.5">{r.branch_name}</span>
                    </td>
                    <td className="px-3.5 py-3 text-slate-700 whitespace-nowrap">
                      {r.category && <span className="text-[11px] text-[#0056B3] font-medium block">{r.category}</span>}
                      <span>{r.product_name}</span>
                    </td>
                    <td className="px-3.5 py-3 text-center font-mono tabular-nums">{r.qty}</td>
                    <td className="px-3.5 py-3 text-right font-mono tabular-nums font-semibold text-[#002D63]">
                      {formatTHB(r.amount)}
                    </td>
                    <td className="px-3.5 py-3 text-slate-600 whitespace-nowrap">{tags.join(' · ')}</td>
                    <td className="px-3.5 py-3 font-mono text-emerald-700 whitespace-nowrap">
                      {r.is_refer ? `${r.referrer_emp_id} (ฝ่ายละ ${formatTHB(r.amount * 0.5)})` : '-'}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      <span
                        className={
                          r.status === 'ผ่าน'
                            ? 'text-emerald-700 font-semibold'
                            : r.status === 'ส่งกลับ'
                            ? 'text-rose-700 font-semibold'
                            : 'text-amber-700 font-semibold'
                        }
                      >
                        {r.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
