'use client'

import { useRouter } from 'next/navigation'
import { formatMoney } from '@opcost/core'
import type { OnboardingTask } from './page'

export default function DoneScreen({ task }: { task: OnboardingTask | null }) {
  const router = useRouter()

  return (
    <div className="space-y-6 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-900">
        <svg
          className="h-8 w-8 text-green-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 13l4 4L19 7"
          />
        </svg>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-white">You&apos;re committed</h1>
        {task && (
          <p className="mt-2 text-sm text-gray-400">
            {task.name} &middot; {formatMoney(task.value)} at risk
          </p>
        )}
      </div>

      <p className="text-sm text-gray-400">
        Complete your tasks before the deadline. Miss it, and you pay.
      </p>

      <button
        onClick={() => router.push('/')}
        className="w-full rounded-lg bg-white px-4 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-100 transition-colors"
      >
        Go to dashboard
      </button>
    </div>
  )
}
