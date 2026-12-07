import { Fraunces_400Regular } from '@expo-google-fonts/fraunces';
import { IBMPlexSansArabic_400Regular } from '@expo-google-fonts/ibm-plex-sans-arabic';
import { Inter_400Regular } from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../src/auth/AuthProvider';
import { I18nProvider } from '../src/i18n/I18nProvider';
import { mobileFontFamilies, mobileTheme } from '../src/theme/tokens';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [mobileFontFamilies.heading]: Fraunces_400Regular,
    [mobileFontFamilies.body]: Inter_400Regular,
    [mobileFontFamilies.arabic]: IBMPlexSansArabic_400Regular,
  });

  if (fontError) {
    throw fontError;
  }

  if (!fontsLoaded) {
    return null;
  }

  return (
    <AuthProvider>
      <I18nProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: mobileTheme.colors.paper },
          }}
        />
      </I18nProvider>
    </AuthProvider>
  );
}
