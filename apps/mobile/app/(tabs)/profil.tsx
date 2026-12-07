import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { PlaceholderScreen } from '../../src/components/PlaceholderScreen';
import { useAuth } from '../../src/auth/AuthProvider';
import { useI18n } from '../../src/i18n/I18nProvider';
import { mobileFontFamilies, mobileTheme } from '../../src/theme/tokens';

export default function ProfileScreen() {
  const { logout } = useAuth();
  const { locale, t } = useI18n();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasError, setHasError] = useState(false);
  const fontFamily = locale === 'ar' ? mobileFontFamilies.arabic : mobileFontFamilies.body;
  const textAlign = locale === 'ar' ? 'right' : 'left';

  const signOut = async (): Promise<void> => {
    setHasError(false);
    setIsSubmitting(true);
    try {
      await logout();
    } catch {
      setHasError(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.placeholder}>
        <PlaceholderScreen title="profileTitle" />
      </View>
      {hasError ? (
        <Text accessibilityRole="alert" style={[styles.error, { fontFamily, textAlign }]}>
          {t('logoutError')}
        </Text>
      ) : null}
      <Pressable
        accessibilityLabel={t('logoutAction')}
        accessibilityRole="button"
        accessibilityState={{ disabled: isSubmitting }}
        disabled={isSubmitting}
        onPress={() => {
          void signOut();
        }}
        style={[styles.button, isSubmitting && styles.buttonDisabled]}
      >
        {isSubmitting ? (
          <ActivityIndicator color={mobileTheme.colors.surface} />
        ) : (
          <Text style={[styles.buttonText, { fontFamily }]}>{t('logoutAction')}</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: mobileTheme.colors.paper,
    flex: 1,
  },
  placeholder: {
    flex: 1,
  },
  error: {
    color: mobileTheme.colors.error,
    fontSize: mobileTheme.fontSize.sm,
    paddingHorizontal: mobileTheme.spacing[6],
  },
  button: {
    alignItems: 'center',
    backgroundColor: mobileTheme.colors.navy,
    borderRadius: mobileTheme.radii.md,
    justifyContent: 'center',
    minHeight: 48,
    margin: mobileTheme.spacing[6],
    paddingHorizontal: mobileTheme.spacing[4],
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: mobileTheme.colors.surface,
    fontSize: mobileTheme.fontSize.base,
    fontWeight: '600',
  },
});
