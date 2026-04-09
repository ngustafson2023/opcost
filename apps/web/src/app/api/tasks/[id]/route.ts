import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { UpdateTaskInput } from '@opcost/core'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: task, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !task) {
    return NextResponse.json({ error: 'Task not found' }, { status: 404 })
  }

  const { data: ledger_entries } = await supabase
    .from('ledger_entries')
    .select('*')
    .eq('task_id', id)
    .order('created_at', { ascending: false })

  return NextResponse.json({ task, ledger_entries: ledger_entries ?? [] })
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json()) as UpdateTaskInput

  // Fetch current task to validate
  const { data: current } = await supabase
    .from('tasks')
    .select('status, due_at')
    .eq('id', id)
    .single()

  if (!current) {
    return NextResponse.json({ error: 'Task not found' }, { status: 404 })
  }

  if (current.status !== 'active') {
    return NextResponse.json({ error: 'Can only edit active tasks' }, { status: 400 })
  }

  const updates: Record<string, unknown> = {}

  if (body.name !== undefined) updates.name = body.name.trim()
  if (body.value !== undefined) {
    if (body.value < 1) {
      return NextResponse.json({ error: 'Minimum value is $1.00' }, { status: 400 })
    }
    updates.value = body.value
  }
  if (body.due_at !== undefined) {
    if (new Date(body.due_at) <= new Date()) {
      return NextResponse.json({ error: 'Deadline must be in the future' }, { status: 400 })
    }
    updates.due_at = body.due_at
    // Increment deadline edit count (free edits, but tracked)
    const { data: taskForCount } = await supabase
      .from('tasks')
      .select('deadline_edit_count')
      .eq('id', id)
      .single()
    updates.deadline_edit_count = (taskForCount?.deadline_edit_count ?? 0) + 1
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Only allow cancelling active tasks
  const { data: task } = await supabase
    .from('tasks')
    .select('status')
    .eq('id', id)
    .single()

  if (!task) return NextResponse.json({ error: 'Task not found' }, { status: 404 })
  if (task.status !== 'active') {
    return NextResponse.json({ error: 'Can only cancel active tasks' }, { status: 400 })
  }

  const { error } = await supabase
    .from('tasks')
    .update({ status: 'cancelled' })
    .eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
