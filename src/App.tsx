import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppNavigator } from './navigation/AppNavigator';
import { SyncEngine } from './sync/engine';
import { useShiftStore } from './store/shiftStore';
import { useNetInfo } from './hooks/useNetInfo';
import { StyleSheet } from 'react-native';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10_000),
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

const SYNC_INTERVAL_MS = Number(process.env.EXPO_PUBLIC_SYNC_INTERVAL_MS ?? 30_000);

function SyncController() {
  const { activeBranchId } = useShiftStore();
  const { isConnected } = useNetInfo();

  useEffect(() => {
    if (!activeBranchId || !isConnected) return;

    // Run sync immediately on mount when connected
    SyncEngine.sync(activeBranchId).catch(console.warn);

    // Then run on interval
    const interval = setInterval(() => {
      SyncEngine.sync(activeBranchId).catch(console.warn);
    }, SYNC_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [activeBranchId, isConnected]);

  return null;
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="dark" />
          <AppNavigator />
          <SyncController />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
