import type { PushPayload } from '../types'

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send'

export interface PushResult {
  token: string
  success: boolean
  receipt_id?: string | undefined
  error?: string | undefined
}

/**
 * Send push notifications via Expo's Push API.
 * Batches up to 100 messages per request (Expo's limit).
 */
export async function sendPushNotifications(
  payloads: PushPayload[]
): Promise<PushResult[]> {
  if (payloads.length === 0) return []

  const results: PushResult[] = []

  // Batch in chunks of 100
  for (let i = 0; i < payloads.length; i += 100) {
    const batch = payloads.slice(i, i + 100)

    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(batch),
    })

    if (!res.ok) {
      // Mark entire batch as failed
      for (const p of batch) {
        results.push({ token: p.to, success: false, error: `HTTP ${res.status}` })
      }
      continue
    }

    const { data } = (await res.json()) as {
      data: Array<{ status: string; id?: string; message?: string }>
    }

    for (let j = 0; j < batch.length; j++) {
      const ticket = data[j]
      const payload = batch[j]!
      if (ticket?.status === 'ok') {
        results.push({ token: payload.to, success: true, receipt_id: ticket.id })
      } else {
        results.push({
          token: payload.to,
          success: false,
          error: ticket?.message ?? 'Unknown error',
        })
      }
    }
  }

  return results
}

/**
 * Fetch all active push tokens for a user from the database.
 * Caller provides supabase admin client.
 */
export async function getUserPushTokens(
  admin: { from: (table: string) => any },
  userId: string
): Promise<string[]> {
  const { data } = await admin
    .from('push_tokens')
    .select('token')
    .eq('user_id', userId)

  if (!data) return []
  return data.map((row: { token: string }) => row.token)
}
