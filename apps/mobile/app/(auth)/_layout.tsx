import { Redirect, Stack } from 'expo-router';
import { AuthLoadingScreen } from '../../src/auth/AuthLoadingScreen';
import { useAuth } from '../../src/auth/AuthProvider';
import { getAuthRedirect } from '../../src/auth/guards';

export default function AuthLayout() {
  const { status } = useAuth();
  const redirect = getAuthRedirect(status, '(auth)');

  if (status === 'loading') {
    return <AuthLoadingScreen />;
  }

  if (redirect) {
    return <Redirect href={redirect} />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
