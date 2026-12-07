import { StyleSheet, Text, View } from 'react-native';
import type { TranslationKey } from '../i18n/dictionaries';
import { useI18n } from '../i18n/I18nProvider';
import { mobileFontFamilies, mobileTheme } from '../theme/tokens';

interface PlaceholderScreenProps {
  readonly title: TranslationKey;
}

export function PlaceholderScreen({ title }: PlaceholderScreenProps) {
  const { locale, t } = useI18n();
  const fontFamily = locale === 'ar' ? mobileFontFamilies.arabic : mobileFontFamilies.body;
  const textAlign = locale === 'ar' ? 'right' : 'left';

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={[styles.title, { fontFamily, textAlign }]}>
        {t(title)}
      </Text>
      <Text style={[styles.description, { fontFamily, textAlign }]}>{t('comingSoon')}</Text>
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
    fontSize: mobileTheme.fontSize['3xl'],
    marginBottom: mobileTheme.spacing[3],
  },
  description: {
    color: mobileTheme.colors.navy,
    fontSize: mobileTheme.fontSize.base,
    lineHeight: mobileTheme.fontSize.base * mobileTheme.lineHeight.normal,
  },
});
