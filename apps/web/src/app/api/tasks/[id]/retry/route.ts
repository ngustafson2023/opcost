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

  // Only allow retry on charge_failed tasks
  const { data: task } = await supabase
    .from('tasks')
    .select('status')
    .eq('id', id)
    .single()

  if (!task) return NextResponse.json({ error: 'Task not found' }, { status: 404 })
  if (task.status !== 'charge_failed') {
    return NextResponse.json({ error: 'Task is not in charge_failed state' }, { status: 400 })
  }

  // Reset to active with immediate retry
  const { error } = await supabase
    .from('tasks')
    .update({
      status: 'active',
      charge_attempt_count: 0,
      next_charge_attempt_at: null,
      last_charge_error: null,
    })
    .eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
