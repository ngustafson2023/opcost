import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import type { TaskRecurrence } from '@opcost/core'
import { supabase } from '../lib/supabase'

export default function NewTaskSheet({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: () => void
}) {
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('one_time')
  const [loading, setLoading] = useState(false)

  async function handleSubmit() {
    const numValue = parseFloat(value)
    if (!name.trim()) return
    if (isNaN(numValue) || numValue < 1) {
      Alert.alert('Error', 'Minimum commitment is $1.00')
      return
    }

    setLoading(true)

    // Default: tomorrow end of day
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(23, 59, 0, 0)
    const dueAt = tomorrow.toISOString()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      Alert.alert('Error', 'Not authenticated')
      setLoading(false)
      return
    }

    const { error } = await supabase.from('tasks').insert({
      user_id: user.id,
      name: name.trim(),
      value: numValue,
      due_at: dueAt,
      original_due_at: dueAt,
      recurrence,
      recurrence_anchor: recurrence !== 'one_time' ? dueAt : null,
    })

    if (error) {
      Alert.alert('Error', error.message)
      setLoading(false)
      return
    }

    onCreated()
  }

  return (
    <Modal transparent animationType="slide">
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>New commitment</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder="Task name"
              placeholderTextColor="#6b7280"
              value={name}
              onChangeText={setName}
            />

            <View style={styles.valueRow}>
              <Text style={styles.dollar}>$</Text>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="0.00"
                placeholderTextColor="#6b7280"
                value={value}
                onChangeText={setValue}
                keyboardType="decimal-pad"
              />
            </View>

            <View style={styles.recurrenceRow}>
              {(['one_time', 'daily', 'weekly', 'monthly'] as const).map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[
                    styles.recurrenceChip,
                    recurrence === r && styles.recurrenceChipActive,
                  ]}
                  onPress={() => setRecurrence(r)}
                >
                  <Text
                    style={[
                      styles.recurrenceText,
                      recurrence === r && styles.recurrenceTextActive,
                    ]}
                  >
                    {r === 'one_time' ? 'Once' : r.charAt(0).toUpperCase() + r.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.hint}>Due tomorrow by end of day</Text>
          </View>

          <TouchableOpacity
            style={[styles.button, (loading || !name || !value) && styles.disabled]}
            onPress={handleSubmit}
            disabled={loading || !name || !value}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Creating...' : `Commit $${value || '0.00'}`}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    backgroundColor: '#111827',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: { fontSize: 18, fontWeight: '600', color: '#fff' },
  closeButton: { fontSize: 18, color: '#6b7280' },
  form: { gap: 12, marginBottom: 20 },
  input: {
    backgroundColor: '#1f2937',
    borderColor: '#374151',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: '#fff',
  },
  valueRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dollar: { color: '#6b7280', fontSize: 16 },
  recurrenceRow: { flexDirection: 'row', gap: 8 },
  recurrenceChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
  },
  recurrenceChipActive: {
    borderColor: '#fff',
    backgroundColor: '#1f2937',
  },
  recurrenceText: { fontSize: 12, color: '#6b7280' },
  recurrenceTextActive: { color: '#fff' },
  hint: { fontSize: 12, color: '#6b7280' },
  button: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: { fontSize: 14, fontWeight: '600', color: '#111827' },
  disabled: { opacity: 0.5 },
})
