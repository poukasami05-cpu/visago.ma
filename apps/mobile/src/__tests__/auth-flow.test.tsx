import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AuthProvider } from '../auth/AuthProvider';
import { I18nProvider } from '../i18n/I18nProvider';
import LoginScreen from '../../app/(auth)/login';
import OtpVerifyScreen from '../../app/(auth)/otp-verify';
import ProfileScreen from '../../app/(tabs)/profil';
import { createApiClient } from '../services/api';
import type { SecureTokenStorage } from '../services/secure-storage';

const mockPush = jest.fn();
const mockReplace = jest.fn();
let issuedCode = '';

jest.mock('expo-router', () => ({
  Redirect: () => null,
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
}));

jest.mock('expo-secure-store', () => ({
  deleteItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
  },
}));

interface AuthTestAppProps {
  readonly children: ReactNode;
  readonly client: ReturnType<typeof createApiClient>;
  readonly storage: SecureTokenStorage;
}

function AuthTestApp({ children, client, storage }: AuthTestAppProps) {
  return (
    <AuthProvider client={client} storage={storage}>
      <I18nProvider initialLocale="fr">{children}</I18nProvider>
    </AuthProvider>
  );
}

function createMemoryStorage(initialToken: string | null = null) {
  let token = initialToken;
  const storage: SecureTokenStorage = {
    async getToken() {
      return token;
    },
    async setToken(value) {
      token = value;
    },
    async clearToken() {
      token = null;
    },
  };

  return {
    storage,
    get token() {
      return token;
    },
  };
}

function createClient() {
  const client = createApiClient({ mode: 'mock', isProduction: false, otpDelayMs: 0 });
  return {
    ...client,
    async requestOtp(identifier: Parameters<typeof client.requestOtp>[0], reference?: string) {
      const challenge = await client.requestOtp(identifier, reference);
      issuedCode = challenge.devCode ?? '';
      return challenge;
    },
  };
}

async function openOtpScreen(
  view: Awaited<ReturnType<typeof render>>,
  client: ReturnType<typeof createApiClient>,
  storage: SecureTokenStorage,
): Promise<void> {
  await fireEvent.changeText(view.getByLabelText('E-mail ou téléphone'), 'sana@example.ma');
  await fireEvent.press(view.getByRole('button', { name: 'Continuer' }));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/(auth)/otp-verify'));
  await view.rerender(
    <AuthTestApp client={client} storage={storage}>
      <OtpVerifyScreen />
    </AuthTestApp>,
  );
  await waitFor(() => expect(view.getByLabelText('Chiffre 1')).toBeTruthy());
}

describe('mobile auth flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    issuedCode = '';
  });

  it('requests an OTP and authenticates with the correct code', async () => {
    const client = createClient();
    const memoryStorage = createMemoryStorage();
    const view = await render(
      <AuthTestApp client={client} storage={memoryStorage.storage}>
        <LoginScreen />
      </AuthTestApp>,
    );
    await openOtpScreen(view, client, memoryStorage.storage);

    await fireEvent.changeText(view.getByLabelText('Chiffre 1'), issuedCode);
    await fireEvent.press(view.getByRole('button', { name: 'Vérifier le code' }));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(tabs)'));
    expect(memoryStorage.token).toMatch(/^preview-session-/);
  });

  it('shows an inline error for an incorrect OTP', async () => {
    const client = createClient();
    const memoryStorage = createMemoryStorage();
    const view = await render(
      <AuthTestApp client={client} storage={memoryStorage.storage}>
        <LoginScreen />
      </AuthTestApp>,
    );
    await openOtpScreen(view, client, memoryStorage.storage);

    const wrongCode = issuedCode === '000000' ? '111111' : '000000';
    await fireEvent.changeText(view.getByLabelText('Chiffre 1'), wrongCode);
    await fireEvent.press(view.getByRole('button', { name: 'Vérifier le code' }));

    await waitFor(() =>
      expect(view.getByText('Ce code est incorrect. Vérifiez-le et réessayez.')).toBeTruthy(),
    );
    expect(memoryStorage.token).toBeNull();
  });

  it('enforces the resend cooldown before enabling the resend action', async () => {
    jest.useFakeTimers();
    try {
      const client = createClient();
      const memoryStorage = createMemoryStorage();
      const view = await render(
        <AuthTestApp client={client} storage={memoryStorage.storage}>
          <LoginScreen />
        </AuthTestApp>,
      );
      await openOtpScreen(view, client, memoryStorage.storage);

      expect(
        view.getByRole('button', { name: 'Renvoyer dans 60 s' }).props.accessibilityState,
      ).toEqual({
        disabled: true,
      });

      await act(async () => {
        jest.advanceTimersByTime(60_000);
      });

      expect(
        view.getByRole('button', { name: 'Renvoyer le code' }).props.accessibilityState,
      ).toEqual({
        disabled: false,
      });
    } finally {
      jest.useRealTimers();
    }
  });

  it('clears the stored token on logout', async () => {
    const client = createClient();
    const memoryStorage = createMemoryStorage('existing-session-token');
    const view = await render(
      <AuthTestApp client={client} storage={memoryStorage.storage}>
        <ProfileScreen />
      </AuthTestApp>,
    );

    await fireEvent.press(view.getByRole('button', { name: 'Se déconnecter' }));

    await waitFor(() => expect(memoryStorage.token).toBeNull());
  });

  it('accepts a normalized Moroccan phone number in the login field', async () => {
    const client = createClient();
    const memoryStorage = createMemoryStorage();
    const view = await render(
      <AuthTestApp client={client} storage={memoryStorage.storage}>
        <LoginScreen />
      </AuthTestApp>,
    );
    await fireEvent.changeText(view.getByLabelText('E-mail ou téléphone'), '06 12 34 56 78');
    await fireEvent.press(view.getByRole('button', { name: 'Continuer' }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/(auth)/otp-verify'));
  });
});
