import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000'

export type OnboardingTask = { name: string; value: number }

export default function FirstTaskScreen({
  onComplete,
}: {
  onComplete: (task: OnboardingTask) => void
}) {
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit() {
    const numValue = parseFloat(value)
    if (!name.trim()) return
    if (isNaN(numValue) || numValue < 1) {
      Alert.alert('Error', 'Minimum commitment is $1.00')
      return
    }

    setLoading(true)

    // Default deadline: tomorrow at end of day
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(23, 59, 0, 0)

    const res = await fetch(`${API_URL}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        value: numValue,
        due_at: tomorrow.toISOString(),
        recurrence: 'one_time',
      }),
    })

    if (!res.ok) {
      const data = await res.json()
      Alert.alert('Error', data.error ?? 'Failed to create task')
      setLoading(false)
      return
    }

    onComplete({ name: name.trim(), value: numValue })
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>
        <Text style={styles.title}>Your first commitment</Text>
        <Text style={styles.subtitle}>
          What&apos;s one thing you need to get done?
        </Text>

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
              style={[styles.input, styles.valueInput]}
              placeholder="0.00"
              placeholderTextColor="#6b7280"
              value={value}
              onChangeText={setValue}
              keyboardType="decimal-pad"
            />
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
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#030712' },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  form: { gap: 12, marginBottom: 24 },
  input: {
    backgroundColor: '#111827',
    borderColor: '#374151',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: '#fff',
  },
  valueRow: { flexDirection: 'row', alignItems: 'center' },
  dollar: { color: '#6b7280', fontSize: 14, marginRight: 8 },
  valueInput: { flex: 1 },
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
