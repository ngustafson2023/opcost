'use client'

import { useState } from 'react'
import DealScreen from './DealScreen'
import CardScreen from './CardScreen'
import FirstTaskScreen from './FirstTaskScreen'
import DoneScreen from './DoneScreen'

export type OnboardingTask = {
  name: string
  value: number
  due_at: string
}

const STEPS = ['deal', 'card', 'task', 'done'] as const
type Step = (typeof STEPS)[number]

export default function OnboardingPage() {
  const [step, setStep] = useState<Step>('deal')
  const [task, setTask] = useState<OnboardingTask | null>(null)

  function next() {
    const idx = STEPS.indexOf(step)
    if (idx < STEPS.length - 1) {
      setStep(STEPS[idx + 1]!)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-950 px-4">
      <div className="w-full max-w-sm">
        {/* Progress dots */}
        <div className="mb-8 flex justify-center gap-2">
          {STEPS.map((s) => (
            <div
              key={s}
              className={`h-2 w-2 rounded-full ${
                s === step ? 'bg-white' : 'bg-gray-700'
              }`}
            />
          ))}
        </div>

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
        {step === 'done' && <DoneScreen task={task} />}
      </div>
    </div>
  )
}
