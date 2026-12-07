import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useAuth } from '../../src/auth/AuthProvider';
import { OtpCodeInput } from '../../src/components/OtpCodeInput';
import type { TranslationKey } from '../../src/i18n/dictionaries';
import { useI18n } from '../../src/i18n/I18nProvider';
import { MobileApiError } from '../../src/services/api';
import { mobileFontFamilies, mobileTheme } from '../../src/theme/tokens';

const RESEND_COOLDOWN_SECONDS = 60;

function getVerifyErrorKey(error: unknown): TranslationKey {
  if (!(error instanceof MobileApiError)) {
    return 'otpVerifyError';
  }

  if (error.code === 'OTP_EXPIRED') return 'otpExpired';
  if (error.code === 'OTP_MAX_ATTEMPTS') return 'otpAttemptsExceeded';
  if (error.code === 'HTTP_AUTH_UNSUPPORTED') return 'httpAuthUnsupported';
  return 'otpInvalid';
}

export default function OtpVerifyScreen() {
  const router = useRouter();
  const { challenge, resendOtp, verifyOtp } = useAuth();
  const { locale, t } = useI18n();
  const [code, setCode] = useState('');
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(RESEND_COOLDOWN_SECONDS);
  const [locked, setLocked] = useState(false);
  const resendDeadline = useRef(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
  const fontFamily = locale === 'ar' ? mobileFontFamilies.arabic : mobileFontFamilies.body;
  const textAlign = locale === 'ar' ? 'right' : 'left';

  useEffect(() => {
    if (!challenge) {
      return;
    }

    resendDeadline.current = Date.now() + RESEND_COOLDOWN_SECONDS * 1000;
    const updateCooldown = (): void => {
      setResendSeconds(Math.max(0, Math.ceil((resendDeadline.current - Date.now()) / 1000)));
    };
    updateCooldown();
    const timer = setInterval(updateCooldown, 1000);

    return () => clearInterval(timer);
  }, [challenge?.challengeId]);

  if (!challenge) {
    return <Redirect href="/(auth)/login" />;
  }

  const submitCode = async (): Promise<void> => {
    if (code.length !== 6 || isSubmitting || locked) {
      return;
    }

    setErrorKey(null);
    setIsSubmitting(true);
    try {
      await verifyOtp(code);
      router.replace('/(tabs)');
    } catch (error) {
      const nextErrorKey = getVerifyErrorKey(error);
      setErrorKey(nextErrorKey);
      setLocked(nextErrorKey === 'otpAttemptsExceeded');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resendCode = async (): Promise<void> => {
    if (resendSeconds > 0 || isResending || isSubmitting) {
      return;
    }

    setErrorKey(null);
    setLocked(false);
    setIsResending(true);
    try {
      await resendOtp();
      setCode('');
    } catch {
      setErrorKey('otpResendError');
    } finally {
      setIsResending(false);
    }
  };

  const showDevCode =
    __DEV__ && process.env.NODE_ENV !== 'production' && Boolean(challenge.devCode);

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={[styles.title, { fontFamily, textAlign }]}>
        {t('otpTitle')}
      </Text>
      <Text style={[styles.subtitle, { fontFamily, textAlign }]}>
        {t('otpSentTo')} {challenge.identifier.value}
      </Text>
      {showDevCode ? (
        <View accessibilityRole="alert" style={styles.devBanner}>
          <Text style={[styles.devBannerLabel, { fontFamily }]}>
            {t('devCodeBanner')}: {challenge.devCode}
          </Text>
        </View>
      ) : null}
      <Text style={[styles.label, { fontFamily, textAlign }]}>{t('otpCodeLabel')}</Text>
      <OtpCodeInput
        editable={!isSubmitting && !locked}
        onChange={(value) => {
          setCode(value);
          setErrorKey(null);
        }}
        value={code}
      />
      {errorKey ? (
        <Text accessibilityRole="alert" style={[styles.error, { fontFamily, textAlign }]}>
          {t(errorKey)}
        </Text>
      ) : null}
      <Pressable
        accessibilityLabel={t('verifyCodeAction')}
        accessibilityRole="button"
        accessibilityState={{ disabled: code.length !== 6 || isSubmitting || locked }}
        disabled={code.length !== 6 || isSubmitting || locked}
        onPress={() => {
          void submitCode();
        }}
        style={[
          styles.primaryButton,
          (code.length !== 6 || isSubmitting || locked) && styles.buttonDisabled,
        ]}
      >
        {isSubmitting ? (
          <ActivityIndicator color={mobileTheme.colors.surface} />
        ) : (
          <Text style={[styles.primaryButtonText, { fontFamily }]}>{t('verifyCodeAction')}</Text>
        )}
      </Pressable>
      <Pressable
        accessibilityLabel={
          resendSeconds > 0
            ? `${t('resendIn')} ${resendSeconds} ${t('secondsAbbreviation')}`
            : t('resendCodeAction')
        }
        accessibilityRole="button"
        accessibilityState={{ disabled: resendSeconds > 0 || isResending || isSubmitting }}
        disabled={resendSeconds > 0 || isResending || isSubmitting}
        onPress={() => {
          void resendCode();
        }}
        style={styles.secondaryButton}
      >
        {isResending ? (
          <ActivityIndicator color={mobileTheme.colors.navy} />
        ) : (
          <Text style={[styles.secondaryButtonText, { fontFamily }]}>
            {resendSeconds > 0
              ? `${t('resendIn')} ${resendSeconds} ${t('secondsAbbreviation')}`
              : t('resendCodeAction')}
          </Text>
        )}
      </Pressable>
      <Pressable
        accessibilityLabel={t('changeIdentifier')}
        accessibilityRole="button"
        onPress={() => router.replace('/(auth)/login')}
        style={styles.changeButton}
      >
        <Text style={[styles.changeText, { fontFamily }]}>{t('changeIdentifier')}</Text>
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
  devBanner: {
    backgroundColor: mobileTheme.colors.goldSoft,
    borderRadius: mobileTheme.radii.md,
    marginTop: mobileTheme.spacing[4],
    padding: mobileTheme.spacing[3],
  },
  devBannerLabel: {
    color: mobileTheme.colors.ink,
    fontSize: mobileTheme.fontSize.sm,
    fontWeight: '600',
  },
  label: {
    color: mobileTheme.colors.ink,
    fontSize: mobileTheme.fontSize.sm,
    fontWeight: '600',
    marginTop: mobileTheme.spacing[6],
  },
  error: {
    color: mobileTheme.colors.error,
    fontSize: mobileTheme.fontSize.sm,
    marginTop: mobileTheme.spacing[2],
  },
  primaryButton: {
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
  primaryButtonText: {
    color: mobileTheme.colors.surface,
    fontSize: mobileTheme.fontSize.base,
    fontWeight: '600',
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    marginTop: mobileTheme.spacing[2],
    paddingHorizontal: mobileTheme.spacing[4],
  },
  secondaryButtonText: {
    color: mobileTheme.colors.navy,
    fontSize: mobileTheme.fontSize.sm,
    fontWeight: '600',
  },
  changeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    marginTop: mobileTheme.spacing[2],
    paddingHorizontal: mobileTheme.spacing[4],
  },
  changeText: {
    color: mobileTheme.colors.navy,
    fontSize: mobileTheme.fontSize.sm,
    textDecorationLine: 'underline',
  },
});
