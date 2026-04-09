'use client'

import { useState } from 'react'
import type { TaskRecurrence } from '@opcost/core'

export default function NewTaskModal({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: () => void
}) {
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('one_time')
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
        recurrence,
      }),
    })

    if (!res.ok) {
      const data = await res.json()
      setError(data.error ?? 'Failed to create task')
      setLoading(false)
      return
    }

    onCreated()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-gray-800 bg-gray-900 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">New commitment</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            placeholder="Task name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-sm text-white placeholder-gray-500 focus:border-white focus:outline-none"
          />

          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-500">$</span>
            <input
              type="number"
              placeholder="0.00"
              min="1"
              step="0.01"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              required
              className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 pl-8 text-sm text-white placeholder-gray-500 focus:border-white focus:outline-none"
            />
          </div>

          <input
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            required
            className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-sm text-white focus:border-white focus:outline-none [color-scheme:dark]"
          />

          <select
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
            className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-sm text-white focus:border-white focus:outline-none"
          >
            <option value="one_time">One time</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading || !name || !value || !dueAt}
            className="w-full rounded-lg bg-white px-4 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-100 transition-colors disabled:opacity-50"
          >
            {loading ? 'Creating...' : `Commit $${value || '0.00'}`}
          </button>
        </form>
      </div>
    </div>
  )
}
