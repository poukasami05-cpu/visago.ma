import { useRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import type { TextInputInstance } from 'react-native';
import { useI18n } from '../i18n/I18nProvider';
import { mobileFontFamilies, mobileTheme } from '../theme/tokens';

const CODE_LENGTH = 6;

interface OtpCodeInputProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly editable: boolean;
}

function normalizeDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, '')
    .slice(0, CODE_LENGTH);
}

export function OtpCodeInput({ value, onChange, editable }: OtpCodeInputProps) {
  const { locale, t } = useI18n();
  const inputs = useRef<Array<TextInputInstance | null>>([]);
  const digits = Array.from({ length: CODE_LENGTH }, (_, index) => value[index] ?? '');
  const fontFamily = locale === 'ar' ? mobileFontFamilies.arabic : mobileFontFamilies.body;

  const changeDigit = (index: number, input: string): void => {
    const enteredDigits = normalizeDigits(input);
    if (enteredDigits.length > 1) {
      const nextDigits = [...digits];
      enteredDigits.split('').forEach((digit, offset) => {
        const targetIndex = index + offset;
        if (targetIndex < CODE_LENGTH) {
          nextDigits[targetIndex] = digit;
        }
      });
      onChange(nextDigits.join(''));
      inputs.current[Math.min(index + enteredDigits.length, CODE_LENGTH - 1)]?.focus();
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = enteredDigits;
    onChange(nextDigits.join(''));
    if (enteredDigits && index < CODE_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  return (
    <View style={styles.row}>
      {digits.map((digit, index) => (
        <TextInput
          key={index}
          ref={(input) => {
            inputs.current[index] = input;
          }}
          accessibilityLabel={`${t('otpDigitLabel')} ${index + 1}`}
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          autoFocus={index === 0}
          editable={editable}
          keyboardType="number-pad"
          maxLength={CODE_LENGTH}
          onChangeText={(input) => changeDigit(index, input)}
          onKeyPress={({ nativeEvent }) => {
            if (nativeEvent.key === 'Backspace' && !digit && index > 0) {
              inputs.current[index - 1]?.focus();
            }
          }}
          selectTextOnFocus
          style={[styles.digit, { fontFamily }]}
          textAlign="center"
          textContentType={index === 0 ? 'oneTimeCode' : 'none'}
          value={digit}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    direction: 'ltr',
    flexDirection: 'row',
    gap: mobileTheme.spacing[2],
    justifyContent: 'space-between',
    marginTop: mobileTheme.spacing[3],
  },
  digit: {
    backgroundColor: mobileTheme.colors.surface,
    borderColor: mobileTheme.colors.line,
    borderRadius: mobileTheme.radii.md,
    borderWidth: 1,
    color: mobileTheme.colors.ink,
    flex: 1,
    fontSize: mobileTheme.fontSize.xl,
    maxWidth: 52,
    minHeight: 52,
    padding: 0,
    writingDirection: 'ltr',
  },
});
