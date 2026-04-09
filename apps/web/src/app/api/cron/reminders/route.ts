import { NextResponse } from 'next/server'
import { validateCronSecret } from '@opcost/core/src/lib/cron-auth'
import { createSupabaseAdmin } from '@opcost/core/src/lib/supabase.server'
import { buildReminderNotification } from '@opcost/core'
import { sendPushNotifications, getUserPushTokens } from '@opcost/core/src/lib/push'
import type { PushPayload } from '@opcost/core'

export async function POST(request: Request) {
  if (!validateCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const admin = createSupabaseAdmin()
  const now = new Date()
  let sent = 0

  // 24-hour reminders: tasks due between 23h and 25h from now
  const from24h = new Date(now.getTime() + 23 * 60 * 60 * 1000).toISOString()
  const to24h = new Date(now.getTime() + 25 * 60 * 60 * 1000).toISOString()

  const { data: tasks24h } = await admin
    .from('tasks')
    .select('id, user_id, name, value')
    .eq('status', 'active')
    .gte('due_at', from24h)
    .lte('due_at', to24h)
    .limit(200)

  for (const task of tasks24h ?? []) {
    // Dedup check: has this notification already been sent?
    const { data: existing } = await admin
      .from('notifications_sent')
      .select('id')
      .eq('task_id', task.id)
      .eq('type', 'reminder_24h')
      .limit(1)

    if (existing && existing.length > 0) continue

    const tokens = await getUserPushTokens(admin, task.user_id)
    if (tokens.length === 0) continue

    const payloads: PushPayload[] = tokens.map((token) => ({
      ...buildReminderNotification(task.name, task.value, 24),
      to: token,
    }))

    await sendPushNotifications(payloads)

    // Record for deduplication
    await admin.from('notifications_sent').insert({
      user_id: task.user_id,
      task_id: task.id,
      type: 'reminder_24h',
    })

    sent++
  }

  // 1-hour reminders: tasks due between 50min and 70min from now
  const from1h = new Date(now.getTime() + 50 * 60 * 1000).toISOString()
  const to1h = new Date(now.getTime() + 70 * 60 * 1000).toISOString()

  const { data: tasks1h } = await admin
    .from('tasks')
    .select('id, user_id, name, value')
    .eq('status', 'active')
    .gte('due_at', from1h)
    .lte('due_at', to1h)
    .limit(200)

  for (const task of tasks1h ?? []) {
    const { data: existing } = await admin
      .from('notifications_sent')
      .select('id')
      .eq('task_id', task.id)
      .eq('type', 'reminder_1h')
      .limit(1)

    if (existing && existing.length > 0) continue

    const tokens = await getUserPushTokens(admin, task.user_id)
    if (tokens.length === 0) continue

    const payloads: PushPayload[] = tokens.map((token) => ({
      ...buildReminderNotification(task.name, task.value, 1),
      to: token,
    }))

    await sendPushNotifications(payloads)

    await admin.from('notifications_sent').insert({
      user_id: task.user_id,
      task_id: task.id,
      type: 'reminder_1h',
    })

    sent++
  }

  return NextResponse.json({
    sent,
    timestamp: new Date().toISOString(),
  })
}
