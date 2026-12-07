import { StyleSheet, Text, View } from 'react-native';
import type { Pack } from '@visago/shared-types';
import { useI18n } from '../i18n/I18nProvider';
import { mobileFontFamilies, mobileTheme } from '../theme/tokens';

interface PackCardMobileProps {
  readonly pack: Pack;
}

export function PackCardMobile({ pack }: PackCardMobileProps) {
  const { locale, t } = useI18n();
  const bodyFont = locale === 'ar' ? mobileFontFamilies.arabic : mobileFontFamilies.body;
  const textDirection = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <View style={styles.card} testID={`pack-${pack.id}`}>
      <Text style={styles.name}>{pack.name}</Text>
      <Text
        style={[styles.price, { fontFamily: bodyFont }]}
      >{`${pack.priceMad} ${t('dirham')}`}</Text>
      <Text
        style={[
          styles.tagline,
          { fontFamily: bodyFont, textAlign: textDirection === 'rtl' ? 'right' : 'left' },
        ]}
      >
        {pack.tagline}
      </Text>
      <Text style={[styles.includesLabel, { fontFamily: bodyFont }]}>{t('includedLabel')}</Text>
      {pack.includes.map((item) => (
        <Text
          key={item}
          style={[
            styles.include,
            { fontFamily: bodyFont, textAlign: textDirection === 'rtl' ? 'right' : 'left' },
          ]}
        >
          {`• ${item}`}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: mobileTheme.colors.surface,
    borderColor: mobileTheme.colors.line,
    borderRadius: mobileTheme.radii.lg,
    borderWidth: 1,
    marginBottom: mobileTheme.spacing[4],
    padding: mobileTheme.spacing[5],
  },
  name: {
    color: mobileTheme.colors.ink,
    fontFamily: mobileFontFamilies.heading,
    fontSize: mobileTheme.fontSize.xl,
    fontWeight: '600',
  },
  price: {
    color: mobileTheme.colors.navy,
    fontSize: mobileTheme.fontSize.lg,
    fontWeight: '700',
    marginTop: mobileTheme.spacing[2],
  },
  tagline: {
    color: mobileTheme.colors.ink,
    fontSize: mobileTheme.fontSize.sm,
    marginTop: mobileTheme.spacing[3],
  },
  includesLabel: {
    color: mobileTheme.colors.navy,
    fontSize: mobileTheme.fontSize.sm,
    fontWeight: '600',
    marginTop: mobileTheme.spacing[4],
  },
  include: {
    color: mobileTheme.colors.ink,
    fontSize: mobileTheme.fontSize.sm,
    marginTop: mobileTheme.spacing[2],
  },
});
