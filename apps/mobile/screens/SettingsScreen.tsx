import { useEffect, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native'
import { supabase } from '../lib/supabase'

const COMMON_TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Anchorage',
  'Pacific/Honolulu',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Kolkata',
  'Australia/Sydney',
]

export default function SettingsScreen({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState('')
  const [timezone, setTimezone] = useState('America/New_York')
  const [hasCard, setHasCard] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadProfile()
  }, [])

  async function loadProfile() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    setEmail(user.email ?? '')

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('timezone, default_payment_method_id')
      .eq('id', user.id)
      .single()

    if (profile) {
      setTimezone(profile.timezone)
      setHasCard(!!profile.default_payment_method_id)
    }
  }

  async function saveTimezone(tz: string) {
    setTimezone(tz)
    setSaving(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase
        .from('user_profiles')
        .update({ timezone: tz })
        .eq('id', user.id)
    }
    setSaving(false)
  }

  async function signOut() {
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut()
        },
      },
    ])
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backButton}>&larr; Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        {/* Account */}
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.card}>
          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>{email}</Text>
        </View>

        {/* Timezone */}
        <Text style={styles.sectionTitle}>Timezone</Text>
        <View style={styles.card}>
          {COMMON_TIMEZONES.map((tz) => (
            <TouchableOpacity
              key={tz}
              style={[styles.tzRow, timezone === tz && styles.tzRowActive]}
              onPress={() => saveTimezone(tz)}
            >
              <Text style={[styles.tzText, timezone === tz && styles.tzTextActive]}>
                {tz.replace(/_/g, ' ')}
              </Text>
              {timezone === tz && <Text style={styles.tzCheck}>✓</Text>}
            </TouchableOpacity>
          ))}
          {saving && <Text style={styles.savingText}>Saving...</Text>}
        </View>

        {/* Payment */}
        <Text style={styles.sectionTitle}>Payment method</Text>
        <View style={styles.card}>
          <Text style={styles.value}>
            {hasCard ? 'Card on file' : 'No card on file'}
          </Text>
          <Text style={styles.hint}>
            Used for missed deadline charges
          </Text>
        </View>

        {/* Sign out */}
        <TouchableOpacity style={styles.signOutButton} onPress={signOut}>
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>
      </ScrollView>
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
  backButton: { fontSize: 14, color: '#9ca3af' },
  title: { fontSize: 18, fontWeight: '600', color: '#fff' },
  body: { flex: 1 },
  bodyContent: { padding: 20, gap: 8 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 4,
  },
  card: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 12,
    padding: 16,
  },
  label: { fontSize: 12, color: '#6b7280', marginBottom: 4 },
  value: { fontSize: 14, color: '#fff' },
  hint: { fontSize: 12, color: '#6b7280', marginTop: 4 },
  tzRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
  },
  tzRowActive: {},
  tzText: { fontSize: 14, color: '#9ca3af' },
  tzTextActive: { color: '#fff', fontWeight: '500' },
  tzCheck: { fontSize: 14, color: '#4ade80' },
  savingText: { fontSize: 12, color: '#6b7280', marginTop: 4 },
  signOutButton: {
    marginTop: 24,
    borderWidth: 1,
    borderColor: '#374151',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  signOutText: { fontSize: 14, fontWeight: '500', color: '#f87171' },
})
