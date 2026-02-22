import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEYS = {
  ACCESS_TOKEN: 'pos_accessToken',
  REFRESH_TOKEN: 'pos_refreshToken',
  TOKEN_EXPIRY: 'pos_tokenExpiry',
} as const;

const isWeb = Platform.OS === 'web';

const setItem = async (key: string, value: string) => {
  if (isWeb) {
    localStorage.setItem(key, value);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
};

const getItem = async (key: string): Promise<string | null> => {
  if (isWeb) {
    return localStorage.getItem(key);
  } else {
    return await SecureStore.getItemAsync(key);
  }
};

const deleteItem = async (key: string) => {
  if (isWeb) {
    localStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
};

export const SecureStorage = {
  async getAccessToken() {
    return getItem(KEYS.ACCESS_TOKEN);
  },

  async setAccessToken(token: string) {
    await setItem(KEYS.ACCESS_TOKEN, token);
  },

  async getRefreshToken() {
    return getItem(KEYS.REFRESH_TOKEN);
  },

  async setRefreshToken(token: string) {
    await setItem(KEYS.REFRESH_TOKEN, token);
  },

  async getTokenExpiry() {
    const val = await getItem(KEYS.TOKEN_EXPIRY);
    return val ? parseInt(val, 10) : null;
  },

  async setTokenExpiry(expiresAtMs: number) {
    await setItem(KEYS.TOKEN_EXPIRY, String(expiresAtMs));
  },

  async clearTokens() {
    await Promise.all([
      deleteItem(KEYS.ACCESS_TOKEN),
      deleteItem(KEYS.REFRESH_TOKEN),
      deleteItem(KEYS.TOKEN_EXPIRY),
    ]);
  },

  async isTokenExpiringSoon(thresholdMs = 60_000) {
    const expiry = await this.getTokenExpiry();
    if (!expiry) return true;
    return Date.now() >= expiry - thresholdMs;
  },
};