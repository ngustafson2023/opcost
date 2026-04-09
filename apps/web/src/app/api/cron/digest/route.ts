import { NextResponse } from 'next/server'
import { validateCronSecret } from '@opcost/core/src/lib/cron-auth'
import { createSupabaseAdmin } from '@opcost/core/src/lib/supabase.server'
import { formatMoney } from '@opcost/core'
import { sendPushNotifications, getUserPushTokens } from '@opcost/core/src/lib/push'
import type { PushPayload } from '@opcost/core'

export async function POST(request: Request) {
  if (!validateCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const admin = createSupabaseAdmin()
  let sent = 0

  // Get all users with active tasks due today
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)
  const endOfDay = new Date()
  endOfDay.setHours(23, 59, 59, 999)

  const { data: todaysTasks } = await admin
    .from('tasks')
    .select('user_id, name, value')
    .eq('status', 'active')
    .gte('due_at', startOfDay.toISOString())
    .lte('due_at', endOfDay.toISOString())
    .order('due_at', { ascending: true })
    .limit(1000)

  if (!todaysTasks || todaysTasks.length === 0) {
    return NextResponse.json({ sent: 0, timestamp: new Date().toISOString() })
  }

  // Group by user
  const byUser = new Map<string, Array<{ name: string; value: number }>>()
  for (const task of todaysTasks) {
    const existing = byUser.get(task.user_id) ?? []
    existing.push({ name: task.name, value: task.value })
    byUser.set(task.user_id, existing)
  }

  for (const [userId, tasks] of byUser) {
    const tokens = await getUserPushTokens(admin, userId)
    if (tokens.length === 0) continue

    const totalAtRisk = tasks.reduce((sum, t) => sum + t.value, 0)
    const taskCount = tasks.length

    const body =
      taskCount === 1
        ? `${tasks[0]!.name} — ${formatMoney(totalAtRisk)} at risk`
        : `${taskCount} tasks — ${formatMoney(totalAtRisk)} total at risk`

    const payloads: PushPayload[] = tokens.map((token) => ({
      to: token,
      title: `Today's commitments`,
      body,
      data: { type: 'daily_digest' },
      sound: 'default',
    }))

    await sendPushNotifications(payloads)
    sent++
  }

  return NextResponse.json({
    sent,
    timestamp: new Date().toISOString(),
  })
}
