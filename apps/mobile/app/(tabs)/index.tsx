import { PACKS } from '@visago/shared-types';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Locale } from '../../src/i18n/dictionaries';
import { useI18n } from '../../src/i18n/I18nProvider';
import { PackCardMobile } from '../../src/components/PackCardMobile';
import { mobileFontFamilies, mobileTheme } from '../../src/theme/tokens';

const localeOptions: readonly { readonly value: Locale; readonly label: string }[] = [
  { value: 'fr', label: 'FR' },
  { value: 'ar', label: 'AR' },
  { value: 'en', label: 'EN' },
];

export default function HomeScreen() {
  const { locale, setLocale, t } = useI18n();
  const bodyFont = locale === 'ar' ? mobileFontFamilies.arabic : mobileFontFamilies.body;
  const headingFont = locale === 'ar' ? mobileFontFamilies.arabic : mobileFontFamilies.heading;
  const textAlign = locale === 'ar' ? 'right' : 'left';

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      style={styles.screen}
      testID="mobile-home-screen"
    >
      <View style={styles.header}>
        <Text style={[styles.brand, { fontFamily: mobileFontFamilies.heading }]}>
          {t('appName')}
        </Text>
        <Text
          accessibilityRole="header"
          style={[styles.title, { fontFamily: headingFont, textAlign }]}
        >
          {t('homeTitle')}
        </Text>
        <Text style={[styles.subtitle, { fontFamily: bodyFont, textAlign }]}>
          {t('homeSubtitle')}
        </Text>
        <Text style={[styles.languageLabel, { fontFamily: bodyFont }]}>{t('localeLabel')}</Text>
        <View style={styles.localeOptions}>
          {localeOptions.map((option) => (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected: locale === option.value }}
              onPress={() => {
                void setLocale(option.value);
              }}
              style={[styles.localeButton, locale === option.value && styles.localeButtonSelected]}
            >
              <Text
                style={[
                  styles.localeButtonText,
                  { fontFamily: bodyFont },
                  locale === option.value && styles.localeButtonTextSelected,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Text
        accessibilityRole="header"
        style={[styles.sectionTitle, { fontFamily: headingFont, textAlign }]}
      >
        {t('packsTitle')}
      </Text>
      {PACKS.map((pack) => (
        <PackCardMobile key={pack.id} pack={pack} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: mobileTheme.colors.paper,
    flex: 1,
  },
  content: {
    padding: mobileTheme.spacing[5],
    paddingBottom: mobileTheme.spacing[10],
  },
  header: {
    marginBottom: mobileTheme.spacing[8],
  },
  brand: {
    color: mobileTheme.colors.navy,
    fontSize: mobileTheme.fontSize.sm,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: mobileTheme.spacing[5],
  },
  title: {
    color: mobileTheme.colors.ink,
    fontSize: mobileTheme.fontSize['3xl'],
    lineHeight: mobileTheme.fontSize['3xl'] * mobileTheme.lineHeight.tight,
  },
  subtitle: {
    color: mobileTheme.colors.navy,
    fontSize: mobileTheme.fontSize.base,
    lineHeight: mobileTheme.fontSize.base * mobileTheme.lineHeight.normal,
    marginTop: mobileTheme.spacing[3],
  },
  languageLabel: {
    color: mobileTheme.colors.ink,
    fontSize: mobileTheme.fontSize.sm,
    marginTop: mobileTheme.spacing[5],
  },
  localeOptions: {
    flexDirection: 'row',
    gap: mobileTheme.spacing[2],
    marginTop: mobileTheme.spacing[2],
  },
  localeButton: {
    alignItems: 'center',
    borderColor: mobileTheme.colors.line,
    borderRadius: mobileTheme.radii.md,
    borderWidth: 1,
    minHeight: 44,
    justifyContent: 'center',
    minWidth: 52,
    paddingHorizontal: mobileTheme.spacing[3],
  },
  localeButtonSelected: {
    backgroundColor: mobileTheme.colors.navy,
    borderColor: mobileTheme.colors.navy,
  },
  localeButtonText: {
    color: mobileTheme.colors.ink,
    fontSize: mobileTheme.fontSize.sm,
    fontWeight: '600',
  },
  localeButtonTextSelected: {
    color: mobileTheme.colors.surface,
  },
  sectionTitle: {
    color: mobileTheme.colors.ink,
    fontSize: mobileTheme.fontSize['2xl'],
    marginBottom: mobileTheme.spacing[4],
  },
});
