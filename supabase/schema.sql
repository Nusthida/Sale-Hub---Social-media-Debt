-- =============================================================================
-- Sales Hub: Social Media Club & Debt Expert (v3 Schema)
-- Run this script in Supabase SQL Editor when switching VITE_DATA_MODE=supabase
-- =============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- =============================================================================
-- GROUP A: MASTER DATA
-- =============================================================================
create table if not exists branches (
  branch_id text primary key,
  branch_name text not null,
  region text not null,
  zone text not null,
  manager_emp_id text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists positions (
  position_code text primary key,
  position_name text not null,
  is_sales boolean not null default true,
  is_supervisor boolean not null default false
);

create table if not exists employees_master (
  emp_id text primary key,
  first_name text not null,
  last_name text not null,
  position_code text not null references positions(position_code),
  branch_id text references branches(branch_id),
  branch_name text not null,
  zone text not null,
  region text not null,
  supervisor_emp_id text,
  emp_status text not null default 'ทำงาน', -- ทำงาน | พักงาน | ออก
  effective_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists products (
  product_code text primary key,
  product_name text not null,
  category text not null, -- Home Loan | Auto Loan | Unsecure Loan | BA Life | BA Non life
  unit_label text not null,
  amount_label text not null,
  count_amount boolean not null default true, -- false for Credit card
  allow_debt_flag boolean not null default false,
  visible_positions text[] not null default '{}',
  sort_order integer not null default 0,
  is_active boolean not null default true
);

-- =============================================================================
-- GROUP B: ACCOUNTS, ROLES & CONSENTS
-- =============================================================================
create table if not exists user_accounts (
  user_id uuid primary key default gen_random_uuid(),
  emp_id text not null unique references employees_master(emp_id),
  login_email text,
  pin_hash text not null,
  temp_pin_hash text,
  account_status text not null default 'Pending', -- Pending | Active | ResetRequest | Suspended
  avatar_url text,
  registered_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references user_accounts(user_id) on delete cascade,
  role text not null, -- staff | supervisor | project_admin
  scope_type text not null default 'self', -- self | team | all
  scope_id text,
  unique (user_id, role)
);

create table if not exists consents (
  consent_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references user_accounts(user_id) on delete cascade,
  consent_type text not null, -- terms | privacy | card_public
  version text not null default '2.0',
  accepted boolean not null default true,
  accepted_at timestamptz not null default now(),
  user_agent text
);

-- =============================================================================
-- GROUP C: SOCIAL MEDIA CLUB
-- =============================================================================
create table if not exists social_memberships (
  emp_id text primary key references employees_master(emp_id),
  member_id text unique,
  is_social_member boolean not null default false,
  member_status text not null default 'None', -- None | Pending | Active | Inactive
  joined_date date,
  card_display_name text,
  card_photo_url text,
  card_bg_url text,
  card_tagline text,
  card_visible boolean not null default true,
  fb_channel text,
  fb_url text,
  tiktok_channel text,
  tiktok_url text,
  updated_at timestamptz not null default now()
);

create table if not exists activate_criteria (
  period_month text primary key, -- YYYY-MM
  min_post integer not null default 3,
  min_clip integer not null default 2,
  min_live integer not null default 1,
  min_live_minutes integer not null default 20,
  backdate_limit_days integer not null default 3,
  submit_deadline date not null
);

create table if not exists social_activities (
  activity_id text primary key,
  emp_id text not null references employees_master(emp_id),
  activity_type text not null, -- Post | Clip | Live
  activity_date date not null,
  activity_time text,
  platform text not null, -- Facebook | TikTok
  topic text not null,
  evidence_link text,
  activity_status text not null default 'วางแผน', -- วางแผน | ทำแล้ว | ยกเลิก
  review_status text not null default 'ร่าง', -- ร่าง | ส่งตรวจ | ผ่าน | ส่งกลับ
  review_note text,
  is_backdated boolean not null default false,
  backdate_reason text,
  period_month text not null,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- GROUP D: UNIFIED SALES & REFER 50:50
-- =============================================================================
create table if not exists sales_entries (
  entry_id text primary key,
  emp_id text not null references employees_master(emp_id),
  branch_name text not null,
  supervisor_emp_id text,
  sales_date date not null,
  period_month text not null, -- YYYY-MM
  target_month integer not null check (target_month between 1 and 12),
  entry_status text not null default 'ส่งตรวจ', -- ร่าง | ส่งตรวจ | ผ่าน | ส่งกลับ | ยกเลิก
  review_note text,
  total_qty numeric not null default 0,
  total_amount numeric not null default 0,
  agent_count integer not null default 0,
  submitted_at timestamptz not null default now(),
  reviewed_by text,
  reviewed_at timestamptz
);

create table if not exists sales_items (
  item_id text primary key,
  entry_id text not null references sales_entries(entry_id) on delete cascade,
  product_code text not null references products(product_code),
  qty numeric not null default 1 check (qty >= 0),
  amount numeric not null default 0 check (amount >= 0),
  is_debt_consolidation boolean not null default false,
  is_from_social boolean not null default false,
  is_from_other boolean not null default false,
  social_platform text, -- Facebook | TikTok Clip | TikTok Live
  related_activity_id text references social_activities(activity_id),
  is_refer boolean not null default false,
  referrer_emp_id text references employees_master(emp_id),
  split_ratio numeric not null default 1.0, -- 0.5 when is_refer = true
  note text
);

-- =============================================================================
-- GROUP E: AUDIT & REVIEW LOGS
-- =============================================================================
create table if not exists review_logs (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null, -- sales | activity | social_member
  entity_id text not null,
  action text not null, -- อนุมัติ | ส่งกลับ | ยกเลิก
  reviewer_emp_id text not null,
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_emp_id text not null,
  action text not null,
  target_table text not null,
  record_id text,
  details text,
  created_at timestamptz not null default now()
);

-- Indexes for fast filtering & reporting
create index if not exists idx_sales_entries_emp on sales_entries(emp_id);
create index if not exists idx_sales_entries_period on sales_entries(period_month, target_month);
create index if not exists idx_sales_entries_sup on sales_entries(supervisor_emp_id);
create index if not exists idx_sales_items_entry on sales_items(entry_id);
create index if not exists idx_sales_items_ref on sales_items(referrer_emp_id);
create index if not exists idx_social_act_emp on social_activities(emp_id, period_month);

-- =============================================================================
-- SECURITY NOTE: Enable Row Level Security (RLS)
-- Before opening to real employees, configure Supabase Auth (JWT) and replace
-- placeholder policies below so users only read/write rows within their scope.
-- =============================================================================
alter table branches enable row level security;
alter table positions enable row level security;
alter table employees_master enable row level security;
alter table products enable row level security;
alter table user_accounts enable row level security;
alter table user_roles enable row level security;
alter table consents enable row level security;
alter table social_memberships enable row level security;
alter table activate_criteria enable row level security;
alter table social_activities enable row level security;
alter table sales_entries enable row level security;
alter table sales_items enable row level security;
alter table review_logs enable row level security;
alter table audit_logs enable row level security;

-- Read-only catalog policies for authenticated users
create policy "catalog_branches_read" on branches for select to authenticated using (true);
create policy "catalog_positions_read" on positions for select to authenticated using (true);
create policy "catalog_products_read" on products for select to authenticated using (true);
create policy "catalog_criteria_read" on activate_criteria for select to authenticated using (true);
