import { useEffect, useState } from 'react'
import { View, StyleSheet } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { StripeProvider } from '@stripe/stripe-react-native'
import { type Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import AuthScreen from './screens/AuthScreen'
import OnboardingScreen from './screens/OnboardingScreen'
import DashboardScreen from './screens/DashboardScreen'
import SettingsScreen from './screens/SettingsScreen'

type Screen = 'dashboard' | 'settings'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [hasCard, setHasCard] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)
  const [screen, setScreen] = useState<Screen>('dashboard')

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  // Check if user has a card on file
  useEffect(() => {
    if (!session) {
      setHasCard(null)
      return
    }

    supabase
      .from('user_profiles')
      .select('default_payment_method_id')
      .eq('id', session.user.id)
      .single()
      .then(({ data }) => {
        setHasCard(!!data?.default_payment_method_id)
      })
  }, [session])

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
      </View>
    )
  }

  if (!session) {
    return (
      <>
        <StatusBar style="light" />
        <AuthScreen />
      </>
    )
  }

  // Show onboarding if no card on file
  if (hasCard === false) {
    return (
      <StripeProvider publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY!}>
        <StatusBar style="light" />
        <OnboardingScreen onDone={() => setHasCard(true)} />
      </StripeProvider>
    )
  }

  if (screen === 'settings') {
    return (
      <>
        <StatusBar style="light" />
        <SettingsScreen onBack={() => setScreen('dashboard')} />
      </>
    )
  }

  return (
    <>
      <StatusBar style="light" />
      <DashboardScreen onOpenSettings={() => setScreen('settings')} />
    </>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
