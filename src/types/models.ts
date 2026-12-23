export type RoleType = 'staff' | 'supervisor' | 'project_admin';

export type AccountStatus = 'Pending' | 'Active' | 'ResetRequest' | 'Suspended';

export type SocialMemberStatus = 'None' | 'Pending' | 'Active' | 'Inactive';

export type EntryStatus = 'ร่าง' | 'ส่งตรวจ' | 'ผ่าน' | 'ส่งกลับ' | 'ยกเลิก';

export type ActivityType = 'Post' | 'Clip' | 'Live';

export type ActivityStatus = 'วางแผน' | 'ทำแล้ว' | 'ยกเลิก';

export type ReviewStatus = 'ร่าง' | 'ส่งตรวจ' | 'ผ่าน' | 'ส่งกลับ';

export type SocialPlatform = 'TikTok Live' | 'TikTok Clip' | 'Facebook';

export interface Branch {
  branch_id: string;
  branch_name: string;
  region: string;
  zone: string;
  manager_emp_id?: string;
  is_active: boolean;
}

export interface Position {
  position_code: string;
  position_name: string;
  is_sales: boolean;
  is_supervisor: boolean;
}

export type ProductCategory =
  | 'Home Loan'
  | 'Auto Loan'
  | 'Unsecure Loan'
  | 'BA Life'
  | 'BA Non life';

export interface Product {
  product_code: string;
  product_name: string;
  category: ProductCategory;
  unit_label: string;
  amount_label: string;
  count_amount: boolean;
  allow_debt_flag: boolean;
  visible_positions: string[];
  sort_order: number;
  is_active: boolean;
}

export interface EmployeeMaster {
  emp_id: string;
  first_name: string;
  last_name: string;
  position_code: string;
  position_th: string;
  branch_id: string;
  branch_name: string;
  zone: string;
  region: string;
  supervisor_emp_id: string | null;
  emp_status: 'ทำงาน' | 'พักงาน' | 'ออก';
  effective_date: string;
}

export interface UserAccount {
  user_id: string;
  emp_id: string;
  first_name: string;
  last_name: string;
  login_email: string;
  position_code: string;
  position_th: string;
  branch_name: string;
  zone: string;
  region: string;
  supervisor_emp_id: string | null;
  role: RoleType;
  pin_hash: string;
  temp_pin_hash: string | null;
  /** Temporary display copy only when Admin just generated a One-Time PIN (cleared after user changes PIN) */
  last_generated_otp?: string | null;
  account_status: AccountStatus;
  avatar_url: string;
  is_social_member: boolean;
  member_status: SocialMemberStatus;
  member_id?: string;
  card_display_name?: string;
  card_tagline?: string;
  card_visible?: boolean;
  card_bg_url?: string | null;
  fb_channel?: string;
  fb_url?: string;
  tiktok_channel?: string;
  tiktok_url?: string;
  registered_at: string;
  last_login_at?: string;
}

export interface ConsentRecord {
  consent_id: string;
  emp_id: string;
  consent_type: 'terms' | 'privacy' | 'card_public';
  version: string;
  accepted: boolean;
  accepted_at: string;
}

export interface SocialMembershipRequest {
  request_id: string;
  emp_id: string;
  full_name: string;
  position_code: string;
  branch_name: string;
  fb_channel: string;
  tiktok_channel: string;
  tagline: string;
  requested_at: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface ActivateCriteria {
  period_month: string;
  min_post: number;
  min_clip: number;
  min_live: number;
  min_live_minutes: number;
  backdate_limit_days: number;
  submit_deadline: string;
}

export interface SocialActivity {
  activity_id: string;
  emp_id: string;
  activity_type: ActivityType;
  activity_date: string;
  activity_time: string;
  platform: 'Facebook' | 'TikTok';
  topic: string;
  evidence_link: string;
  activity_status: ActivityStatus;
  review_status: ReviewStatus;
  review_note: string;
  is_backdated: boolean;
  backdate_reason: string;
  period_month: string;
  created_at: string;
}

export interface SalesItem {
  item_id: string;
  product_code: string;
  qty: number;
  amount: number;
  is_debt: boolean;
  is_social: boolean;
  is_from_other: boolean;
  platform: SocialPlatform | '';
  related_activity_id: string;
  is_refer: boolean;
  referrer_emp_id: string;
  /** 1.0 normally, 0.5 when is_refer is true */
  split_ratio: number;
  note: string;
}

export interface SalesEntry {
  entry_id: string;
  emp_id: string;
  branch_name: string;
  supervisor_emp_id: string | null;
  sales_date: string;
  period_month: string;
  target_month: number; // 1..12
  agent_count: number;
  status: EntryStatus;
  review_note: string;
  submitted_at: string;
  reviewed_by?: string;
  reviewed_at?: string;
  items: SalesItem[];
}

export interface ReviewLog {
  id: string;
  entity_type: 'sales' | 'activity' | 'social_member' | 'account';
  entity_id: string;
  action: 'อนุมัติ' | 'ส่งกลับ' | 'ยกเลิก' | 'รีเซ็ต PIN';
  reviewer_emp_id: string;
  reason: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_emp_id: string;
  action: string;
  target_table: string;
  record_id: string;
  details: string;
  created_at: string;
}

export interface AppDatabase {
  version: number;
  current_period: string;
  current_period_label: string;
  branches: Branch[];
  positions: Position[];
  products: Product[];
  employees_master: EmployeeMaster[];
  users: UserAccount[];
  consents: ConsentRecord[];
  social_requests: SocialMembershipRequest[];
  activate_criteria: ActivateCriteria;
  social_activities: SocialActivity[];
  sales_entries: SalesEntry[];
  review_logs: ReviewLog[];
  audit_logs: AuditLog[];
}

export interface SalesMatrixStats {
  totalAmount: number;
  debtTotal: number;
  socialTotal: number;
  debtSocial: number;
  debtNormal: number;
  nonDebtSocial: number;
  nonDebtNormal: number;
  referGrossAmount: number;
  referSplitGiven: number;
  referSplitReceived: number;
  netCreditAmount: number;
  totalCases: number;
  totalAgents: number;
  itemCount: number;
  byPlatform: Record<SocialPlatform, number>;
  debtByProduct: Record<string, number>;
  byProduct: Record<string, number>;
  byMonth: number[];
}

export interface ActivateProgress {
  post: number;
  clip: number;
  live: number;
  isActivated: boolean;
}
