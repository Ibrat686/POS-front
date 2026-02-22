/**
 * BranchSelectScreen
 *
 * Shown when:
 *  1. User has just logged in and has no active branch (first run).
 *  2. User explicitly changes branch from Settings.
 *
 * Fetches branches from /branches filtered to the user's assigned branchIds.
 * On selection, stores branchId (+ optional registerId) in ShiftStore (persisted to MMKV).
 * Then triggers bootstrap to warm the offline cache for the selected branch.
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { useShiftStore } from '@/store/shiftStore';
import { useAuthStore } from '@/store/authStore';
import { SyncEngine } from '@/sync/engine';
import { useNetInfo } from '@/hooks/useNetInfo';
import type { Branch, Register } from '@/types/domain';

interface Props {
  onBranchSelected?: () => void;
}

export function BranchSelectScreen({ onBranchSelected }: Props) {
  const { setActiveBranch } = useShiftStore();
  const { branchIds } = useAuthStore();
  const { isConnected } = useNetInfo();
  const [selecting, setSelecting] = useState<string | null>(null);

  const branchQuery = useQuery({
    queryKey: ['branches'],
    queryFn: () => apiGet<{ data: Branch[] }>(ENDPOINTS.BRANCHES.LIST),
    enabled: isConnected,
    staleTime: 5 * 60_000,
  });

  // Filter branches to those the user is assigned to (if any restriction)
  const allBranches = branchQuery.data?.data ?? [];
  const filteredBranches =
    branchIds.length > 0
      ? allBranches.filter(b => branchIds.includes(b.id) && b.isActive)
      : allBranches.filter(b => b.isActive);

  const handleSelect = async (branch: Branch) => {
    setSelecting(branch.id);
    try {
      // Fetch registers for this branch
      let registerId: string | undefined;
      try {
        const registers = await apiGet<Register[]>(
          ENDPOINTS.BRANCHES.REGISTERS(branch.id),
        );
        // Pick the first active register if available
        const active = registers.find(r => r.isActive);
        registerId = active?.id;
      } catch {
        // Registers optional — proceed without
      }

      // Persist branch selection
      setActiveBranch(branch.id, registerId);

      // Warm offline cache for this branch
      if (isConnected) {
        SyncEngine.bootstrap(branch.id, false).catch(console.warn);
      }

      onBranchSelected?.();
    } catch (e) {
      Alert.alert('Error', (e as Error).message);
    } finally {
      setSelecting(null);
    }
  };

  if (!isConnected) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Text style={styles.offlineIcon}>📡</Text>
          <Text style={styles.offlineTitle}>Offline</Text>
          <Text style={styles.offlineSub}>
            Connect to the internet to select a branch.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Select Branch</Text>
        <Text style={styles.subtitle}>Choose the branch you're working at today</Text>
      </View>

      {branchQuery.isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#1a56db" />
        </View>
      ) : filteredBranches.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>🏪</Text>
          <Text style={styles.emptyTitle}>No Branches</Text>
          <Text style={styles.emptySub}>
            No active branches found. Contact your administrator.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredBranches}
          keyExtractor={b => b.id}
          contentContainerStyle={styles.list}
          renderItem={({ item: branch }) => (
            <TouchableOpacity
              style={styles.branchCard}
              onPress={() => handleSelect(branch)}
              disabled={selecting === branch.id}
            >
              <View style={styles.branchIcon}>
                <Text style={styles.branchIconText}>🏪</Text>
              </View>
              <View style={styles.branchInfo}>
                <Text style={styles.branchName}>{branch.name}</Text>
                {branch.address && (
                  <Text style={styles.branchAddress}>{branch.address}</Text>
                )}
              </View>
              {selecting === branch.id ? (
                <ActivityIndicator size="small" color="#1a56db" />
              ) : (
                <Text style={styles.chevron}>›</Text>
              )}
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    gap: 4,
  },
  title: { fontSize: 24, fontWeight: '800', color: '#111827' },
  subtitle: { fontSize: 14, color: '#6b7280' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, padding: 32 },
  offlineIcon: { fontSize: 48 },
  offlineTitle: { fontSize: 20, fontWeight: '700', color: '#374151' },
  offlineSub: { fontSize: 14, color: '#6b7280', textAlign: 'center' },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#374151' },
  emptySub: { fontSize: 14, color: '#6b7280', textAlign: 'center' },
  list: { padding: 16, gap: 12 },
  branchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  branchIcon: {
    width: 48,
    height: 48,
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  branchIconText: { fontSize: 22 },
  branchInfo: { flex: 1, gap: 2 },
  branchName: { fontSize: 16, fontWeight: '700', color: '#111827' },
  branchAddress: { fontSize: 13, color: '#6b7280' },
  chevron: { fontSize: 24, color: '#9ca3af' },
});
