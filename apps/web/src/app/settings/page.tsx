'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import StripeProvider from '@/components/StripeProvider'
import { PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'

const COMMON_TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Anchorage',
  'Pacific/Honolulu',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Kolkata',
  'Australia/Sydney',
]

function UpdateCardForm({ onComplete }: { onComplete: () => void }) {
  const stripe = useStripe()
  const elements = useElements()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!stripe || !elements) return
    setLoading(true)
    setError(null)

    const { error: submitError } = await stripe.confirmSetup({
      elements,
      redirect: 'if_required',
    })

    if (submitError) {
      setError(submitError.message ?? 'Something went wrong')
      setLoading(false)
    } else {
      onComplete()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={!stripe || loading}
        className="w-full rounded-lg bg-white px-4 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-100 transition-colors disabled:opacity-50"
      >
        {loading ? 'Saving...' : 'Update card'}
      </button>
    </form>
  )
}

export default function SettingsPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [timezone, setTimezone] = useState('')
  const [hasCard, setHasCard] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // Card update
  const [showCardUpdate, setShowCardUpdate] = useState(false)
  const [cardSecret, setCardSecret] = useState<string | null>(null)
  const [cardUpdated, setCardUpdated] = useState(false)

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((data) => {
        setEmail(data.email ?? '')
        setTimezone(data.timezone ?? '')
        setHasCard(data.has_card ?? false)
      })
  }, [])

  async function saveTimezone(tz: string) {
    setTimezone(tz)
    setSaving(true)
    setSaved(false)
    await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ timezone: tz }),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  async function startCardUpdate() {
    setShowCardUpdate(true)
    const res = await fetch('/api/stripe/setup-intent', { method: 'POST' })
    const data = await res.json()
    if (data.clientSecret) setCardSecret(data.clientSecret)
  }

  async function signOut() {
    await fetch('/api/auth/signout', { method: 'POST' })
    router.push('/auth/login')
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-6 py-4">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <button
            onClick={() => router.push('/')}
            className="text-sm text-gray-400 hover:text-white"
          >
            &larr; Back
          </button>
          <h1 className="text-lg font-semibold">Settings</h1>
          <div className="w-12" />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8 space-y-8">
        {/* Account */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
            Account
          </h2>
          <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
            <p className="text-sm text-gray-500">Email</p>
            <p className="text-sm">{email}</p>
          </div>
        </section>

        {/* Timezone */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
            Timezone
          </h2>
          <select
            value={timezone}
            onChange={(e) => saveTimezone(e.target.value)}
            className="w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
          >
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          {saving && (
            <p className="text-xs text-gray-500">Saving...</p>
          )}
          {saved && (
            <p className="text-xs text-green-400">Saved</p>
          )}
        </section>

        {/* Payment */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
            Payment method
          </h2>

          {cardUpdated ? (
            <div className="rounded-lg border border-green-800 bg-green-950 p-4 text-sm text-green-300">
              Card updated successfully.
            </div>
          ) : showCardUpdate && cardSecret ? (
            <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
              <StripeProvider clientSecret={cardSecret}>
                <UpdateCardForm
                  onComplete={() => {
                    setShowCardUpdate(false)
                    setCardUpdated(true)
                    setHasCard(true)
                  }}
                />
              </StripeProvider>
            </div>
          ) : (
            <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm">
                    {hasCard ? 'Card on file' : 'No card on file'}
                  </p>
                  <p className="text-xs text-gray-500">
                    Used for missed deadline charges
                  </p>
                </div>
                <button
                  onClick={startCardUpdate}
                  className="text-sm font-medium text-white hover:text-gray-300"
                >
                  {hasCard ? 'Update' : 'Add card'}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Sign out */}
        <section>
          <button
            onClick={signOut}
            className="w-full rounded-lg border border-gray-700 px-4 py-3 text-sm font-medium text-red-400 hover:bg-gray-900 transition-colors"
          >
            Sign out
          </button>
        </section>
      </main>
    </div>
  )
}
