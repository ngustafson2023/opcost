/**
 * OpCost shared types — packages/core/src/types/index.ts
 *
 * These are application-layer types. The raw database types live in
 * database.generated.ts (produced by `supabase gen types typescript`).
 * Use these types throughout web and mobile — they map 1:1 to the schema
 * we designed but are easier to work with than the generated Supabase types.
 */

// ─────────────────────────────────────────────
// Task
// ─────────────────────────────────────────────

export type TaskStatus =
  | 'active'          // live, deadline not yet passed (or retry window open)
  | 'completed'       // user marked done before deadline — no charge
  | 'charge_pending'  // PaymentIntent created, awaiting webhook confirmation
  | 'charged'         // payment succeeded, ledger entry written
  | 'charge_failed'   // all 3 charge attempts exhausted, needs card update
  | 'cancelled'       // user explicitly cancelled

export type TaskRecurrence =
  | 'one_time'
  | 'daily'
  | 'weekly'
  | 'monthly'

export interface Task {
  id: string
  user_id: string
  parent_task_id: string | null  // links recurring instances back to original

  // Core fields
  name: string
  value: number                  // dollars (not cents) — convert with toCents() for Stripe
  status: TaskStatus
  recurrence: TaskRecurrence

  // Deadline tracking
  due_at: string                 // ISO 8601 timestamptz
  original_due_at: string        // set at creation, never updated — used for edit count display
  deadline_edit_count: number    // incremented on each PATCH to due_at before deadline
  recurrence_anchor: string | null // original due_at of first recurring instance

  // Charge tracking
  charge_attempt_count: number    // 0, 1, 2, or 3
  next_charge_attempt_at: string | null // set after soft decline, cleared on success or terminal fail
  last_charge_error: string | null      // Stripe decline_code from last failed attempt

  // Timestamps
  completed_at: string | null
  created_at: string
}

export interface CreateTaskInput {
  name: string
  value: number        // must be >= 1.00 (Stripe $0.50 minimum + margin)
  due_at: string       // must be in the future
  recurrence: TaskRecurrence
}

export interface UpdateTaskInput {
  name?: string
  value?: number
  due_at?: string      // validated server-side: must be > NOW(), increments deadline_edit_count
}

// ─────────────────────────────────────────────
// Ledger
// ─────────────────────────────────────────────

export type LedgerReason =
  | 'missed_deadline'   // charge engine fired, payment succeeded
  | 'task_completed'    // user marked done — $0 entry for psychological reward / audit trail
  | 'manual_adjustment' // future: support/refund scenarios

export interface LedgerEntry {
  id: string
  user_id: string
  task_id: string
  task_name: string    // denormalized — so ledger history survives task deletion
  amount: number       // always positive; reason encodes the direction
  reason: LedgerReason
  stripe_payment_intent_id: string | null
  created_at: string
}

export interface LedgerSummary {
  total_charged: number    // sum of missed_deadline entries
  total_completed: number  // count of task_completed entries (value = tasks saved)
  period_start: string
  period_end: string
}

// ─────────────────────────────────────────────
// User
// ─────────────────────────────────────────────

export interface UserProfile {
  id: string                              // matches auth.users.id
  timezone: string                        // IANA timezone string, e.g. "America/New_York"
  stripe_customer_id: string | null       // set during onboarding card collection
  default_payment_method_id: string | null
  created_at: string
}

export interface UpdateProfileInput {
  timezone?: string
}

// ─────────────────────────────────────────────
// Push tokens
// ─────────────────────────────────────────────

export type PushPlatform = 'ios' | 'android' | 'web'

export interface PushToken {
  id: string
  user_id: string
  token: string           // Expo push token
  platform: PushPlatform
  last_seen_at: string    // updated on each app open — prune if > 90 days stale
  created_at: string
}

export interface RegisterPushTokenInput {
  token: string
  platform: PushPlatform
}

// ─────────────────────────────────────────────
// Notifications (deduplication)
// ─────────────────────────────────────────────

export type NotificationType =
  | 'reminder_24h'
  | 'reminder_1h'
  | 'charged'
  | 'charge_failed_attempt'  // soft decline, retry scheduled
  | 'charge_failed_terminal' // all retries exhausted
  | 'task_completed'
  | 'daily_digest'
  | 'weekly_summary'

export interface NotificationSent {
  id: string
  user_id: string
  task_id: string | null  // null for digest/summary notifications
  type: NotificationType
  sent_at: string
}

// ─────────────────────────────────────────────
// API response shapes
// ─────────────────────────────────────────────

export interface ApiError {
  error: string
  code?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  count: number
  page: number
  limit: number
}

// GET /api/tasks
export type TaskListResponse = PaginatedResponse<Task>

// GET /api/tasks/:id
export interface TaskDetailResponse {
  task: Task
  ledger_entries: LedgerEntry[]
}

// GET /api/ledger/summary
export interface LedgerSummaryResponse {
  this_week: LedgerSummary
  this_month: LedgerSummary
  all_time: LedgerSummary
}

// POST /api/tasks/:id/complete
export interface CompleteTaskResponse {
  task: Task
  ledger_entry: LedgerEntry
}

// ─────────────────────────────────────────────
// Charge engine (internal — used in /api/cron/charge)
// ─────────────────────────────────────────────

export interface OverdueTask extends Task {
  // Populated by the charge engine query
  stripe_customer_id: string
  default_payment_method_id: string
}

export type ChargeResult =
  | { outcome: 'succeeded'; stripe_pi_id: string }
  | { outcome: 'requires_action'; stripe_client_secret: string }  // 3DS needed
  | { outcome: 'failed'; decline_code: string; retryable: boolean }
  | { outcome: 'skipped'; reason: string }  // task already charge_pending etc.

// Hard decline codes — don't bother retrying
export const HARD_DECLINE_CODES = new Set([
  'card_not_supported',
  'currency_not_supported',
  'do_not_honor',
  'do_not_try_again',
  'fraudulent',
  'lost_card',
  'merchant_blacklist',
  'pickup_card',
  'restricted_card',
  'revocation_of_all_authorizations',
  'revocation_of_authorization',
  'security_violation',
  'service_not_allowed',
  'stolen_card',
  'stop_payment_order',
  'transaction_not_allowed',
])

// Soft decline codes — worth retrying
export const SOFT_DECLINE_CODES = new Set([
  'insufficient_funds',
  'withdrawal_count_limit_exceeded',
  'card_velocity_exceeded',
  'online_or_offline_pin_required',
  'pin_try_exceeded',
  'reenter_transaction',
  'try_again_later',
  'issuer_not_available',
  'processing_error',
])

export function isRetryable(declineCode: string): boolean {
  if (HARD_DECLINE_CODES.has(declineCode)) return false
  // authentication_required = 3DS needed = user action required = not auto-retryable
  if (declineCode === 'authentication_required') return false
  return true // default: optimistic retry for unknown codes
}

// ─────────────────────────────────────────────
// Notification payloads
// ─────────────────────────────────────────────

export interface PushPayload {
  to: string          // Expo push token
  title: string
  body: string
  data?: Record<string, string>  // deep-link data, e.g. { taskId: '...' }
  sound?: 'default'
}

export function buildChargeNotification(taskName: string, amount: number): PushPayload {
  return {
    to: '',  // caller fills this in
    title: `You were charged $${amount.toFixed(2)}`,
    body: `${taskName} — deadline missed. This went to OpCost.`,
    data: { type: 'charged' },
    sound: 'default',
  }
}

export function buildChargeFailedNotification(
  taskName: string,
  attempt: number,
  retryInHours?: number
): PushPayload {
  const isTerminal = !retryInHours
  return {
    to: '',
    title: isTerminal
      ? `Couldn't collect charge for ${taskName}`
      : `Payment failed — ${taskName}`,
    body: isTerminal
      ? `We tried 3 times. Update your card to restore your account.`
      : `Attempt ${attempt} failed. We'll try again in ${retryInHours} hours.`,
    data: { type: isTerminal ? 'charge_failed_terminal' : 'charge_failed_attempt' },
    sound: 'default',
  }
}

export function buildReminderNotification(
  taskName: string,
  amount: number,
  hoursUntilDue: 1 | 24
): PushPayload {
  return {
    to: '',
    title: hoursUntilDue === 1
      ? `1 hour left — $${amount.toFixed(2)} at risk`
      : `Due tomorrow — $${amount.toFixed(2)} at risk`,
    body: taskName,
    data: { type: hoursUntilDue === 1 ? 'reminder_1h' : 'reminder_24h' },
    sound: 'default',
  }
}
