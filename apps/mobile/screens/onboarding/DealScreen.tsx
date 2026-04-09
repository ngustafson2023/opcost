import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'

export default function DealScreen({ onContinue }: { onContinue: () => void }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Here&apos;s the deal</Text>

      <View style={styles.body}>
        <Text style={styles.text}>
          You set a dollar amount on every task — your personal stake in getting
          it done.
        </Text>
        <Text style={styles.text}>
          <Text style={styles.bold}>Complete it on time?</Text> Nothing happens.
          You kept your commitment.
        </Text>
        <Text style={styles.textRed}>
          <Text style={styles.boldRed}>Miss the deadline?</Text> Your card is
          charged the full amount. Real money. No exceptions.
        </Text>
        <Text style={styles.text}>
          The money goes to OpCost — not to charity, not back to you. That
          discomfort is the point.
        </Text>
      </View>

      <View style={styles.tosBox}>
        <Text style={styles.tosText}>
          By continuing, you agree to our Terms of Service and understand that
          missed deadlines result in real charges to your payment method.
        </Text>
      </View>

      <TouchableOpacity style={styles.button} onPress={onContinue}>
        <Text style={styles.buttonText}>I understand — continue</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 24,
  },
  body: { gap: 16, marginBottom: 24 },
  text: { fontSize: 14, color: '#d1d5db', lineHeight: 20 },
  textRed: { fontSize: 14, color: '#d1d5db', lineHeight: 20 },
  bold: { fontWeight: '600', color: '#fff' },
  boldRed: { fontWeight: '600', color: '#f87171' },
  tosBox: {
    borderColor: '#374151',
    borderWidth: 1,
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  tosText: { fontSize: 12, color: '#9ca3af', lineHeight: 18 },
  button: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: { fontSize: 14, fontWeight: '600', color: '#111827' },
})
