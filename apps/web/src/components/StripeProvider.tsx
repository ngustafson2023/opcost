'use client'

import { loadStripe } from '@stripe/stripe-js'
import { Elements } from '@stripe/react-stripe-js'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)

export default function StripeProvider({
  clientSecret,
  children,
}: {
  clientSecret: string
  children: React.ReactNode
}) {
  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: {
          theme: 'night',
          variables: {
            colorPrimary: '#ffffff',
            colorBackground: '#111827',
            colorText: '#ffffff',
            colorDanger: '#ef4444',
            borderRadius: '12px',
          },
        },
      }}
    >
      {children}
    </Elements>
  )
}
