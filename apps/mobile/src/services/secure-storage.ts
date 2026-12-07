import * as SecureStore from 'expo-secure-store';

const AUTH_TOKEN_KEY = 'visago.auth-token';

export interface SecureTokenStorage {
  getToken(): Promise<string | null>;
  setToken(token: string): Promise<void>;
  clearToken(): Promise<void>;
}

export const secureTokenStorage: SecureTokenStorage = {
  getToken: () => SecureStore.getItemAsync(AUTH_TOKEN_KEY),
  setToken: async (token) => {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
  },
  clearToken: async () => {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
  },
};
