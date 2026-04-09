import { useEffect, useState, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
} from 'react-native'
import { formatMoney } from '@opcost/core'
import type { TaskStatus } from '@opcost/core'
import { supabase } from '../lib/supabase'
import NewTaskSheet from './NewTaskSheet'

interface TaskRow {
  id: string
  name: string
  value: number
  status: TaskStatus
  due_at: string
  deadline_edit_count: number
  recurrence: string
}

export default function DashboardScreen({ onOpenSettings }: { onOpenSettings?: () => void }) {
  const [tasks, setTasks] = useState<TaskRow[]>([])
  const [totalCharged, setTotalCharged] = useState(0)
  const [totalCompleted, setTotalCompleted] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [showNewTask, setShowNewTask] = useState(false)
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    const { data: taskData } = await supabase
      .from('tasks')
      .select('*')
      .in('status', ['active', 'charge_pending', 'charged', 'charge_failed'])
      .order('due_at', { ascending: true })

    setTasks(taskData ?? [])

    const { data: ledger } = await supabase
      .from('ledger_entries')
      .select('amount, reason')

    const entries = ledger ?? []
    setTotalCharged(
      entries
        .filter((e) => e.reason === 'missed_deadline')
        .reduce((sum, e) => sum + Number(e.amount), 0)
    )
    setTotalCompleted(entries.filter((e) => e.reason === 'task_completed').length)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  async function onRefresh() {
    setRefreshing(true)
    await fetchData()
    setRefreshing(false)
  }

  async function completeTask(id: string) {
    setLoadingId(id)
    const { error } = await supabase.rpc('complete_task', { p_task_id: id })
    if (error) {
      Alert.alert('Error', error.message)
    } else {
      await supabase.rpc('spawn_next_recurrence', { p_task_id: id })
      await fetchData()
    }
    setLoadingId(null)
  }

  async function cancelTask(id: string) {
    Alert.alert('Cancel task', 'Cancel this task? This cannot be undone.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel task',
        style: 'destructive',
        onPress: async () => {
          setLoadingId(id)
          await supabase.from('tasks').update({ status: 'cancelled' }).eq('id', id)
          await fetchData()
          setLoadingId(null)
        },
      },
    ])
  }

  function formatDeadline(due_at: string) {
    const diff = new Date(due_at).getTime() - Date.now()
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

  const activeTasks = tasks.filter((t) => t.status === 'active')
  const overdue = activeTasks.filter((t) => new Date(t.due_at) < new Date())
  const upcoming = activeTasks.filter((t) => new Date(t.due_at) >= new Date())
  const history = tasks.filter((t) => t.status === 'charged' || t.status === 'charge_failed')

  const sections = [
    ...(overdue.length > 0 ? [{ title: 'Overdue', data: overdue, variant: 'overdue' as const }] : []),
    { title: 'Upcoming', data: upcoming, variant: 'upcoming' as const },
    ...(history.length > 0 ? [{ title: 'History', data: history, variant: 'history' as const }] : []),
  ]

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.logo}>OpCost</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => setShowNewTask(true)}>
            <Text style={styles.addButton}>+ New</Text>
          </TouchableOpacity>
          {onOpenSettings && (
            <TouchableOpacity onPress={onOpenSettings}>
              <Text style={styles.gearButton}>⚙</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={sections}
        keyExtractor={(item) => item.title}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#fff"
          />
        }
        ListHeaderComponent={
          <View style={styles.stats}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Total charged</Text>
              <Text style={styles.statValueRed}>{formatMoney(totalCharged)}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Tasks completed</Text>
              <Text style={styles.statValueGreen}>{totalCompleted}</Text>
            </View>
          </View>
        }
        renderItem={({ item: section }) => (
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                section.variant === 'overdue' && styles.sectionTitleRed,
              ]}
            >
              {section.title}
            </Text>
            {section.data.length === 0 && section.variant === 'upcoming' ? (
              <TouchableOpacity
                style={styles.emptyCard}
                onPress={() => setShowNewTask(true)}
              >
                <Text style={styles.emptyText}>No upcoming tasks. Tap to create one.</Text>
              </TouchableOpacity>
            ) : (
              section.data.map((task) => (
                <View
                  key={task.id}
                  style={[
                    styles.taskCard,
                    section.variant === 'overdue' && styles.taskCardOverdue,
                  ]}
                >
                  <View style={styles.taskLeft}>
                    {section.variant !== 'history' && (
                      <TouchableOpacity
                        style={styles.checkButton}
                        onPress={() => completeTask(task.id)}
                        disabled={loadingId === task.id}
                      >
                        <View style={styles.checkCircle} />
                      </TouchableOpacity>
                    )}
                    <View style={styles.taskInfo}>
                      <Text
                        style={[
                          styles.taskName,
                          section.variant === 'history' && styles.taskNameStrike,
                        ]}
                        numberOfLines={1}
                      >
                        {task.name}
                      </Text>
                      <View style={styles.taskMeta}>
                        <Text
                          style={[
                            styles.taskTime,
                            section.variant === 'overdue' && styles.taskTimeRed,
                          ]}
                        >
                          {section.variant === 'history'
                            ? task.status === 'charged'
                              ? 'Charged'
                              : 'Payment failed'
                            : formatDeadline(task.due_at)}
                        </Text>
                        {task.deadline_edit_count > 0 && (
                          <Text style={styles.taskTime}>
                            moved {task.deadline_edit_count}x
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>
                  <View style={styles.taskRight}>
                    <Text
                      style={[
                        styles.taskValue,
                        section.variant === 'history' && styles.taskValueRed,
                      ]}
                    >
                      {section.variant === 'history' ? '-' : ''}
                      {formatMoney(task.value)}
                    </Text>
                    {section.variant !== 'history' && (
                      <TouchableOpacity
                        onPress={() => cancelTask(task.id)}
                        disabled={loadingId === task.id}
                      >
                        <Text style={styles.cancelX}>✕</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      />

      {showNewTask && (
        <NewTaskSheet
          onClose={() => setShowNewTask(false)}
          onCreated={() => {
            setShowNewTask(false)
            fetchData()
          }}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#030712' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
  },
  logo: { fontSize: 20, fontWeight: '700', color: '#fff' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  addButton: { fontSize: 14, fontWeight: '600', color: '#fff' },
  gearButton: { fontSize: 18, color: '#6b7280' },
  stats: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 8,
  },
  statCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#1f2937',
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 16,
  },
  statLabel: { fontSize: 12, color: '#6b7280' },
  statValueRed: { fontSize: 22, fontWeight: '700', color: '#f87171', marginTop: 4 },
  statValueGreen: { fontSize: 22, fontWeight: '700', color: '#4ade80', marginTop: 4 },
  section: { paddingHorizontal: 20, paddingTop: 20 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  sectionTitleRed: { color: '#f87171' },
  taskCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  taskCardOverdue: { borderColor: '#7f1d1d' },
  taskLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
  checkButton: { padding: 2 },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#4b5563',
  },
  taskInfo: { flex: 1 },
  taskName: { fontSize: 14, fontWeight: '500', color: '#fff' },
  taskNameStrike: { color: '#6b7280', textDecorationLine: 'line-through' },
  taskMeta: { flexDirection: 'row', gap: 8, marginTop: 2 },
  taskTime: { fontSize: 11, color: '#6b7280' },
  taskTimeRed: { color: '#f87171' },
  taskRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  taskValue: { fontSize: 14, fontWeight: '600', color: '#fff' },
  taskValueRed: { color: '#f87171' },
  cancelX: { fontSize: 14, color: '#4b5563' },
  emptyCard: {
    borderWidth: 1,
    borderColor: '#374151',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  emptyText: { fontSize: 13, color: '#6b7280' },
})
