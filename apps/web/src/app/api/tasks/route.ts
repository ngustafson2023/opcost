import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { CreateTaskInput } from '@opcost/core'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .order('due_at', { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data, count: data.length })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json()) as CreateTaskInput

  // Validate
  if (!body.name?.trim()) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 })
  }
  if (!body.value || body.value < 1) {
    return NextResponse.json({ error: 'Minimum value is $1.00' }, { status: 400 })
  }
  if (!body.due_at || new Date(body.due_at) <= new Date()) {
    return NextResponse.json({ error: 'Deadline must be in the future' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: user.id,
      name: body.name.trim(),
      value: body.value,
      due_at: body.due_at,
      original_due_at: body.due_at,
      recurrence: body.recurrence ?? 'one_time',
      recurrence_anchor: body.recurrence !== 'one_time' ? body.due_at : null,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
