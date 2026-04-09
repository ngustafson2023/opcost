import { createClient } from '@/lib/supabase/server'
import Dashboard from '@/components/Dashboard'

export default async function Home() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: tasks } = await supabase
    .from('tasks')
    .select('*')
    .in('status', ['active', 'charge_pending', 'charged', 'charge_failed'])
    .order('due_at', { ascending: true })

  const { data: ledgerEntries } = await supabase
    .from('ledger_entries')
    .select('amount, reason, created_at')

  const allEntries = ledgerEntries ?? []
  const totalCharged = allEntries
    .filter((e) => e.reason === 'missed_deadline')
    .reduce((sum, e) => sum + Number(e.amount), 0)
  const totalSaved = allEntries
    .filter((e) => e.reason === 'task_completed')
    .length

  return (
    <Dashboard
      tasks={tasks ?? []}
      totalCharged={totalCharged}
      totalSaved={totalSaved}
      userEmail={user?.email ?? ''}
    />
  )
}
