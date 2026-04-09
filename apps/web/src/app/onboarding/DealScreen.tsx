'use client'

export default function DealScreen({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="space-y-6 text-center">
      <h1 className="text-2xl font-bold text-white">Here&apos;s the deal</h1>

      <div className="space-y-4 text-left text-sm text-gray-300">
        <p>
          You set a dollar amount on every task — your personal stake in getting
          it done.
        </p>
        <p>
          <span className="font-semibold text-white">Complete it on time?</span>{' '}
          Nothing happens. You kept your commitment.
        </p>
        <p>
          <span className="font-semibold text-red-400">Miss the deadline?</span>{' '}
          Your card is charged the full amount. Real money. No exceptions.
        </p>
        <p>
          The money goes to OpCost — not to charity, not back to you. That
          discomfort is the point. It&apos;s what makes your commitment credible.
        </p>
      </div>

      <div className="rounded-lg border border-gray-700 bg-gray-900 p-4 text-left text-xs text-gray-400">
        By continuing, you agree to our{' '}
        <a href="/terms" className="underline">
          Terms of Service
        </a>{' '}
        and understand that missed deadlines result in real charges to your
        payment method.
      </div>

      <button
        onClick={onContinue}
        className="w-full rounded-lg bg-white px-4 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-100 transition-colors"
      >
        I understand — continue
      </button>
    </div>
  )
}
