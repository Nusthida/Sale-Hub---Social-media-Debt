import * as XLSX from 'xlsx';
import type { EmployeeMaster, Product, SalesEntry, UserAccount } from '../types/models';
import { sanitizeCsvCell } from './security';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function rowsToCsvWithBom(headers: string[], rows: unknown[][]): string {
  const escape = (val: unknown) => {
    const safe = sanitizeCsvCell(val);
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const lines = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(',')),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}

export function exportMasterEmployees(employees: EmployeeMaster[], format: 'csv' | 'xlsx') {
  const headers = [
    'emp_id',
    'first_name',
    'last_name',
    'position_code',
    'position_th',
    'branch_name',
    'zone',
    'region',
    'supervisor_emp_id',
    'emp_status',
  ];
  const rows = employees.map((e) => [
    e.emp_id,
    e.first_name,
    e.last_name,
    e.position_code,
    e.position_th,
    e.branch_name,
    e.zone,
    e.region,
    e.supervisor_emp_id || '',
    e.emp_status,
  ]);

  if (format === 'csv') {
    const csv = rowsToCsvWithBom(headers, rows);
    triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), 'master_employees.csv');
    return;
  }

  const ws = XLSX.utils.aoa_to_sheet([
    headers,
    ...rows.map((r) => r.map((c) => sanitizeCsvCell(c))),
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'MasterEmployees');
  XLSX.writeFile(wb, 'master_employees.xlsx');
}

export function exportSalesEntries(
  entries: SalesEntry[],
  users: UserAccount[],
  products: Product[],
  format: 'csv' | 'xlsx',
) {
  const userMap = new Map(users.map((u) => [u.emp_id, u]));
  const prodMap = new Map(products.map((p) => [p.product_code, p]));

  const headers = [
    'entry_id',
    'sales_date',
    'target_month',
    'status',
    'emp_id',
    'full_name',
    'position_code',
    'branch_name',
    'zone',
    'region',
    'category',
    'product_code',
    'product_name',
    'qty',
    'amount',
    'is_debt',
    'is_social',
    'platform',
    'is_refer',
    'referrer_emp_id',
    'owner_credit_amount',
    'referrer_credit_amount',
    'agent_count',
    'note',
  ];

  const rows: unknown[][] = [];
  for (const entry of entries) {
    const u = userMap.get(entry.emp_id);
    entry.items.forEach((item, idx) => {
      const p = prodMap.get(item.product_code);
      const ownerCredit = item.is_refer ? item.amount * 0.5 : item.amount;
      const referrerCredit = item.is_refer ? item.amount * 0.5 : 0;
      rows.push([
        entry.entry_id,
        entry.sales_date,
        entry.target_month,
        entry.status,
        entry.emp_id,
        u ? `${u.first_name} ${u.last_name}` : '',
        u?.position_code || '',
        entry.branch_name,
        u?.zone || '',
        u?.region || '',
        p?.category || '',
        item.product_code,
        p?.product_name || item.product_code,
        item.qty,
        item.amount,
        item.is_debt ? 'YES' : 'NO',
        item.is_social ? 'YES' : 'NO',
        item.platform || '',
        item.is_refer ? 'YES' : 'NO',
        item.referrer_emp_id || '',
        ownerCredit,
        referrerCredit,
        idx === 0 ? entry.agent_count : 0,
        item.note || '',
      ]);
    });
  }

  if (format === 'csv') {
    const csv = rowsToCsvWithBom(headers, rows);
    triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), 'sales_report_v3.csv');
    return;
  }

  const ws = XLSX.utils.aoa_to_sheet([
    headers,
    ...rows.map((r) => r.map((c) => sanitizeCsvCell(c))),
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'SalesReport');
  XLSX.writeFile(wb, 'sales_report_v3.xlsx');
}

export function exportSocialMembers(users: UserAccount[], format: 'csv' | 'xlsx') {
  const headers = [
    'emp_id',
    'member_id',
    'full_name',
    'position_code',
    'branch_name',
    'zone',
    'region',
    'member_status',
    'fb_channel',
    'tiktok_channel',
    'card_tagline',
  ];
  const rows = users
    .filter((u) => u.is_social_member)
    .map((u) => [
      u.emp_id,
      u.member_id || '',
      `${u.first_name} ${u.last_name}`,
      u.position_code,
      u.branch_name,
      u.zone,
      u.region,
      u.member_status,
      u.fb_channel || '',
      u.tiktok_channel || '',
      u.card_tagline || '',
    ]);

  if (format === 'csv') {
    const csv = rowsToCsvWithBom(headers, rows);
    triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), 'social_members.csv');
    return;
  }

  const ws = XLSX.utils.aoa_to_sheet([
    headers,
    ...rows.map((r) => r.map((c) => sanitizeCsvCell(c))),
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'SocialMembers');
  XLSX.writeFile(wb, 'social_members.xlsx');
}

export interface ParsedMasterImportResult {
  valid: EmployeeMaster[];
  errors: string[];
}

export async function parseMasterEmployeesFile(file: File): Promise<ParsedMasterImportResult> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const valid: EmployeeMaster[] = [];
  const errors: string[] = [];

  json.forEach((row, idx) => {
    const empId = String(row.emp_id ?? row['รหัสพนักงาน'] ?? '').trim();
    const firstName = String(row.first_name ?? row['ชื่อ'] ?? '').trim();
    const lastName = String(row.last_name ?? row['นามสกุล'] ?? '').trim();
    if (!empId) {
      errors.push(`แถวที่ ${idx + 2}: ไม่พบรหัสพนักงาน (emp_id)`);
      return;
    }
    valid.push({
      emp_id: empId,
      first_name: firstName || `พนักงาน`,
      last_name: lastName || empId,
      position_code: String(row.position_code ?? row['ตำแหน่ง'] ?? 'CFSA').trim() || 'CFSA',
      position_th: String(row.position_th ?? 'ที่ปรึกษาการเงินลูกค้าบุคคล').trim(),
      branch_id: `B-${empId.slice(0, 3)}`,
      branch_name: String(row.branch_name ?? row['สาขา'] ?? 'สำนักงานใหญ่').trim(),
      zone: String(row.zone ?? row['เขต'] ?? 'เขต 1').trim(),
      region: String(row.region ?? row['ภาค'] ?? 'ภาค 1 (กรุงเทพฯ)').trim(),
      supervisor_emp_id: String(row.supervisor_emp_id ?? '30001').trim() || null,
      emp_status: 'ทำงาน',
      effective_date: new Date().toISOString().split('T')[0],
    });
  });

  return { valid, errors };
}

export interface ParsedSalesImportRow {
  emp_id: string;
  sales_date: string;
  target_month: number;
  product_code: string;
  qty: number;
  amount: number;
  is_debt: boolean;
  is_social: boolean;
  platform: 'TikTok Live' | 'TikTok Clip' | 'Facebook' | '';
  is_refer: boolean;
  referrer_emp_id: string;
  agent_count: number;
  note: string;
}

export async function parseSalesImportFile(
  file: File,
): Promise<{ valid: ParsedSalesImportRow[]; errors: string[] }> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const valid: ParsedSalesImportRow[] = [];
  const errors: string[] = [];

  json.forEach((row, idx) => {
    const empId = String(row.emp_id ?? '').trim();
    const productCode = String(row.product_code ?? 'CYH').trim().toUpperCase();
    const amount = Number(row.amount ?? 0);
    const qty = Number(row.qty ?? 1);
    if (!empId) {
      errors.push(`แถวที่ ${idx + 2}: ไม่พบ emp_id`);
      return;
    }
    if (Number.isNaN(amount) || amount < 0 || Number.isNaN(qty) || qty < 0) {
      errors.push(`แถวที่ ${idx + 2}: ยอดเงินหรือจำนวนไม่ถูกต้อง`);
      return;
    }
    const rawPlat = String(row.platform ?? '').trim();
    const platform =
      rawPlat === 'TikTok Live' || rawPlat === 'TikTok Clip' || rawPlat === 'Facebook'
        ? rawPlat
        : '';
    const rawDate = String(row.sales_date ?? new Date().toISOString().split('T')[0]).trim();
    const month = Number(row.target_month) || Number(rawDate.split('-')[1]) || 12;

    valid.push({
      emp_id: empId,
      sales_date: rawDate,
      target_month: Math.max(1, Math.min(12, month)),
      product_code: productCode,
      qty: qty || 0,
      amount: amount || 0,
      is_debt: String(row.is_debt ?? '').toUpperCase() === 'YES' || String(row.is_debt) === 'true',
      is_social: String(row.is_social ?? '').toUpperCase() === 'YES' || String(row.is_social) === 'true',
      platform,
      is_refer: String(row.is_refer ?? '').toUpperCase() === 'YES' || String(row.is_refer) === 'true',
      referrer_emp_id: String(row.referrer_emp_id ?? '').trim(),
      agent_count: Number(row.agent_count ?? 0) || 0,
      note: String(row.note ?? '').trim(),
    });
  });

  return { valid, errors };
}

export interface ParsedSocialMemberRow {
  emp_id: string;
  member_id: string;
  first_name: string;
  last_name: string;
  position_code: string;
  position_th: string;
  region: string;
  zone: string;
  branch_name: string;
  pic: string;
  fb_channel: string;
  tiktok_channel: string;
}

function mapSocialPositionCode(rawTitle: string, normalizedRegion: string): string {
  const title = rawTitle.trim();
  const upper = title.toUpperCase();
  if (['CLSA', 'CFSA', 'CISA', 'AL', 'CLSM', 'BM'].includes(upper)) return upper;
  if (upper === 'AUTO') return 'AL';
  if (normalizedRegion.toUpperCase().startsWith('AL') || title.includes('สินเชื่อรถยนต์')) return 'AL';
  if (title.includes('ผู้จัดการทีมสินเชื่อ')) return 'CLSM';
  if (title.includes('ผู้จัดการสาขา')) return 'BM';
  if (title.includes('สินเชื่อลูกค้าบุคคล')) return 'CLSA';
  if (title.includes('การลงทุน') || title.includes('ธนบดี')) return 'CISA';
  if (title.includes('การเงินลูกค้าบุคคล')) return 'CFSA';
  return 'CFSA';
}

function cleanPlaceholder(val: unknown): string {
  const s = String(val ?? '').trim();
  return s === '-' ? '' : s;
}

/**
 * Supports Member_Social.csv / Excel format:
 * id,member_id,name,position_code,region,zone,branch,pic,fb,tiktok
 * (and also accepts emp_id / full_name aliases)
 */
export async function parseSocialMembersFile(
  file: File,
): Promise<{ valid: ParsedSocialMemberRow[]; errors: string[] }> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const valid: ParsedSocialMemberRow[] = [];
  const errors: string[] = [];

  json.forEach((row, idx) => {
    const empId = String(row.id ?? row.emp_id ?? row['รหัสพนักงาน'] ?? '').trim();
    const rawName = String(row.name ?? row.full_name ?? row['ชื่อ-นามสกุล'] ?? '').trim();
    if (!empId && !rawName) return; // skip completely empty trailing rows
    if (!empId) {
      errors.push(`แถวที่ ${idx + 2}: ไม่พบรหัสพนักงาน (id / emp_id)`);
      return;
    }

    const nameParts = rawName.split(/\s+/).filter(Boolean);
    const firstName = nameParts[0] || 'สมาชิก';
    const lastName = nameParts.slice(1).join(' ') || '';

    const normalizedRegion = String(row.region ?? row['ภาค'] ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    const zone = String(row.zone ?? row['เขต'] ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    const rawBranch = cleanPlaceholder(row.branch ?? row.branch_name ?? row['สาขา'] ?? '');
    const branchName = rawBranch || zone || 'สำนักงานใหญ่';

    const rawPosTitle = String(row.position_code ?? row.position_th ?? row['ตำแหน่ง'] ?? '').trim();
    const positionCode = mapSocialPositionCode(rawPosTitle, normalizedRegion);

    valid.push({
      emp_id: empId,
      member_id: cleanPlaceholder(row.member_id ?? ''),
      first_name: firstName,
      last_name: lastName,
      position_code: positionCode,
      position_th: rawPosTitle || positionCode,
      region: normalizedRegion || 'ส่วนกลาง',
      zone: zone || normalizedRegion || 'สำนักงานใหญ่',
      branch_name: branchName,
      pic: cleanPlaceholder(row.pic ?? ''),
      fb_channel: cleanPlaceholder(row.fb ?? row.fb_channel ?? ''),
      tiktok_channel: cleanPlaceholder(row.tiktok ?? row.tiktok_channel ?? ''),
    });
  });

  return { valid, errors };
}

