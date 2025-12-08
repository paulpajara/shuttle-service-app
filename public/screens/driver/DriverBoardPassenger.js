import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';

export default function DriverBoardPassenger({ passenger, onConfirm = () => {}, onCancel = () => {}, loading = false }) {
  const pax = passenger || {};

  return (
    <View style={{ width: 400, height: 300, backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden' }}>
      <View style={styles.header}>
        <View style={{ alignItems: 'center', marginBottom: 8 }}>
          <Text style={styles.headerTitle}>Board Passenger</Text>
        </View>
      </View>

      <View style={styles.bodyInner}>
        <Text style={styles.label}>Name</Text>
        <Text style={styles.value}>{pax.name ?? '—'}</Text>

        <Text style={[styles.label, { marginTop: 8 }]}>Pick-Up</Text>
        <Text style={styles.value}>{pax.pickup ?? '—'}</Text>

        <Text style={[styles.label, { marginTop: 8 }]}>Seat</Text>
        <Text style={styles.value}>{pax.seat ?? '—'}</Text>

        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.confirmBtn} onPress={() => onConfirm(pax)} disabled={loading}>
            {loading ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>Confirm</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelBtn} onPress={() => onCancel(pax)} disabled={loading}>
            <Text style={styles.buttonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  popup: { width: 400, height: 300, backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden' },
  header: { padding: 12, backgroundColor: '#2b6cb0' },
  headerTitle: { color: 'white', fontWeight: '800', fontSize: 16 },
  bodyInner: { flex: 1, padding: 12 },
  label: { color: '#333', fontWeight: '700', fontSize: 12 },
  value: { marginTop: 6, color: '#222', fontSize: 16 },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  confirmBtn: { flex: 1, backgroundColor: '#2ecc71', padding: 10, borderRadius: 6, marginRight: 8, alignItems: 'center' },
  cancelBtn: { flex: 1, backgroundColor: '#c0392b', padding: 10, borderRadius: 6, marginLeft: 8, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: '700' }
});

