-- OpCost initial schema
-- 5 tables: user_profiles, tasks, ledger_entries, push_tokens, notifications_sent
-- Snooze table omitted (cut for v1 — free deadline edits instead)

-- ─────────────────────────────────────────────
-- Extensions
-- ─────────────────────────────────────────────

create extension if not exists "uuid-ossp";

-- ─────────────────────────────────────────────
-- Enums
-- ─────────────────────────────────────────────

create type task_status as enum (
  'active',
  'completed',
  'charge_pending',
  'charged',
  'charge_failed',
  'cancelled'
);

create type task_recurrence as enum (
  'one_time',
  'daily',
  'weekly',
  'monthly'
);

create type ledger_reason as enum (
  'missed_deadline',
  'task_completed',
  'manual_adjustment'
);

create type push_platform as enum ('ios', 'android', 'web');

create type notification_type as enum (
  'reminder_24h',
  'reminder_1h',
  'charged',
  'charge_failed_attempt',
  'charge_failed_terminal',
  'task_completed',
  'daily_digest',
  'weekly_summary'
);

-- ─────────────────────────────────────────────
-- 1. user_profiles
-- ─────────────────────────────────────────────

create table user_profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  timezone    text not null default 'America/New_York',
  stripe_customer_id       text unique,
  default_payment_method_id text,
  created_at  timestamptz not null default now()
);

-- Auto-create profile on signup
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.user_profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ─────────────────────────────────────────────
-- 2. tasks
-- ─────────────────────────────────────────────

create table tasks (
  id              uuid primary key default uuid_generate_v4(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  parent_task_id  uuid references tasks(id) on delete set null,

  -- Core
  name            text not null,
  value           numeric(10,2) not null check (value >= 1.00),
  status          task_status not null default 'active',
  recurrence      task_recurrence not null default 'one_time',

  -- Deadline tracking
  due_at              timestamptz not null,
  original_due_at     timestamptz not null,
  deadline_edit_count integer not null default 0,
  recurrence_anchor   timestamptz,

  -- Charge tracking
  charge_attempt_count    integer not null default 0,
  next_charge_attempt_at  timestamptz,
  last_charge_error       text,

  -- Timestamps
  completed_at  timestamptz,
  created_at    timestamptz not null default now()
);

-- ─────────────────────────────────────────────
-- 3. ledger_entries
-- ─────────────────────────────────────────────

create table ledger_entries (
  id                       uuid primary key default uuid_generate_v4(),
  user_id                  uuid not null references auth.users(id) on delete cascade,
  task_id                  uuid not null references tasks(id) on delete restrict,
  task_name                text not null,
  amount                   numeric(10,2) not null check (amount >= 0),
  reason                   ledger_reason not null,
  stripe_payment_intent_id text,
  created_at               timestamptz not null default now()
);

-- ─────────────────────────────────────────────
-- 4. push_tokens
-- ─────────────────────────────────────────────

create table push_tokens (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  token        text not null,
  platform     push_platform not null,
  last_seen_at timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  unique (user_id, token)
);

-- ─────────────────────────────────────────────
-- 5. notifications_sent
-- ─────────────────────────────────────────────

create table notifications_sent (
  id       uuid primary key default uuid_generate_v4(),
  user_id  uuid not null references auth.users(id) on delete cascade,
  task_id  uuid references tasks(id) on delete cascade,
  type     notification_type not null,
  sent_at  timestamptz not null default now()
);

-- ─────────────────────────────────────────────
-- Indexes
-- ─────────────────────────────────────────────

-- Charge engine: find overdue active tasks
create index idx_tasks_overdue on tasks (user_id, status, due_at)
  where status = 'active';

-- Charge engine: find tasks pending retry
create index idx_tasks_retry on tasks (next_charge_attempt_at)
  where status = 'active' and next_charge_attempt_at is not null;

-- Recurrence chain lookups
create index idx_tasks_parent on tasks (parent_task_id)
  where parent_task_id is not null;

-- Ledger queries per task
create index idx_ledger_task on ledger_entries (task_id);

-- Ledger queries per user (dashboard totals)
create index idx_ledger_user on ledger_entries (user_id, created_at);

-- Push notification fanout
create index idx_push_tokens_user on push_tokens (user_id);

-- Notification deduplication: one notification per (task, type)
create unique index idx_notifications_dedup on notifications_sent (task_id, type)
  where task_id is not null;

-- ─────────────────────────────────────────────
-- Row Level Security
-- ─────────────────────────────────────────────

alter table user_profiles enable row level security;
alter table tasks enable row level security;
alter table ledger_entries enable row level security;
alter table push_tokens enable row level security;
alter table notifications_sent enable row level security;

-- user_profiles: users can only read/update their own profile
create policy "Users can view own profile"
  on user_profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on user_profiles for update
  using (auth.uid() = id);

-- tasks: users can CRUD their own tasks
create policy "Users can view own tasks"
  on tasks for select
  using (auth.uid() = user_id);

create policy "Users can create own tasks"
  on tasks for insert
  with check (auth.uid() = user_id);

create policy "Users can update own tasks"
  on tasks for update
  using (auth.uid() = user_id);

create policy "Users can delete own tasks"
  on tasks for delete
  using (auth.uid() = user_id);

-- ledger_entries: read-only for users (writes happen via server functions)
create policy "Users can view own ledger"
  on ledger_entries for select
  using (auth.uid() = user_id);

-- push_tokens: users manage their own tokens
create policy "Users can view own push tokens"
  on push_tokens for select
  using (auth.uid() = user_id);

create policy "Users can insert own push tokens"
  on push_tokens for insert
  with check (auth.uid() = user_id);

create policy "Users can update own push tokens"
  on push_tokens for update
  using (auth.uid() = user_id);

create policy "Users can delete own push tokens"
  on push_tokens for delete
  using (auth.uid() = user_id);

-- notifications_sent: read-only for users
create policy "Users can view own notifications"
  on notifications_sent for select
  using (auth.uid() = user_id);

-- ─────────────────────────────────────────────
-- Server-side functions (called via supabase.rpc)
-- ─────────────────────────────────────────────

-- Complete a task: update status + write ledger entry atomically
create or replace function complete_task(p_task_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_task record;
begin
  select * into v_task
  from public.tasks
  where id = p_task_id and user_id = auth.uid()
  for update;

  if not found then
    raise exception 'Task not found';
  end if;

  if v_task.status <> 'active' then
    raise exception 'Task is not active (status: %)', v_task.status;
  end if;

  if v_task.due_at < now() then
    raise exception 'Task is past deadline';
  end if;

  update public.tasks
  set status = 'completed', completed_at = now()
  where id = p_task_id;

  insert into public.ledger_entries (user_id, task_id, task_name, amount, reason)
  values (v_task.user_id, p_task_id, v_task.name, 0, 'task_completed');
end;
$$;

-- Mark task as charge_pending (called by charge engine before Stripe call)
create or replace function begin_charge(p_task_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_task record;
begin
  select * into v_task
  from public.tasks
  where id = p_task_id
  for update;

  if not found then
    raise exception 'Task not found';
  end if;

  if v_task.status not in ('active') then
    raise exception 'Task not chargeable (status: %)', v_task.status;
  end if;

  update public.tasks
  set status = 'charge_pending',
      charge_attempt_count = charge_attempt_count + 1
  where id = p_task_id;
end;
$$;

-- Record successful charge (called from Stripe webhook)
create or replace function record_charge(
  p_task_id uuid,
  p_stripe_pi_id text
)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_task record;
begin
  select * into v_task
  from public.tasks
  where id = p_task_id
  for update;

  if not found then
    raise exception 'Task not found';
  end if;

  update public.tasks
  set status = 'charged',
      next_charge_attempt_at = null,
      last_charge_error = null
  where id = p_task_id;

  insert into public.ledger_entries (user_id, task_id, task_name, amount, reason, stripe_payment_intent_id)
  values (v_task.user_id, p_task_id, v_task.name, v_task.value, 'missed_deadline', p_stripe_pi_id);
end;
$$;

-- Record failed charge attempt (called from Stripe webhook)
create or replace function record_charge_failure(
  p_task_id uuid,
  p_decline_code text,
  p_next_attempt_at timestamptz  -- null = terminal failure
)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  update public.tasks
  set status = case when p_next_attempt_at is null then 'charge_failed'::public.task_status else 'active'::public.task_status end,
      last_charge_error = p_decline_code,
      next_charge_attempt_at = p_next_attempt_at
  where id = p_task_id;
end;
$$;

-- Spawn next recurring task instance (called after charge or completion of recurring task)
create or replace function spawn_next_recurrence(p_task_id uuid)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  v_task record;
  v_next_due timestamptz;
  v_new_id uuid;
begin
  select * into v_task
  from public.tasks
  where id = p_task_id;

  if not found or v_task.recurrence = 'one_time' then
    return null;
  end if;

  -- Calculate next due from original due date, not from now
  v_next_due := case v_task.recurrence
    when 'daily'   then v_task.due_at + interval '1 day'
    when 'weekly'  then v_task.due_at + interval '1 week'
    when 'monthly' then v_task.due_at + interval '1 month'
  end;

  insert into public.tasks (
    user_id, parent_task_id, name, value, status, recurrence,
    due_at, original_due_at, recurrence_anchor
  )
  values (
    v_task.user_id,
    coalesce(v_task.parent_task_id, v_task.id),
    v_task.name,
    v_task.value,
    'active',
    v_task.recurrence,
    v_next_due,
    v_next_due,
    coalesce(v_task.recurrence_anchor, v_task.original_due_at)
  )
  returning id into v_new_id;

  return v_new_id;
end;
$$;
