import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider';
import { mobileFontFamilies, mobileTheme } from '../theme/tokens';

export function AuthLoadingScreen() {
  const { locale, t } = useI18n();
  const fontFamily = locale === 'ar' ? mobileFontFamilies.arabic : mobileFontFamilies.body;

  return (
    <View accessibilityRole="progressbar" style={styles.container}>
      <ActivityIndicator color={mobileTheme.colors.navy} />
      <Text style={[styles.label, { fontFamily }]}>{t('authLoading')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: mobileTheme.colors.paper,
    flex: 1,
    gap: mobileTheme.spacing[3],
    justifyContent: 'center',
    padding: mobileTheme.spacing[6],
  },
  label: {
    color: mobileTheme.colors.ink,
    fontSize: mobileTheme.fontSize.base,
  },
});
