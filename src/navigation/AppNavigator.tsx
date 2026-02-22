import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { AuthNavigator } from './AuthNavigator';
import { MainNavigator } from './MainNavigator';
import { useAuthStore } from '@/store/authStore';
import { useShiftStore } from '@/store/shiftStore';
import { useSyncStore } from '@/store/syncStore';
import { AuthService } from '@/auth/services/authService';

export function AppNavigator() {
  const [isRestoring, setIsRestoring] = useState(true);
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);

  useEffect(() => {
    const restore = async () => {
      // Hydrate local stores from MMKV
      useShiftStore.getState().hydrateFromStorage();
      useSyncStore.getState().hydrateFromStorage();

      // Try to restore JWT session
      await AuthService.restoreSession();
      setIsRestoring(false);
    };

    restore();
  }, []);

  if (isRestoring) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color="#1a56db" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {isAuthenticated ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f9fafb' },
});
