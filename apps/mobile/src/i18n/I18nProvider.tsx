import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Alert, DevSettings, I18nManager } from 'react-native';
import { dictionaries, isLocale } from './dictionaries';
import type { Locale, TranslationKey } from './dictionaries';

const LOCALE_STORAGE_KEY = 'visago.locale';

interface I18nContextValue {
  readonly locale: Locale;
  readonly setLocale: (locale: Locale) => Promise<void>;
  readonly t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function showRestartPrompt(locale: Locale): void {
  const messages = dictionaries[locale];

  Alert.alert(messages.reloadTitle, messages.reloadMessage, [
    { text: messages.laterAction, style: 'cancel' },
    {
      text: messages.reloadAction,
      onPress: () => {
        if (__DEV__) {
          DevSettings.reload();
          return;
        }

        Alert.alert(messages.manualRestartTitle, messages.manualRestartMessage);
      },
    },
  ]);
}

function applyLocaleDirection(locale: Locale): void {
  const shouldUseRtl = locale === 'ar';
  I18nManager.allowRTL(true);

  if (I18nManager.isRTL !== shouldUseRtl) {
    I18nManager.forceRTL(shouldUseRtl);
    showRestartPrompt(locale);
  }
}

interface I18nProviderProps {
  readonly children: ReactNode;
  readonly initialLocale?: Locale;
}

export function I18nProvider({ children, initialLocale }: I18nProviderProps) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale ?? 'fr');

  useEffect(() => {
    if (initialLocale !== undefined) {
      return;
    }

    let active = true;

    const restoreLocale = async (): Promise<void> => {
      try {
        const savedLocale = await AsyncStorage.getItem(LOCALE_STORAGE_KEY);
        const nextLocale = isLocale(savedLocale) ? savedLocale : 'fr';

        if (active) {
          setLocaleState(nextLocale);
          applyLocaleDirection(nextLocale);
        }
      } catch {
        if (active) {
          const messages = dictionaries.fr;
          Alert.alert(messages.localeStorageErrorTitle, messages.localeStorageErrorMessage);
        }
      }
    };

    void restoreLocale();

    return () => {
      active = false;
    };
  }, [initialLocale]);

  const setLocale = useCallback(async (nextLocale: Locale): Promise<void> => {
    setLocaleState(nextLocale);

    try {
      await AsyncStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
    } catch {
      const messages = dictionaries[nextLocale];
      Alert.alert(messages.localeStorageErrorTitle, messages.localeStorageErrorMessage);
    }

    applyLocaleDirection(nextLocale);
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key) => dictionaries[locale][key],
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);

  if (context === null) {
    throw new Error('useI18n must be used within an I18nProvider.');
  }

  return context;
}
