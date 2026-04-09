import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createStripeClient } from '@opcost/core/src/lib/stripe.server'
import { createSupabaseAdmin } from '@opcost/core/src/lib/supabase.server'
import { isRetryable } from '@opcost/core'

const RETRY_DELAYS_HOURS = [24, 72] // +24h, +72h from first attempt

export async function POST(request: Request) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  const stripe = createStripeClient()
  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const admin = createSupabaseAdmin()

  switch (event.type) {
    case 'setup_intent.succeeded': {
      const setupIntent = event.data.object as Stripe.SetupIntent
      const userId = setupIntent.metadata?.supabase_user_id
      if (!userId || !setupIntent.payment_method) break

      // Save default payment method to profile
      const paymentMethodId = typeof setupIntent.payment_method === 'string'
        ? setupIntent.payment_method
        : setupIntent.payment_method.id

      await admin
        .from('user_profiles')
        .update({ default_payment_method_id: paymentMethodId })
        .eq('id', userId)

      break
    }

    case 'payment_intent.succeeded': {
      const pi = event.data.object as Stripe.PaymentIntent
      const taskId = pi.metadata?.task_id
      const chargeType = pi.metadata?.type
      if (!taskId || chargeType !== 'missed_deadline') break

      await admin.rpc('record_charge', {
        p_task_id: taskId,
        p_stripe_pi_id: pi.id,
      })

      // Spawn next recurrence if applicable
      await admin.rpc('spawn_next_recurrence', { p_task_id: taskId })

      break
    }

    case 'payment_intent.payment_failed': {
      const pi = event.data.object as Stripe.PaymentIntent
      const taskId = pi.metadata?.task_id
      if (!taskId) break

      const declineCode = (pi.last_payment_error?.decline_code as string) ?? 'unknown'

      // Check current attempt count
      const { data: task } = await admin
        .from('tasks')
        .select('charge_attempt_count')
        .eq('id', taskId)
        .single()

      if (!task) break

      const attemptIndex = task.charge_attempt_count - 1 // 0-indexed into retry delays
      const canRetry = isRetryable(declineCode) && attemptIndex < RETRY_DELAYS_HOURS.length
      const nextAttemptAt = canRetry
        ? new Date(Date.now() + RETRY_DELAYS_HOURS[attemptIndex]! * 60 * 60 * 1000).toISOString()
        : null

      await admin.rpc('record_charge_failure', {
        p_task_id: taskId,
        p_decline_code: declineCode,
        p_next_attempt_at: nextAttemptAt as string,
      })

      break
    }
  }

  return NextResponse.json({ received: true })
}
