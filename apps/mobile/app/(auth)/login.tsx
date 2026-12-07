import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/auth/AuthProvider';
import { parseLoginIdentifier } from '../../src/auth/identifier';
import type { TranslationKey } from '../../src/i18n/dictionaries';
import { useI18n } from '../../src/i18n/I18nProvider';
import { MobileApiError } from '../../src/services/api';
import { mobileFontFamilies, mobileTheme } from '../../src/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const { challenge, requestOtp, retryStorage, storageError } = useAuth();
  const { locale, t } = useI18n();
  const [identifier, setIdentifier] = useState(challenge?.identifier.value ?? '');
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fontFamily = locale === 'ar' ? mobileFontFamilies.arabic : mobileFontFamilies.body;
  const textAlign = locale === 'ar' ? 'right' : 'left';

  const continueWithOtp = async (): Promise<void> => {
    setErrorKey(null);

    if (storageError) {
      setIsSubmitting(true);
      try {
        await retryStorage();
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const parsedIdentifier = parseLoginIdentifier(identifier);
    if (!parsedIdentifier.success) {
      setErrorKey(identifier.trim() ? 'identifierInvalid' : 'identifierRequired');
      return;
    }

    setIsSubmitting(true);
    try {
      await requestOtp(parsedIdentifier.data);
      router.push('/(auth)/otp-verify');
    } catch (error) {
      setErrorKey(
        error instanceof MobileApiError && error.code === 'HTTP_AUTH_UNSUPPORTED'
          ? 'httpAuthUnsupported'
          : 'otpRequestError',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={[styles.title, { fontFamily, textAlign }]}>
        {t('loginTitle')}
      </Text>
      <Text style={[styles.subtitle, { fontFamily, textAlign }]}>{t('loginSubtitle')}</Text>
      <Text style={[styles.label, { fontFamily, textAlign }]}>{t('identifierLabel')}</Text>
      <TextInput
        accessibilityLabel={t('identifierLabel')}
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        editable={!isSubmitting}
        keyboardType="email-address"
        onChangeText={(value) => {
          setIdentifier(value);
          setErrorKey(null);
        }}
        placeholder={t('identifierPlaceholder')}
        returnKeyType="go"
        style={[
          styles.input,
          { fontFamily, textAlign, writingDirection: locale === 'ar' ? 'rtl' : 'ltr' },
        ]}
        value={identifier}
        onSubmitEditing={() => {
          void continueWithOtp();
        }}
      />
      {errorKey || storageError ? (
        <Text accessibilityRole="alert" style={[styles.error, { fontFamily, textAlign }]}>
          {t(errorKey ?? 'storageError')}
        </Text>
      ) : null}
      <Pressable
        accessibilityLabel={storageError ? t('retryAction') : t('continueAction')}
        accessibilityRole="button"
        accessibilityState={{ disabled: isSubmitting }}
        disabled={isSubmitting}
        onPress={() => {
          void continueWithOtp();
        }}
        style={[styles.button, isSubmitting && styles.buttonDisabled]}
      >
        {isSubmitting ? (
          <ActivityIndicator color={mobileTheme.colors.surface} />
        ) : (
          <Text style={[styles.buttonText, { fontFamily }]}>
            {storageError ? t('retryAction') : t('continueAction')}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: mobileTheme.colors.paper,
    flex: 1,
    justifyContent: 'center',
    padding: mobileTheme.spacing[6],
  },
  title: {
    color: mobileTheme.colors.ink,
    fontFamily: mobileFontFamilies.heading,
    fontSize: mobileTheme.fontSize['3xl'],
  },
  subtitle: {
    color: mobileTheme.colors.navy,
    fontSize: mobileTheme.fontSize.base,
    lineHeight: mobileTheme.fontSize.base * mobileTheme.lineHeight.normal,
    marginTop: mobileTheme.spacing[3],
  },
  label: {
    color: mobileTheme.colors.ink,
    fontSize: mobileTheme.fontSize.sm,
    fontWeight: '600',
    marginTop: mobileTheme.spacing[6],
  },
  input: {
    backgroundColor: mobileTheme.colors.surface,
    borderColor: mobileTheme.colors.line,
    borderRadius: mobileTheme.radii.md,
    borderWidth: 1,
    color: mobileTheme.colors.ink,
    fontSize: mobileTheme.fontSize.base,
    minHeight: 52,
    paddingHorizontal: mobileTheme.spacing[4],
    marginTop: mobileTheme.spacing[2],
  },
  error: {
    color: mobileTheme.colors.error,
    fontSize: mobileTheme.fontSize.sm,
    marginTop: mobileTheme.spacing[2],
  },
  button: {
    alignItems: 'center',
    backgroundColor: mobileTheme.colors.navy,
    borderRadius: mobileTheme.radii.md,
    justifyContent: 'center',
    minHeight: 48,
    marginTop: mobileTheme.spacing[5],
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
