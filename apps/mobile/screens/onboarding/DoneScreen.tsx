import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { formatMoney } from '@opcost/core'
import type { OnboardingTask } from './FirstTaskScreen'

export default function DoneScreen({
  task,
  onDone,
}: {
  task: OnboardingTask | null
  onDone: () => void
}) {
  return (
    <View style={styles.container}>
      <View style={styles.checkCircle}>
        <Text style={styles.checkMark}>✓</Text>
      </View>

      <Text style={styles.title}>You&apos;re committed</Text>
      {task && (
        <Text style={styles.subtitle}>
          {task.name} · {formatMoney(task.value)} at risk
        </Text>
      )}

      <Text style={styles.body}>
        Complete your tasks before the deadline. Miss it, and you pay.
      </Text>

      <TouchableOpacity style={styles.button} onPress={onDone}>
        <Text style={styles.buttonText}>Go to dashboard</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#052e16',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  checkMark: { fontSize: 28, color: '#4ade80' },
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
  },
  body: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 32,
    lineHeight: 20,
  },
  button: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 48,
    alignItems: 'center',
  },
  buttonText: { fontSize: 14, fontWeight: '600', color: '#111827' },
})
