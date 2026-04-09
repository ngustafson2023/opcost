import { useState } from 'react'
import { View, StyleSheet } from 'react-native'
import DealScreen from './onboarding/DealScreen'
import CardScreen from './onboarding/CardScreen'
import FirstTaskScreen from './onboarding/FirstTaskScreen'
import DoneScreen from './onboarding/DoneScreen'
import type { OnboardingTask } from './onboarding/FirstTaskScreen'

const STEPS = ['deal', 'card', 'task', 'done'] as const
type Step = (typeof STEPS)[number]

export default function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<Step>('deal')
  const [task, setTask] = useState<OnboardingTask | null>(null)

  function next() {
    const idx = STEPS.indexOf(step)
    if (idx < STEPS.length - 1) {
      setStep(STEPS[idx + 1]!)
    }
  }

  return (
    <View style={styles.container}>
      {/* Progress dots */}
      <View style={styles.dots}>
        {STEPS.map((s) => (
          <View
            key={s}
            style={[styles.dot, s === step ? styles.dotActive : styles.dotInactive]}
          />
        ))}
      </View>

      {step === 'deal' && <DealScreen onContinue={next} />}
      {step === 'card' && <CardScreen onComplete={next} />}
      {step === 'task' && (
        <FirstTaskScreen
          onComplete={(t) => {
            setTask(t)
            next()
          }}
        />
      )}
      {step === 'done' && <DoneScreen task={task} onDone={onDone} />}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#030712' },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 60,
    paddingBottom: 16,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { backgroundColor: '#fff' },
  dotInactive: { backgroundColor: '#374151' },
})
