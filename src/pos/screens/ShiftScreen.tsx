import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useOpenShift, useCloseShift } from '../hooks/useShift';
import { useShiftStore } from '@/store/shiftStore';
import { format } from 'date-fns';

export function ShiftScreen() {
  const { activeShift, activeBranchId } = useShiftStore();
  const [openingCash, setOpeningCash] = useState('');
  const [closingCash, setClosingCash] = useState('');

  const openShift = useOpenShift();
  const closeShift = useCloseShift();

  const handleOpenShift = () => {
    if (!activeBranchId) {
      Alert.alert('Error', 'No branch selected. Go to settings first.');
      return;
    }
    const cash = parseFloat(openingCash);
    if (isNaN(cash) || cash < 0) {
      Alert.alert('Error', 'Enter a valid opening cash amount.');
      return;
    }
    openShift.mutate(
      { branchId: activeBranchId, openingCash: cash },
      {
        onError: (e) => Alert.alert('Failed', (e as Error).message),
      },
    );
  };

  const handleCloseShift = () => {
    if (!activeShift) return;
    const cash = parseFloat(closingCash);
    if (isNaN(cash) || cash < 0) {
      Alert.alert('Error', 'Enter a valid closing cash amount.');
      return;
    }
    Alert.alert(
      'Close Shift',
      `Are you sure you want to close the shift with $${cash.toFixed(2)} in cash?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Close Shift',
          style: 'destructive',
          onPress: () =>
            closeShift.mutate(
              { shiftId: activeShift.id, data: { closingCash: cash } },
              { onError: (e) => Alert.alert('Failed', (e as Error).message) },
            ),
        },
      ],
    );
  };

  if (activeShift) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.shiftCard}>
            <View style={[styles.statusDot, styles.statusOpen]} />
            <Text style={styles.shiftTitle}>Shift Active</Text>
            <Text style={styles.shiftSub}>
              Opened {format(new Date(activeShift.openedAt), 'MMM d, HH:mm')}
            </Text>
          </View>

          <View style={styles.statsRow}>
            <StatCard label="Orders" value={String(activeShift.orderCount)} />
            <StatCard label="Sales" value={`$${activeShift.totalSales.toFixed(2)}`} />
            <StatCard label="Opening Cash" value={`$${activeShift.openingCash.toFixed(2)}`} />
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>Closing Cash</Text>
            <TextInput
              style={styles.input}
              value={closingCash}
              onChangeText={setClosingCash}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor="#9ca3af"
            />
          </View>

          <TouchableOpacity
            style={[styles.closeBtn, closeShift.isPending && styles.btnDisabled]}
            onPress={handleCloseShift}
            disabled={closeShift.isPending}
          >
            {closeShift.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.closeBtnText}>Close Shift</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>🔒</Text>
          <Text style={styles.emptyTitle}>No Active Shift</Text>
          <Text style={styles.emptySub}>Open a shift to start selling</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Opening Cash</Text>
          <TextInput
            style={styles.input}
            value={openingCash}
            onChangeText={setOpeningCash}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor="#9ca3af"
          />
        </View>

        <TouchableOpacity
          style={[styles.openBtn, openShift.isPending && styles.btnDisabled]}
          onPress={handleOpenShift}
          disabled={openShift.isPending}
        >
          {openShift.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.openBtnText}>Open Shift</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  scroll: { padding: 20, gap: 16 },
  shiftCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#bbf7d0',
    gap: 6,
  },
  statusDot: { width: 12, height: 12, borderRadius: 6 },
  statusOpen: { backgroundColor: '#22c55e' },
  shiftTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  shiftSub: { fontSize: 13, color: '#6b7280' },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 14,
    alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb',
  },
  statValue: { fontSize: 16, fontWeight: '700', color: '#111827' },
  statLabel: { fontSize: 11, color: '#6b7280', marginTop: 2 },
  section: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151' },
  input: {
    height: 52, borderWidth: 1.5, borderColor: '#d1d5db', borderRadius: 12,
    paddingHorizontal: 16, fontSize: 18, fontWeight: '600', color: '#111827', backgroundColor: '#fff',
  },
  openBtn: {
    height: 54, backgroundColor: '#1a56db', borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  closeBtn: {
    height: 54, backgroundColor: '#dc2626', borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  btnDisabled: { opacity: 0.6 },
  openBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  closeBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  emptyCard: {
    backgroundColor: '#fff', borderRadius: 14, padding: 40,
    alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#e5e7eb',
  },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  emptySub: { fontSize: 14, color: '#6b7280' },
});
