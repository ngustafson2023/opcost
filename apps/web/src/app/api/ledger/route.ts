import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // All-time stats
  const { data: entries } = await supabase
    .from('ledger_entries')
    .select('amount, reason, created_at')
    .order('created_at', { ascending: false })

  const allEntries = entries ?? []

  const totalCharged = allEntries
    .filter((e) => e.reason === 'missed_deadline')
    .reduce((sum, e) => sum + Number(e.amount), 0)

  const totalCompleted = allEntries.filter(
    (e) => e.reason === 'task_completed'
  ).length

  // This week
  const weekStart = new Date()
  weekStart.setDate(weekStart.getDate() - weekStart.getDay())
  weekStart.setHours(0, 0, 0, 0)

  const weekEntries = allEntries.filter(
    (e) => new Date(e.created_at) >= weekStart
  )
  const weekCharged = weekEntries
    .filter((e) => e.reason === 'missed_deadline')
    .reduce((sum, e) => sum + Number(e.amount), 0)
  const weekCompleted = weekEntries.filter(
    (e) => e.reason === 'task_completed'
  ).length

  return NextResponse.json({
    all_time: { total_charged: totalCharged, total_completed: totalCompleted },
    this_week: { total_charged: weekCharged, total_completed: weekCompleted },
    recent_entries: allEntries.slice(0, 20),
  })
}
