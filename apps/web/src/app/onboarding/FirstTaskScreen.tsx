'use client'

import { useState } from 'react'
import type { OnboardingTask } from './page'

export default function FirstTaskScreen({
  onComplete,
}: {
  onComplete: (task: OnboardingTask) => void
}) {
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const numValue = parseFloat(value)
    if (isNaN(numValue) || numValue < 1) {
      setError('Minimum commitment is $1.00')
      return
    }

    setLoading(true)

    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        value: numValue,
        due_at: new Date(dueAt).toISOString(),
        recurrence: 'one_time',
      }),
    })

    if (!res.ok) {
      const data = await res.json()
      setError(data.error ?? 'Failed to create task')
      setLoading(false)
      return
    }

    onComplete({ name, value: numValue, due_at: dueAt })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-white">
          Your first commitment
        </h1>
        <p className="mt-2 text-sm text-gray-400">
          What&apos;s one thing you need to get done?
        </p>
      </div>

      <div className="space-y-3">
        <input
          type="text"
          placeholder="Task name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 text-sm text-white placeholder-gray-500 focus:border-white focus:outline-none"
        />

        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-500">
            $
          </span>
          <input
            type="number"
            placeholder="0.00"
            min="1"
            step="0.01"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            required
            className="w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 pl-8 text-sm text-white placeholder-gray-500 focus:border-white focus:outline-none"
          />
        </div>

        <input
          type="datetime-local"
          value={dueAt}
          onChange={(e) => setDueAt(e.target.value)}
          required
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 text-sm text-white focus:border-white focus:outline-none [color-scheme:dark]"
        />
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={loading || !name || !value || !dueAt}
        className="w-full rounded-lg bg-white px-4 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-100 transition-colors disabled:opacity-50"
      >
        {loading ? 'Creating...' : `Commit $${value || '0.00'}`}
      </button>
    </form>
  )
}
