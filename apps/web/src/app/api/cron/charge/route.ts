import { NextResponse } from 'next/server'
import { validateCronSecret } from '@opcost/core/src/lib/cron-auth'
import { createSupabaseAdmin } from '@opcost/core/src/lib/supabase.server'
import { createStripeClient } from '@opcost/core/src/lib/stripe.server'
import { toCents, buildChargeNotification, buildChargeFailedNotification } from '@opcost/core'
import { sendPushNotifications, getUserPushTokens } from '@opcost/core/src/lib/push'
import type { PushPayload } from '@opcost/core'

const RETRY_DELAYS_HOURS = [24, 72]

export async function POST(request: Request) {
  if (!validateCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const admin = createSupabaseAdmin()
  const stripe = createStripeClient()

  let processed = 0
  let charged = 0
  let failed = 0
  let retried = 0

  // 1. Find overdue active tasks (no grace period)
  const { data: overdueTasks } = await admin
    .from('tasks')
    .select(`
      id,
      user_id,
      name,
      value,
      status,
      charge_attempt_count
    `)
    .eq('status', 'active')
    .lt('due_at', new Date().toISOString())
    .is('next_charge_attempt_at', null)
    .limit(100)

  // 2. Find tasks due for retry
  const { data: retryTasks } = await admin
    .from('tasks')
    .select(`
      id,
      user_id,
      name,
      value,
      status,
      charge_attempt_count
    `)
    .eq('status', 'active')
    .not('next_charge_attempt_at', 'is', null)
    .lte('next_charge_attempt_at', new Date().toISOString())
    .limit(100)

  const allTasks = [...(overdueTasks ?? []), ...(retryTasks ?? [])]

  for (const task of allTasks) {
    processed++

    // Look up user's Stripe info
    const { data: profile } = await admin
      .from('user_profiles')
      .select('stripe_customer_id, default_payment_method_id')
      .eq('id', task.user_id)
      .single()

    if (!profile?.stripe_customer_id || !profile?.default_payment_method_id) {
      // Can't charge — no card on file
      failed++
      continue
    }

    // Mark as charge_pending to prevent double-charging
    const { error: beginError } = await admin.rpc('begin_charge', {
      p_task_id: task.id,
    })

    if (beginError) {
      // Task already being processed or not in chargeable state
      continue
    }

    try {
      // Create off-session PaymentIntent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: toCents(task.value),
        currency: 'usd',
        customer: profile.stripe_customer_id,
        payment_method: profile.default_payment_method_id,
        off_session: true,
        confirm: true,
        metadata: {
          task_id: task.id,
          type: 'missed_deadline',
          task_name: task.name,
        },
      })

      // If succeeded synchronously (most common for US cards)
      if (paymentIntent.status === 'succeeded') {
        await admin.rpc('record_charge', {
          p_task_id: task.id,
          p_stripe_pi_id: paymentIntent.id,
        })

        // Spawn next recurrence
        await admin.rpc('spawn_next_recurrence', { p_task_id: task.id })

        // Send charge notification
        const tokens = await getUserPushTokens(admin, task.user_id)
        if (tokens.length > 0) {
          const payloads: PushPayload[] = tokens.map((token) => ({
            ...buildChargeNotification(task.name, task.value),
            to: token,
          }))
          await sendPushNotifications(payloads)
        }

        charged++
      }
      // If requires_action (3DS) or processing, the webhook will handle it
    } catch (err: any) {
      // Stripe threw — payment failed immediately
      const declineCode = err?.raw?.decline_code ?? err?.code ?? 'unknown'
      const attemptCount = task.charge_attempt_count + 1
      const attemptIndex = attemptCount - 1

      const canRetry = attemptIndex < RETRY_DELAYS_HOURS.length
      const nextAttemptAt = canRetry
        ? new Date(Date.now() + RETRY_DELAYS_HOURS[attemptIndex]! * 60 * 60 * 1000).toISOString()
        : null

      await admin.rpc('record_charge_failure', {
        p_task_id: task.id,
        p_decline_code: declineCode,
        p_next_attempt_at: nextAttemptAt as string,
      })

      // Send failure notification
      const tokens = await getUserPushTokens(admin, task.user_id)
      if (tokens.length > 0) {
        const retryHours = canRetry ? RETRY_DELAYS_HOURS[attemptIndex] : undefined
        const payloads: PushPayload[] = tokens.map((token) => ({
          ...buildChargeFailedNotification(task.name, attemptCount, retryHours),
          to: token,
        }))
        await sendPushNotifications(payloads)
      }

      if (canRetry) {
        retried++
      } else {
        failed++
      }
    }
  }

  return NextResponse.json({
    processed,
    charged,
    retried,
    failed,
    timestamp: new Date().toISOString(),
  })
}
