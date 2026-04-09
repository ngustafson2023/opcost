'use client'

import { useState, useEffect } from 'react'
import { useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js'
import StripeProvider from '@/components/StripeProvider'

function CardForm({ onComplete }: { onComplete: () => void }) {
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
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-white">Add your card</h1>
        <p className="mt-2 text-sm text-gray-400">
          Only charged when you miss a deadline.
        </p>
      </div>

      <PaymentElement />

      {error && <p className="text-sm text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={!stripe || loading}
        className="w-full rounded-lg bg-white px-4 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-100 transition-colors disabled:opacity-50"
      >
        {loading ? 'Saving...' : 'Save card'}
      </button>

      <p className="text-center text-xs text-gray-500">
        Your card won&apos;t be charged now.
      </p>
    </form>
  )
}

export default function CardScreen({ onComplete }: { onComplete: () => void }) {
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/stripe/setup-intent', { method: 'POST' })
      .then((res) => res.json())
      .then((data) => {
        if (data.clientSecret) {
          setClientSecret(data.clientSecret)
        } else {
          setError(data.error ?? 'Failed to initialize payment')
        }
      })
      .catch(() => setError('Network error'))
  }, [])

  if (error) {
    return (
      <div className="text-center">
        <p className="text-sm text-red-400">{error}</p>
      </div>
    )
  }

  if (!clientSecret) {
    return (
      <div className="text-center">
        <p className="text-sm text-gray-400">Loading payment form...</p>
      </div>
    )
  }

  return (
    <StripeProvider clientSecret={clientSecret}>
      <CardForm onComplete={onComplete} />
    </StripeProvider>
  )
}
