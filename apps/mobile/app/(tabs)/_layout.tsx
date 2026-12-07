import { Redirect, Stack } from 'expo-router';
import { AuthLoadingScreen } from '../../src/auth/AuthLoadingScreen';
import { useAuth } from '../../src/auth/AuthProvider';
import { getAuthRedirect } from '../../src/auth/guards';
import { mobileTheme } from '../../src/theme/tokens';

export default function TabsLayout() {
  const { status } = useAuth();
  const redirect = getAuthRedirect(status, '(tabs)');

  if (status === 'loading') {
    return <AuthLoadingScreen />;
  }

  if (redirect) {
    return <Redirect href={redirect} />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: mobileTheme.colors.paper },
      }}
    />
  );
}
