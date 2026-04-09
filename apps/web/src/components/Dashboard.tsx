'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatMoney } from '@opcost/core'
import type { TaskStatus } from '@opcost/core'
import NewTaskModal from './NewTaskModal'

interface TaskRow {
  id: string
  name: string
  value: number
  status: TaskStatus
  due_at: string
  deadline_edit_count: number
  recurrence: string
}

export default function Dashboard({
  tasks: initialTasks,
  totalCharged,
  totalSaved,
  userEmail,
}: {
  tasks: TaskRow[]
  totalCharged: number
  totalSaved: number
  userEmail: string
}) {
  const router = useRouter()
  const [tasks, setTasks] = useState(initialTasks)
  const [showNewTask, setShowNewTask] = useState(false)
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const activeTasks = tasks.filter((t) => t.status === 'active')
  const overdueTasks = activeTasks.filter((t) => new Date(t.due_at) < new Date())
  const upcomingTasks = activeTasks.filter((t) => new Date(t.due_at) >= new Date())
  const chargedTasks = tasks.filter((t) => t.status === 'charged' || t.status === 'charge_failed')

  async function completeTask(id: string) {
    setLoadingId(id)
    const res = await fetch(`/api/tasks/${id}/complete`, { method: 'POST' })
    if (res.ok) {
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: 'completed' as const } : t)))
      router.refresh()
    }
    setLoadingId(null)
  }

  async function cancelTask(id: string) {
    if (!confirm('Cancel this task? This cannot be undone.')) return
    setLoadingId(id)
    const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setTasks((prev) => prev.filter((t) => t.id !== id))
    }
    setLoadingId(null)
  }

  async function retryCharge(id: string) {
    setLoadingId(id)
    const res = await fetch(`/api/tasks/${id}/retry`, { method: 'POST' })
    if (res.ok) {
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: 'active' as const } : t)))
      router.refresh()
    }
    setLoadingId(null)
  }

  function formatDeadline(due_at: string) {
    const d = new Date(due_at)
    const now = new Date()
    const diff = d.getTime() - now.getTime()

    if (diff < 0) {
      const hours = Math.abs(Math.floor(diff / (1000 * 60 * 60)))
      if (hours < 1) return 'Just now'
      if (hours < 24) return `${hours}h overdue`
      return `${Math.floor(hours / 24)}d overdue`
    }

    const hours = Math.floor(diff / (1000 * 60 * 60))
    if (hours < 1) return `${Math.floor(diff / (1000 * 60))}m left`
    if (hours < 24) return `${hours}h left`
    return `${Math.floor(hours / 24)}d left`
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <h1 className="text-xl font-bold">OpCost</h1>
          <a href="/settings" className="text-sm text-gray-500 hover:text-white">
            {userEmail}
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8 space-y-8">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
            <p className="text-sm text-gray-500">Total charged</p>
            <p className="text-2xl font-bold text-red-400">
              {formatMoney(totalCharged)}
            </p>
          </div>
          <div className="rounded-lg border border-gray-800 bg-gray-900 p-4">
            <p className="text-sm text-gray-500">Tasks completed</p>
            <p className="text-2xl font-bold text-green-400">{totalSaved}</p>
          </div>
        </div>

        {/* Overdue */}
        {overdueTasks.length > 0 && (
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-red-400">
              Overdue
            </h2>
            <div className="space-y-2">
              {overdueTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  timeLabel={formatDeadline(task.due_at)}
                  loading={loadingId === task.id}
                  onComplete={() => completeTask(task.id)}
                  onCancel={() => cancelTask(task.id)}
                  variant="overdue"
                />
              ))}
            </div>
          </section>
        )}

        {/* Upcoming */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
              Upcoming
            </h2>
            <button
              onClick={() => setShowNewTask(true)}
              className="text-sm font-medium text-white hover:text-gray-300"
            >
              + New task
            </button>
          </div>
          {upcomingTasks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-700 p-8 text-center">
              <p className="text-sm text-gray-500">
                No upcoming tasks.{' '}
                <button
                  onClick={() => setShowNewTask(true)}
                  className="text-white underline"
                >
                  Create one
                </button>
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {upcomingTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  timeLabel={formatDeadline(task.due_at)}
                  loading={loadingId === task.id}
                  onComplete={() => completeTask(task.id)}
                  onCancel={() => cancelTask(task.id)}
                  variant="upcoming"
                />
              ))}
            </div>
          )}
        </section>

        {/* Charged / Failed */}
        {chargedTasks.length > 0 && (
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">
              History
            </h2>
            <div className="space-y-2">
              {chargedTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between rounded-lg border border-gray-800 bg-gray-900 px-4 py-3"
                >
                  <div>
                    <p className="text-sm text-gray-400 line-through">
                      {task.name}
                    </p>
                    <p className="text-xs text-gray-600">
                      {task.status === 'charged' ? 'Charged' : 'Payment failed'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-red-400">
                      -{formatMoney(task.value)}
                    </span>
                    {task.status === 'charge_failed' && (
                      <button
                        onClick={() => retryCharge(task.id)}
                        disabled={loadingId === task.id}
                        className="text-xs text-white underline disabled:opacity-50"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {showNewTask && (
        <NewTaskModal
          onClose={() => setShowNewTask(false)}
          onCreated={() => {
            setShowNewTask(false)
            router.refresh()
          }}
        />
      )}
    </div>
  )
}

function TaskCard({
  task,
  timeLabel,
  loading,
  onComplete,
  onCancel,
  variant,
}: {
  task: TaskRow
  timeLabel: string
  loading: boolean
  onComplete: () => void
  onCancel: () => void
  variant: 'overdue' | 'upcoming'
}) {
  const borderColor = variant === 'overdue' ? 'border-red-900' : 'border-gray-800'

  return (
    <div
      className={`flex items-center justify-between rounded-lg border ${borderColor} bg-gray-900 px-4 py-3`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onComplete}
          disabled={loading}
          className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border-2 border-gray-600 hover:border-green-500 hover:bg-green-500/10 transition-colors disabled:opacity-50"
          title="Mark complete"
        >
          {loading && (
            <div className="h-3 w-3 animate-spin rounded-full border border-gray-400 border-t-transparent" />
          )}
        </button>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{task.name}</p>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span
              className={variant === 'overdue' ? 'text-red-400' : ''}
            >
              {timeLabel}
            </span>
            {task.deadline_edit_count > 0 && (
              <span>moved {task.deadline_edit_count}x</span>
            )}
            {task.recurrence !== 'one_time' && (
              <span className="rounded bg-gray-800 px-1.5 py-0.5">
                {task.recurrence}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <span className="text-sm font-semibold">{formatMoney(task.value)}</span>
        <button
          onClick={onCancel}
          disabled={loading}
          className="text-gray-600 hover:text-gray-400 disabled:opacity-50"
          title="Cancel task"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}
