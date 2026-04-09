import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { error } = await supabase.rpc('complete_task', { p_task_id: id })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }

  // Fetch updated task + ledger entry
  const { data: task } = await supabase
    .from('tasks')
    .select('*')
    .eq('id', id)
    .single()

  const { data: ledger_entries } = await supabase
    .from('ledger_entries')
    .select('*')
    .eq('task_id', id)
    .order('created_at', { ascending: false })
    .limit(1)

  // Spawn next recurrence if applicable
  await supabase.rpc('spawn_next_recurrence', { p_task_id: id })

  return NextResponse.json({
    task,
    ledger_entry: ledger_entries?.[0] ?? null,
  })
}
