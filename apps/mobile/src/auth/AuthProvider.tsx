import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { LoginIdentifier } from './identifier';
import type { AuthSession, MobileApiClient, OtpChallenge } from '../services/api';
import { apiClient } from '../services/api';
import { secureTokenStorage } from '../services/secure-storage';
import type { SecureTokenStorage } from '../services/secure-storage';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthChallenge extends OtpChallenge {
  readonly identifier: LoginIdentifier;
}

interface AuthContextValue {
  readonly status: AuthStatus;
  readonly session: AuthSession | null;
  readonly challenge: AuthChallenge | null;
  readonly storageError: boolean;
  readonly requestOtp: (identifier: LoginIdentifier) => Promise<void>;
  readonly resendOtp: () => Promise<void>;
  readonly verifyOtp: (code: string) => Promise<void>;
  readonly logout: () => Promise<void>;
  readonly clearChallenge: () => void;
  readonly retryStorage: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  readonly children: ReactNode;
  readonly client?: MobileApiClient;
  readonly storage?: SecureTokenStorage;
}

export function AuthProvider({
  children,
  client = apiClient,
  storage = secureTokenStorage,
}: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [session, setSession] = useState<AuthSession | null>(null);
  const [challenge, setChallenge] = useState<AuthChallenge | null>(null);
  const [storageError, setStorageError] = useState(false);

  const retryStorage = useCallback(async (): Promise<void> => {
    setStatus('loading');
    setStorageError(false);

    try {
      const token = await storage.getToken();
      const restoredSession = token ? { token } : null;
      setSession(restoredSession);
      setStatus(restoredSession ? 'authenticated' : 'unauthenticated');
    } catch {
      setSession(null);
      setStorageError(true);
      setStatus('unauthenticated');
    }
  }, [storage]);

  useEffect(() => {
    void retryStorage();
  }, [retryStorage]);

  const requestOtp = useCallback(
    async (identifier: LoginIdentifier): Promise<void> => {
      const nextChallenge = await client.requestOtp(identifier);
      setChallenge({ ...nextChallenge, identifier });
    },
    [client],
  );

  const resendOtp = useCallback(async (): Promise<void> => {
    if (!challenge) {
      throw new Error('No OTP challenge is active.');
    }

    await requestOtp(challenge.identifier);
  }, [challenge, requestOtp]);

  const verifyOtp = useCallback(
    async (code: string): Promise<void> => {
      if (!challenge) {
        throw new Error('No OTP challenge is active.');
      }

      const verifiedSession = await client.verifyOtp(challenge, code);
      await storage.setToken(verifiedSession.token);
      setSession(verifiedSession);
      setChallenge(null);
      setStorageError(false);
      setStatus('authenticated');
    },
    [challenge, client, storage],
  );

  const logout = useCallback(async (): Promise<void> => {
    await storage.clearToken();
    setSession(null);
    setChallenge(null);
    setStorageError(false);
    setStatus('unauthenticated');
  }, [storage]);

  const clearChallenge = useCallback((): void => {
    setChallenge(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      challenge,
      storageError,
      requestOtp,
      resendOtp,
      verifyOtp,
      logout,
      clearChallenge,
      retryStorage,
    }),
    [
      status,
      session,
      challenge,
      storageError,
      requestOtp,
      resendOtp,
      verifyOtp,
      logout,
      clearChallenge,
      retryStorage,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (context === null) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }

  return context;
}
