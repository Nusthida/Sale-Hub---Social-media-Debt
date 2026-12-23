import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { formatNowTimestamp, getTodayISO } from '../lib/analytics';
import type { ParsedSalesImportRow, ParsedSocialMemberRow } from '../lib/exportImport';
import { generateOneTimePin, hashPin, verifyPin } from '../lib/security';
import { AVATAR_STAFF, createSeedDatabase } from '../lib/seedData';
import type {
  ActivateCriteria,
  ActivityType,
  AppDatabase,
  EmployeeMaster,
  SalesEntry,
  SalesItem,
  SocialActivity,
  UserAccount,
} from '../types/models';

const STORAGE_KEY = 'saleshub_smc_db_v4';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: number;
  text: string;
  type: ToastType;
}

export interface LoginResult {
  ok: boolean;
  requiresPinChange?: boolean;
  user?: UserAccount;
  error?: string;
}

export interface RegisterPayload {
  emp_id: string;
  pin: string;
  login_email: string;
  accept_terms: boolean;
  accept_privacy: boolean;
  want_social: boolean;
  fb_channel?: string;
  tiktok_channel?: string;
  tagline?: string;
  accept_card_public?: boolean;
}

interface StoreContextValue {
  db: AppDatabase | null;
  isReady: boolean;
  currentUser: UserAccount | null;
  adminUser: UserAccount | null;
  toast: ToastMessage | null;
  showToast: (text: string, type?: ToastType) => void;
  clearToast: () => void;

  // Auth (sessions held strictly in React memory)
  loginEmployee: (empId: string, pin: string) => Promise<LoginResult>;
  loginAdmin: (empId: string, pin: string) => Promise<LoginResult>;
  completeTempPinChange: (empId: string, newPin: string, isAdmin?: boolean) => Promise<{ ok: boolean; error?: string }>;
  logoutEmployee: () => void;
  logoutAdmin: () => void;
  registerEmployee: (payload: RegisterPayload) => Promise<{ ok: boolean; error?: string }>;
  requestResetPin: (empId: string) => { ok: boolean; error?: string };

  // Sales
  submitSalesEntry: (payload: {
    emp_id: string;
    sales_date: string;
    target_month: number;
    agent_count: number;
    items: Omit<SalesItem, 'item_id'>[];
  }) => { ok: boolean; entry_id?: string; error?: string };
  reviewSalesEntry: (entryId: string, status: 'ผ่าน' | 'ส่งกลับ', reason: string, reviewerId: string) => void;
  importSalesRows: (rows: ParsedSalesImportRow[], actorId: string) => { added: number; skipped: number };

  // Social Club & Activities
  updateSocialCard: (empId: string, updates: Partial<Pick<UserAccount, 'card_display_name' | 'card_tagline' | 'fb_channel' | 'tiktok_channel' | 'card_visible' | 'avatar_url' | 'card_bg_url'>>) => void;
  submitSocialJoinRequest: (empId: string, data: { fb_channel: string; tiktok_channel: string; tagline: string }) => void;
  addSocialActivity: (payload: {
    emp_id: string;
    activity_type: ActivityType;
    platform: 'Facebook' | 'TikTok';
    activity_date: string;
    activity_time: string;
    topic: string;
    evidence_link: string;
    backdate_reason: string;
  }) => { ok: boolean; error?: string };
  markLiveDone: (activityId: string, evidenceLink: string) => void;
  cancelActivity: (activityId: string) => void;
  reviewActivity: (activityId: string, status: 'ผ่าน' | 'ส่งกลับ', reviewerId: string, reason?: string) => void;

  // Admin Operations
  approveUserAccount: (empId: string, adminId: string) => void;
  suspendUserAccount: (empId: string, adminId: string) => void;
  issueOneTimePin: (empId: string, adminId: string) => Promise<string>;
  approveSocialRequest: (requestId: string, adminId: string) => void;
  rejectSocialRequest: (requestId: string, adminId: string) => void;
  addMasterEmployee: (emp: EmployeeMaster, adminId: string) => { ok: boolean; error?: string };
  deleteMasterEmployee: (empId: string, adminId: string) => void;
  importMasterEmployees: (list: EmployeeMaster[], adminId: string) => { added: number; updated: number };
  importSocialMembers: (list: ParsedSocialMemberRow[], adminId: string) => Promise<{ added: number; updated: number }>;
  updateActivateCriteria: (criteria: ActivateCriteria, adminId: string) => void;
  toggleProductDebtFlag: (productCode: string, allowDebt: boolean, adminId: string) => void;
  toggleProductVisiblePosition: (productCode: string, posCode: string, adminId: string) => void;
  resetDemoDatabase: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabase | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [adminUserId, setAdminUserId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, type: ToastType = 'success') => {
    setToast({ id: Date.now(), text, type });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Boot local DB (with SHA-256 hashed default demo PIN)
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as AppDatabase;
          if (parsed && parsed.version === 4 && Array.isArray(parsed.users)) {
            if (mounted) setDb(parsed);
            return;
          }
        }
      } catch {
        // Fallback to seed below
      }
      const defaultHash = await hashPin('123456');
      const seeded = createSeedDatabase(defaultHash);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      } catch {
        // Ignore quota error
      }
      if (mounted) setDb(seeded);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const persistDb = useCallback((updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage quota reached (e.g. huge custom image)
      }
      return next;
    });
  }, []);

  const currentUser = useMemo(
    () => (db && currentUserId ? db.users.find((u) => u.emp_id === currentUserId) || null : null),
    [db, currentUserId],
  );

  const adminUser = useMemo(
    () => (db && adminUserId ? db.users.find((u) => u.emp_id === adminUserId) || null : null),
    [db, adminUserId],
  );

  const loginEmployee = useCallback(
    async (empId: string, pin: string): Promise<LoginResult> => {
      if (!db) return { ok: false, error: 'ระบบกำลังเตรียมข้อมูล' };
      const id = empId.trim();
      const user = db.users.find((u) => u.emp_id === id);
      if (!user) return { ok: false, error: 'ไม่พบรหัสพนักงานนี้ในระบบ' };
      if (user.account_status === 'Pending') {
        return { ok: false, error: 'บัญชีของคุณอยู่ระหว่างรอ Admin อนุมัติ' };
      }
      if (user.account_status === 'Suspended') {
        return { ok: false, error: 'บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อ Admin' };
      }

      if (user.temp_pin_hash && (await verifyPin(pin, user.temp_pin_hash))) {
        return { ok: true, requiresPinChange: true, user };
      }

      const valid = await verifyPin(pin, user.pin_hash);
      if (!valid) return { ok: false, error: 'รหัส PIN 6 หลักไม่ถูกต้อง' };

      setCurrentUserId(user.emp_id);
      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.emp_id === user.emp_id ? { ...u, last_login_at: formatNowTimestamp() } : u,
        ),
      }));
      return { ok: true, user };
    },
    [db, persistDb],
  );

  const loginAdmin = useCallback(
    async (empId: string, pin: string): Promise<LoginResult> => {
      if (!db) return { ok: false, error: 'ระบบกำลังเตรียมข้อมูล' };
      const id = empId.trim();
      const user = db.users.find((u) => u.emp_id === id || u.login_email === id);
      if (!user || user.role !== 'project_admin') {
        return { ok: false, error: 'บัญชีนี้ไม่มีสิทธิ์เข้าสู่ศูนย์จัดการ Admin' };
      }
      const valid = await verifyPin(pin, user.pin_hash);
      if (!valid) return { ok: false, error: 'รหัส PIN ไม่ถูกต้อง' };

      setAdminUserId(user.emp_id);
      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.emp_id === user.emp_id ? { ...u, last_login_at: formatNowTimestamp() } : u,
        ),
      }));
      return { ok: true, user };
    },
    [db, persistDb],
  );

  const completeTempPinChange = useCallback(
    async (empId: string, newPin: string, isAdmin = false) => {
      if (!/^\d{6}$/.test(newPin.trim())) {
        return { ok: false, error: 'กรุณากรอก PIN เป็นตัวเลข 6 หลัก' };
      }
      const newHash = await hashPin(newPin);
      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.emp_id === empId
            ? {
                ...u,
                pin_hash: newHash,
                temp_pin_hash: null,
                last_generated_otp: null,
                account_status: 'Active',
                last_login_at: formatNowTimestamp(),
              }
            : u,
        ),
        audit_logs: [
          {
            id: `AL-${Date.now()}`,
            actor_emp_id: empId,
            action: 'ตั้ง PIN ใหม่จาก One-Time PIN',
            target_table: 'users',
            record_id: empId,
            details: 'เปลี่ยนรหัสผ่านชั่วคราวเรียบร้อย',
            created_at: formatNowTimestamp(),
          },
          ...prev.audit_logs,
        ],
      }));
      if (isAdmin) setAdminUserId(empId);
      else setCurrentUserId(empId);
      return { ok: true };
    },
    [persistDb],
  );

  const logoutEmployee = useCallback(() => setCurrentUserId(null), []);
  const logoutAdmin = useCallback(() => setAdminUserId(null), []);

  const registerEmployee = useCallback(
    async (payload: RegisterPayload): Promise<{ ok: boolean; error?: string }> => {
      if (!db) return { ok: false, error: 'ระบบกำลังเตรียมข้อมูล' };
      const empId = payload.emp_id.trim();
      const master = db.employees_master.find((m) => m.emp_id === empId);
      if (!master) {
        return { ok: false, error: 'ไม่พบรหัสพนักงานนี้ในฐานข้อมูล Master DB ของบริษัท' };
      }
      if (db.users.some((u) => u.emp_id === empId)) {
        return { ok: false, error: 'รหัสพนักงานนี้เคยลงทะเบียนในระบบแล้ว' };
      }
      if (!/^\d{6}$/.test(payload.pin.trim())) {
        return { ok: false, error: 'กรุณาตั้งรหัส PIN เป็นตัวเลข 6 หลัก' };
      }
      if (!payload.accept_terms || !payload.accept_privacy) {
        return { ok: false, error: 'กรุณายอมรับเงื่อนไขการใช้งานและประกาศความเป็นส่วนตัว' };
      }
      if (payload.want_social) {
        if (!payload.fb_channel?.trim() && !payload.tiktok_channel?.trim()) {
          return { ok: false, error: 'กรุณากรอกชื่อช่อง Social อย่างน้อย 1 ช่องทาง' };
        }
        if (!payload.accept_card_public) {
          return { ok: false, error: 'กรุณายินยอมการแสดงการ์ดสมาชิก Social (PDPA)' };
        }
      }

      const pinHash = await hashPin(payload.pin);
      const now = formatNowTimestamp();
      const newUser: UserAccount = {
        user_id: `u-${empId}`,
        emp_id: empId,
        first_name: master.first_name,
        last_name: master.last_name,
        login_email: payload.login_email.trim() || `${empId}@company.example`,
        position_code: master.position_code,
        position_th: master.position_th,
        branch_name: master.branch_name,
        zone: master.zone,
        region: master.region,
        supervisor_emp_id: master.supervisor_emp_id,
        role: master.position_code === 'CLSM' || master.position_code === 'BM' ? 'supervisor' : 'staff',
        pin_hash: pinHash,
        temp_pin_hash: null,
        account_status: 'Pending',
        avatar_url: AVATAR_STAFF,
        is_social_member: false,
        member_status: payload.want_social ? 'Pending' : 'None',
        registered_at: now,
      };

      persistDb((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        consents: [
          ...prev.consents,
          { consent_id: `c-${Date.now()}-1`, emp_id: empId, consent_type: 'terms', version: '2.0', accepted: true, accepted_at: now },
          { consent_id: `c-${Date.now()}-2`, emp_id: empId, consent_type: 'privacy', version: '2.0', accepted: true, accepted_at: now },
          ...(payload.want_social
            ? [{ consent_id: `c-${Date.now()}-3`, emp_id: empId, consent_type: 'card_public' as const, version: '2.0', accepted: true, accepted_at: now }]
            : []),
        ],
        social_requests: payload.want_social
          ? [
              ...prev.social_requests,
              {
                request_id: `SR-${Date.now()}`,
                emp_id: empId,
                full_name: `${master.first_name} ${master.last_name}`,
                position_code: master.position_code,
                branch_name: master.branch_name,
                fb_channel: payload.fb_channel?.trim() || '-',
                tiktok_channel: payload.tiktok_channel?.trim() || '-',
                tagline: payload.tagline?.trim() || 'ที่ปรึกษาทางการเงินและสินเชื่อ',
                requested_at: now,
                status: 'Pending',
              },
            ]
          : prev.social_requests,
      }));

      return { ok: true };
    },
    [db, persistDb],
  );

  const requestResetPin = useCallback(
    (empId: string) => {
      if (!db) return { ok: false, error: 'ระบบกำลังเตรียมข้อมูล' };
      const id = empId.trim();
      const user = db.users.find((u) => u.emp_id === id);
      if (!user) return { ok: false, error: 'ไม่พบรหัสพนักงานนี้ในระบบ' };

      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.emp_id === id ? { ...u, account_status: 'ResetRequest' } : u,
        ),
        audit_logs: [
          {
            id: `AL-${Date.now()}`,
            actor_emp_id: id,
            action: 'ขอ Reset PIN',
            target_table: 'users',
            record_id: id,
            details: 'พนักงานส่งคำขอลืมรหัสผ่าน',
            created_at: formatNowTimestamp(),
          },
          ...prev.audit_logs,
        ],
      }));
      return { ok: true };
    },
    [db, persistDb],
  );

  const submitSalesEntry = useCallback(
    (payload: {
      emp_id: string;
      sales_date: string;
      target_month: number;
      agent_count: number;
      items: Omit<SalesItem, 'item_id'>[];
    }) => {
      if (!db) return { ok: false, error: 'ระบบไม่พร้อมใช้งาน' };
      const user = db.users.find((u) => u.emp_id === payload.emp_id);
      if (!user) return { ok: false, error: 'ไม่พบข้อมูลผู้ใช้งาน' };

      const validItems = payload.items.filter((i) => i.qty > 0 || i.amount > 0);
      if (validItems.length === 0) {
        return { ok: false, error: 'กรุณากรอกจำนวนหรือยอดเงินอย่างน้อย 1 รายการ' };
      }

      for (const item of validItems) {
        if (item.qty < 0 || item.amount < 0) {
          return { ok: false, error: 'จำนวนและยอดเงินต้องไม่ติดลบ' };
        }
        if (item.is_refer) {
          const refId = item.referrer_emp_id.trim();
          if (!refId) return { ok: false, error: 'กรุณาระบุรหัสพนักงานผู้แนะนำ (Refer)' };
          if (refId === user.emp_id) return { ok: false, error: 'ไม่สามารถระบุรหัสพนักงานของตัวเองเป็นผู้แนะนำ Refer ได้' };
          const refExists = db.employees_master.some((m) => m.emp_id === refId);
          if (!refExists) return { ok: false, error: `ไม่พบรหัสผู้แนะนำ ${refId} ในฐานข้อมูลพนักงาน` };
        }
      }

      const period = payload.sales_date.slice(0, 7) || db.current_period;
      const entryId = `SE-${period.replace('-', '')}-${String(db.sales_entries.length + 1).padStart(3, '0')}`;
      const newEntry: SalesEntry = {
        entry_id: entryId,
        emp_id: user.emp_id,
        branch_name: user.branch_name,
        supervisor_emp_id: user.supervisor_emp_id,
        sales_date: payload.sales_date,
        period_month: period,
        target_month: payload.target_month,
        agent_count: Math.max(0, Number(payload.agent_count) || 0),
        status: 'ส่งตรวจ',
        review_note: '',
        submitted_at: formatNowTimestamp(),
        items: validItems.map((it, idx) => {
          const prod = db.products.find((p) => p.product_code === it.product_code);
          const countAmount = prod ? prod.count_amount !== false : true;
          return {
            ...it,
            amount: countAmount ? it.amount : 0,
            item_id: `IT-${Date.now()}-${idx}`,
            is_social: user.is_social_member ? it.is_social : false,
            platform: user.is_social_member && it.is_social ? it.platform : '',
            related_activity_id: user.is_social_member && it.is_social ? it.related_activity_id : '',
            split_ratio: it.is_refer ? 0.5 : 1,
            referrer_emp_id: it.is_refer ? it.referrer_emp_id.trim() : '',
          };
        }),
      };

      persistDb((prev) => ({
        ...prev,
        sales_entries: [newEntry, ...prev.sales_entries],
      }));
      return { ok: true, entry_id: entryId };
    },
    [db, persistDb],
  );

  const reviewSalesEntry = useCallback(
    (entryId: string, status: 'ผ่าน' | 'ส่งกลับ', reason: string, reviewerId: string) => {
      const now = formatNowTimestamp();
      persistDb((prev) => ({
        ...prev,
        sales_entries: prev.sales_entries.map((e) =>
          e.entry_id === entryId
            ? { ...e, status, review_note: reason, reviewed_by: reviewerId, reviewed_at: now }
            : e,
        ),
        review_logs: [
          {
            id: `RL-${Date.now()}`,
            entity_type: 'sales',
            entity_id: entryId,
            action: status === 'ผ่าน' ? 'อนุมัติ' : 'ส่งกลับ',
            reviewer_emp_id: reviewerId,
            reason,
            created_at: now,
          },
          ...prev.review_logs,
        ],
      }));
    },
    [persistDb],
  );

  const importSalesRows = useCallback(
    (rows: ParsedSalesImportRow[], actorId: string) => {
      if (!db) return { added: 0, skipped: rows.length };
      let added = 0;
      let skipped = 0;
      const now = formatNowTimestamp();
      const newEntries: SalesEntry[] = [];

      rows.forEach((r, idx) => {
        const master = db.employees_master.find((m) => m.emp_id === r.emp_id);
        if (!master) {
          skipped += 1;
          return;
        }
        added += 1;
        newEntries.push({
          entry_id: `IMP-${Date.now().toString().slice(-5)}-${idx + 1}`,
          emp_id: r.emp_id,
          branch_name: master.branch_name,
          supervisor_emp_id: master.supervisor_emp_id,
          sales_date: r.sales_date,
          period_month: r.sales_date.slice(0, 7) || db.current_period,
          target_month: r.target_month,
          agent_count: r.agent_count,
          status: 'ผ่าน',
          review_note: 'นำเข้าจากไฟล์ CSV/Excel',
          submitted_at: now,
          reviewed_by: actorId,
          reviewed_at: now,
          items: [
            {
              item_id: `IT-IMP-${Date.now()}-${idx}`,
              product_code: r.product_code,
              qty: r.qty,
              amount: r.amount,
              is_debt: r.is_debt,
              is_social: r.is_social,
              is_from_other: false,
              platform: r.is_social ? r.platform || 'Facebook' : '',
              related_activity_id: '',
              is_refer: r.is_refer && Boolean(r.referrer_emp_id),
              referrer_emp_id: r.is_refer ? r.referrer_emp_id : '',
              split_ratio: r.is_refer && Boolean(r.referrer_emp_id) ? 0.5 : 1,
              note: r.note,
            },
          ],
        });
      });

      if (newEntries.length > 0) {
        persistDb((prev) => ({
          ...prev,
          sales_entries: [...newEntries, ...prev.sales_entries],
          audit_logs: [
            {
              id: `AL-${Date.now()}`,
              actor_emp_id: actorId,
              action: 'นำเข้าข้อมูลยอดขาย',
              target_table: 'sales_entries',
              record_id: 'batch',
              details: `เพิ่ม ${added} รายการ · ข้าม ${skipped} รายการ`,
              created_at: now,
            },
            ...prev.audit_logs,
          ],
        }));
      }
      return { added, skipped };
    },
    [db, persistDb],
  );

  const updateSocialCard = useCallback(
    (
      empId: string,
      updates: Partial<
        Pick<
          UserAccount,
          | 'card_display_name'
          | 'card_tagline'
          | 'fb_channel'
          | 'tiktok_channel'
          | 'card_visible'
          | 'avatar_url'
          | 'card_bg_url'
        >
      >,
    ) => {
      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.emp_id === empId ? { ...u, ...updates } : u)),
      }));
    },
    [persistDb],
  );

  const submitSocialJoinRequest = useCallback(
    (empId: string, data: { fb_channel: string; tiktok_channel: string; tagline: string }) => {
      const now = formatNowTimestamp();
      persistDb((prev) => {
        const u = prev.users.find((x) => x.emp_id === empId);
        if (!u) return prev;
        return {
          ...prev,
          users: prev.users.map((x) => (x.emp_id === empId ? { ...x, member_status: 'Pending' } : x)),
          social_requests: [
            ...prev.social_requests.filter((r) => !(r.emp_id === empId && r.status === 'Pending')),
            {
              request_id: `SR-${Date.now()}`,
              emp_id: empId,
              full_name: `${u.first_name} ${u.last_name}`,
              position_code: u.position_code,
              branch_name: u.branch_name,
              fb_channel: data.fb_channel,
              tiktok_channel: data.tiktok_channel,
              tagline: data.tagline,
              requested_at: now,
              status: 'Pending',
            },
          ],
        };
      });
    },
    [persistDb],
  );

  const addSocialActivity = useCallback(
    (payload: {
      emp_id: string;
      activity_type: ActivityType;
      platform: 'Facebook' | 'TikTok';
      activity_date: string;
      activity_time: string;
      topic: string;
      evidence_link: string;
      backdate_reason: string;
    }) => {
      if (!db) return { ok: false, error: 'ระบบไม่พร้อมใช้งาน' };
      if (!payload.topic.trim()) return { ok: false, error: 'กรุณาระบุหัวข้อกิจกรรม' };

      const todayStr = getTodayISO();
      const todayDate = new Date(todayStr);
      const pickedDate = new Date(payload.activity_date);
      const diffDays = Math.floor((todayDate.getTime() - pickedDate.getTime()) / (1000 * 60 * 60 * 24));
      const isBackdated = diffDays > db.activate_criteria.backdate_limit_days;

      if (isBackdated && !payload.backdate_reason.trim()) {
        return { ok: false, error: `บันทึกย้อนหลังเกิน ${db.activate_criteria.backdate_limit_days} วัน กรุณาระบุเหตุผล` };
      }

      const isPlanned = payload.activity_type === 'Live' && pickedDate > todayDate;
      const newAct: SocialActivity = {
        activity_id: `ACT-${Date.now().toString().slice(-4)}`,
        emp_id: payload.emp_id,
        activity_type: payload.activity_type,
        activity_date: payload.activity_date,
        activity_time: payload.activity_time || '19:30',
        platform: payload.platform,
        topic: payload.topic.trim(),
        evidence_link: payload.evidence_link.trim(),
        activity_status: isPlanned ? 'วางแผน' : 'ทำแล้ว',
        review_status: isPlanned ? 'ร่าง' : 'ส่งตรวจ',
        review_note: '',
        is_backdated: isBackdated,
        backdate_reason: payload.backdate_reason.trim(),
        period_month: payload.activity_date.slice(0, 7) || db.current_period,
        created_at: formatNowTimestamp(),
      };

      persistDb((prev) => ({
        ...prev,
        social_activities: [newAct, ...prev.social_activities],
      }));
      return { ok: true };
    },
    [db, persistDb],
  );

  const markLiveDone = useCallback(
    (activityId: string, evidenceLink: string) => {
      persistDb((prev) => ({
        ...prev,
        social_activities: prev.social_activities.map((a) =>
          a.activity_id === activityId
            ? {
                ...a,
                activity_status: 'ทำแล้ว',
                review_status: 'ส่งตรวจ',
                evidence_link: evidenceLink.trim() || a.evidence_link,
              }
            : a,
        ),
      }));
    },
    [persistDb],
  );

  const cancelActivity = useCallback(
    (activityId: string) => {
      persistDb((prev) => ({
        ...prev,
        social_activities: prev.social_activities.map((a) =>
          a.activity_id === activityId ? { ...a, activity_status: 'ยกเลิก' } : a,
        ),
      }));
    },
    [persistDb],
  );

  const reviewActivity = useCallback(
    (activityId: string, status: 'ผ่าน' | 'ส่งกลับ', reviewerId: string, reason = '') => {
      const now = formatNowTimestamp();
      persistDb((prev) => ({
        ...prev,
        social_activities: prev.social_activities.map((a) =>
          a.activity_id === activityId ? { ...a, review_status: status, review_note: reason } : a,
        ),
        review_logs: [
          {
            id: `RL-${Date.now()}`,
            entity_type: 'activity',
            entity_id: activityId,
            action: status === 'ผ่าน' ? 'อนุมัติ' : 'ส่งกลับ',
            reviewer_emp_id: reviewerId,
            reason,
            created_at: now,
          },
          ...prev.review_logs,
        ],
      }));
    },
    [persistDb],
  );

  const approveUserAccount = useCallback(
    (empId: string, adminId: string) => {
      const now = formatNowTimestamp();
      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.emp_id === empId ? { ...u, account_status: 'Active' } : u)),
        audit_logs: [
          {
            id: `AL-${Date.now()}`,
            actor_emp_id: adminId,
            action: 'อนุมัติบัญชีพนักงาน',
            target_table: 'users',
            record_id: empId,
            details: 'เปิดสิทธิ์เข้าใช้งานระบบ',
            created_at: now,
          },
          ...prev.audit_logs,
        ],
      }));
    },
    [persistDb],
  );

  const suspendUserAccount = useCallback(
    (empId: string, adminId: string) => {
      const now = formatNowTimestamp();
      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.emp_id === empId ? { ...u, account_status: 'Suspended' } : u)),
        audit_logs: [
          {
            id: `AL-${Date.now()}`,
            actor_emp_id: adminId,
            action: 'ระงับบัญชีชั่วคราว',
            target_table: 'users',
            record_id: empId,
            details: 'ผู้ดูแลระบบระงับสิทธิ์เข้าใช้งาน',
            created_at: now,
          },
          ...prev.audit_logs,
        ],
      }));
    },
    [persistDb],
  );

  const issueOneTimePin = useCallback(
    async (empId: string, adminId: string): Promise<string> => {
      const otp = generateOneTimePin();
      const otpHash = await hashPin(otp);
      const now = formatNowTimestamp();
      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.emp_id === empId
            ? {
                ...u,
                temp_pin_hash: otpHash,
                last_generated_otp: otp,
                account_status: 'Active',
              }
            : u,
        ),
        review_logs: [
          {
            id: `RL-${Date.now()}`,
            entity_type: 'account',
            entity_id: empId,
            action: 'รีเซ็ต PIN',
            reviewer_emp_id: adminId,
            reason: 'สร้าง One-Time PIN ชั่วคราวแล้ว',
            created_at: now,
          },
          ...prev.review_logs,
        ],
      }));
      return otp;
    },
    [persistDb],
  );

  const approveSocialRequest = useCallback(
    (requestId: string, adminId: string) => {
      const now = formatNowTimestamp();
      persistDb((prev) => {
        const req = prev.social_requests.find((r) => r.request_id === requestId);
        if (!req) return prev;
        const memberNum = String(prev.users.filter((u) => u.is_social_member).length + 120).padStart(4, '0');
        return {
          ...prev,
          social_requests: prev.social_requests.map((r) =>
            r.request_id === requestId ? { ...r, status: 'Approved' } : r,
          ),
          users: prev.users.map((u) =>
            u.emp_id === req.emp_id
              ? {
                  ...u,
                  is_social_member: true,
                  member_status: 'Active',
                  member_id: u.member_id || memberNum,
                  card_display_name: `${u.first_name} ${u.last_name}`,
                  card_tagline: req.tagline,
                  card_visible: true,
                  fb_channel: req.fb_channel,
                  tiktok_channel: req.tiktok_channel,
                }
              : u,
          ),
          audit_logs: [
            {
              id: `AL-${Date.now()}`,
              actor_emp_id: adminId,
              action: 'อนุมัติสมาชิก Social Club',
              target_table: 'social_memberships',
              record_id: req.emp_id,
              details: `เปิดเมนู Social และออก Member ID ${memberNum}`,
              created_at: now,
            },
            ...prev.audit_logs,
          ],
        };
      });
    },
    [persistDb],
  );

  const rejectSocialRequest = useCallback(
    (requestId: string, adminId: string) => {
      const now = formatNowTimestamp();
      persistDb((prev) => {
        const req = prev.social_requests.find((r) => r.request_id === requestId);
        if (!req) return prev;
        return {
          ...prev,
          social_requests: prev.social_requests.map((r) =>
            r.request_id === requestId ? { ...r, status: 'Rejected' } : r,
          ),
          users: prev.users.map((u) =>
            u.emp_id === req.emp_id ? { ...u, member_status: 'None' } : u,
          ),
          audit_logs: [
            {
              id: `AL-${Date.now()}`,
              actor_emp_id: adminId,
              action: 'ปฏิเสธคำขอ Social Club',
              target_table: 'social_memberships',
              record_id: req.emp_id,
              details: 'ไม่อนุมัติคำขอรอบนี้',
              created_at: now,
            },
            ...prev.audit_logs,
          ],
        };
      });
    },
    [persistDb],
  );

  const addMasterEmployee = useCallback(
    (emp: EmployeeMaster, adminId: string) => {
      if (!db) return { ok: false, error: 'ระบบไม่พร้อมใช้งาน' };
      const id = emp.emp_id.trim();
      if (!id) return { ok: false, error: 'กรุณากรอกรหัสพนักงาน' };
      if (db.employees_master.some((m) => m.emp_id === id)) {
        return { ok: false, error: 'รหัสพนักงานนี้มีอยู่ใน Master DB แล้ว' };
      }
      persistDb((prev) => ({
        ...prev,
        employees_master: [{ ...emp, emp_id: id }, ...prev.employees_master],
        audit_logs: [
          {
            id: `AL-${Date.now()}`,
            actor_emp_id: adminId,
            action: 'เพิ่ม Master Employee',
            target_table: 'employees_master',
            record_id: id,
            details: `${emp.first_name} ${emp.last_name}`,
            created_at: formatNowTimestamp(),
          },
          ...prev.audit_logs,
        ],
      }));
      return { ok: true };
    },
    [db, persistDb],
  );

  const deleteMasterEmployee = useCallback(
    (empId: string, adminId: string) => {
      persistDb((prev) => ({
        ...prev,
        employees_master: prev.employees_master.filter((m) => m.emp_id !== empId),
        audit_logs: [
          {
            id: `AL-${Date.now()}`,
            actor_emp_id: adminId,
            action: 'ลบ Master Employee',
            target_table: 'employees_master',
            record_id: empId,
            details: 'ลบออกจากรายชื่อที่มีสิทธิ์ลงทะเบียน',
            created_at: formatNowTimestamp(),
          },
          ...prev.audit_logs,
        ],
      }));
    },
    [persistDb],
  );

  const importMasterEmployees = useCallback(
    (list: EmployeeMaster[], adminId: string) => {
      let added = 0;
      let updated = 0;
      persistDb((prev) => {
        const map = new Map(prev.employees_master.map((e) => [e.emp_id, e]));
        for (const item of list) {
          if (map.has(item.emp_id)) {
            updated += 1;
            map.set(item.emp_id, { ...map.get(item.emp_id)!, ...item });
          } else {
            added += 1;
            map.set(item.emp_id, item);
          }
        }
        return {
          ...prev,
          employees_master: Array.from(map.values()),
          audit_logs: [
            {
              id: `AL-${Date.now()}`,
              actor_emp_id: adminId,
              action: 'Import Master CSV/Excel',
              target_table: 'employees_master',
              record_id: 'batch',
              details: `เพิ่มใหม่ ${added} ราย · อัปเดต ${updated} ราย`,
              created_at: formatNowTimestamp(),
            },
            ...prev.audit_logs,
          ],
        };
      });
      return { added, updated };
    },
    [persistDb],
  );

  const importSocialMembers = useCallback(
    async (list: ParsedSocialMemberRow[], adminId: string) => {
      const defaultHash = await hashPin('123456');
      const now = formatNowTimestamp();
      let added = 0;
      let updated = 0;

      persistDb((prev) => {
        const masterMap = new Map(prev.employees_master.map((e) => [e.emp_id, e]));
        const userMap = new Map(prev.users.map((u) => [u.emp_id, u]));

        for (const item of list) {
          const existingMaster = masterMap.get(item.emp_id);
          masterMap.set(item.emp_id, {
            emp_id: item.emp_id,
            first_name: item.first_name,
            last_name: item.last_name,
            position_code: item.position_code,
            position_th: item.position_th,
            branch_id: existingMaster?.branch_id || `B-${item.emp_id.slice(0, 3)}`,
            branch_name: item.branch_name,
            zone: item.zone,
            region: item.region,
            supervisor_emp_id: existingMaster?.supervisor_emp_id ?? '30001',
            emp_status: 'ทำงาน',
            effective_date: existingMaster?.effective_date || getTodayISO(),
          });

          const existingUser = userMap.get(item.emp_id);
          if (existingUser) {
            updated += 1;
            userMap.set(item.emp_id, {
              ...existingUser,
              first_name: item.first_name,
              last_name: item.last_name,
              position_code: item.position_code,
              position_th: item.position_th,
              branch_name: item.branch_name,
              zone: item.zone,
              region: item.region,
              is_social_member: true,
              member_status: 'Active',
              member_id: item.member_id || existingUser.member_id,
              card_display_name: existingUser.card_display_name || `${item.first_name} ${item.last_name}`.trim(),
              fb_channel: item.fb_channel || existingUser.fb_channel,
              tiktok_channel: item.tiktok_channel || existingUser.tiktok_channel,
              avatar_url: item.pic || existingUser.avatar_url,
            });
          } else {
            added += 1;
            userMap.set(item.emp_id, {
              user_id: `u-${item.emp_id}`,
              emp_id: item.emp_id,
              first_name: item.first_name,
              last_name: item.last_name,
              login_email: `${item.emp_id}@company.example`,
              position_code: item.position_code,
              position_th: item.position_th,
              branch_name: item.branch_name,
              zone: item.zone,
              region: item.region,
              supervisor_emp_id: '30001',
              role: item.position_code === 'CLSM' || item.position_code === 'BM' ? 'supervisor' : 'staff',
              pin_hash: defaultHash,
              temp_pin_hash: null,
              account_status: 'Active',
              avatar_url: item.pic || AVATAR_STAFF,
              is_social_member: true,
              member_status: 'Active',
              member_id: item.member_id || undefined,
              card_display_name: `${item.first_name} ${item.last_name}`.trim(),
              card_tagline: 'สมาชิก Social Media Club',
              card_visible: true,
              card_bg_url: null,
              fb_channel: item.fb_channel || undefined,
              tiktok_channel: item.tiktok_channel || undefined,
              registered_at: now,
            });
          }
        }

        return {
          ...prev,
          employees_master: Array.from(masterMap.values()),
          users: Array.from(userMap.values()),
          audit_logs: [
            {
              id: `AL-${Date.now()}`,
              actor_emp_id: adminId,
              action: 'Import รายชื่อ Social Club',
              target_table: 'social_memberships',
              record_id: 'batch',
              details: `เพิ่มใหม่ ${added} ราย · อัปเดต ${updated} ราย`,
              created_at: now,
            },
            ...prev.audit_logs,
          ],
        };
      });

      return { added, updated };
    },
    [persistDb],
  );

  const updateActivateCriteria = useCallback(
    (criteria: ActivateCriteria, adminId: string) => {
      persistDb((prev) => ({
        ...prev,
        activate_criteria: criteria,
        audit_logs: [
          {
            id: `AL-${Date.now()}`,
            actor_emp_id: adminId,
            action: 'อัปเดตเกณฑ์ Activate',
            target_table: 'activate_criteria',
            record_id: criteria.period_month,
            details: `Post ${criteria.min_post} / Clip ${criteria.min_clip} / Live ${criteria.min_live}`,
            created_at: formatNowTimestamp(),
          },
          ...prev.audit_logs,
        ],
      }));
    },
    [persistDb],
  );

  const toggleProductDebtFlag = useCallback(
    (productCode: string, allowDebt: boolean, adminId: string) => {
      persistDb((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.product_code === productCode ? { ...p, allow_debt_flag: allowDebt } : p,
        ),
        audit_logs: [
          {
            id: `AL-${Date.now()}`,
            actor_emp_id: adminId,
            action: 'ปรับสิทธิ์รวบหนี้ผลิตภัณฑ์',
            target_table: 'products',
            record_id: productCode,
            details: allowDebt ? 'เปิดติ๊กรวบหนี้ได้' : 'ปิดติ๊กรวบหนี้',
            created_at: formatNowTimestamp(),
          },
          ...prev.audit_logs,
        ],
      }));
    },
    [persistDb],
  );

  const toggleProductVisiblePosition = useCallback(
    (productCode: string, posCode: string, adminId: string) => {
      persistDb((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          if (p.product_code !== productCode) return p;
          const exists = p.visible_positions.includes(posCode);
          return {
            ...p,
            visible_positions: exists
              ? p.visible_positions.filter((x) => x !== posCode)
              : [...p.visible_positions, posCode],
          };
        }),
        audit_logs: [
          {
            id: `AL-${Date.now()}`,
            actor_emp_id: adminId,
            action: 'ปรับตำแหน่งที่เห็นผลิตภัณฑ์',
            target_table: 'products',
            record_id: productCode,
            details: `สลับตำแหน่ง ${posCode}`,
            created_at: formatNowTimestamp(),
          },
          ...prev.audit_logs,
        ],
      }));
    },
    [persistDb],
  );

  const resetDemoDatabase = useCallback(async () => {
    const defaultHash = await hashPin('123456');
    const fresh = createSeedDatabase(defaultHash);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    setDb(fresh);
    setCurrentUserId(null);
    setAdminUserId(null);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        db,
        isReady: Boolean(db),
        currentUser,
        adminUser,
        toast,
        showToast,
        clearToast,
        loginEmployee,
        loginAdmin,
        completeTempPinChange,
        logoutEmployee,
        logoutAdmin,
        registerEmployee,
        requestResetPin,
        submitSalesEntry,
        reviewSalesEntry,
        importSalesRows,
        updateSocialCard,
        submitSocialJoinRequest,
        addSocialActivity,
        markLiveDone,
        cancelActivity,
        reviewActivity,
        approveUserAccount,
        suspendUserAccount,
        issueOneTimePin,
        approveSocialRequest,
        rejectSocialRequest,
        addMasterEmployee,
        deleteMasterEmployee,
        importMasterEmployees,
        importSocialMembers,
        updateActivateCriteria,
        toggleProductDebtFlag,
        toggleProductVisiblePosition,
        resetDemoDatabase,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
