import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native'
import { CardField, useConfirmSetupIntent } from '@stripe/stripe-react-native'

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000'

export default function CardScreen({ onComplete }: { onComplete: () => void }) {
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [cardComplete, setCardComplete] = useState(false)
  const [loading, setLoading] = useState(false)
  const { confirmSetupIntent } = useConfirmSetupIntent()

  useEffect(() => {
    fetch(`${API_URL}/api/stripe/setup-intent`, { method: 'POST' })
      .then((res) => res.json())
      .then((data) => {
        if (data.clientSecret) setClientSecret(data.clientSecret)
        else Alert.alert('Error', data.error ?? 'Failed to initialize payment')
      })
      .catch(() => Alert.alert('Error', 'Network error'))
  }, [])

  async function handleSave() {
    if (!clientSecret) return
    setLoading(true)

    const { error } = await confirmSetupIntent(clientSecret, {
      paymentMethodType: 'Card',
    })

    if (error) {
      Alert.alert('Error', error.message)
      setLoading(false)
    } else {
      onComplete()
    }
  }

  if (!clientSecret) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color="#fff" />
        <Text style={styles.loadingText}>Loading payment form...</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Add your card</Text>
      <Text style={styles.subtitle}>Only charged when you miss a deadline.</Text>

      <CardField
        postalCodeEnabled={false}
        placeholders={{ number: '4242 4242 4242 4242' }}
        cardStyle={{
          backgroundColor: '#111827',
          textColor: '#ffffff',
          placeholderColor: '#6b7280',
          borderColor: '#374151',
          borderWidth: 1,
          borderRadius: 12,
        }}
        style={styles.cardField}
        onCardChange={(details) => setCardComplete(details.complete)}
      />

      <TouchableOpacity
        style={[styles.button, (!cardComplete || loading) && styles.disabled]}
        onPress={handleSave}
        disabled={!cardComplete || loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Saving...' : 'Save card'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.note}>Your card won&apos;t be charged now.</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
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
  cardField: {
    width: '100%',
    height: 50,
    marginBottom: 24,
  },
  button: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: { fontSize: 14, fontWeight: '600', color: '#111827' },
  disabled: { opacity: 0.5 },
  note: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 12,
  },
})
