import { render } from '@testing-library/react-native';
import { PACKS } from '@visago/shared-types';
import type { CreateApplicationInput } from '@visago/validation';
import HomeScreen from '../../app/(tabs)';
import { assertMockAllowed, createApiClient } from '../services/api';

jest.mock('../i18n/I18nProvider', () => ({
  useI18n: () => ({
    locale: 'fr',
    setLocale: async () => undefined,
    t: (key: string) =>
      ({
        appName: 'Visago',
        homeTitle: 'Votre dossier, bien accompagné.',
        homeSubtitle: 'Choisissez votre accompagnement.',
        packsTitle: 'Nos packs',
        localeLabel: 'Langue',
        includedLabel: 'Inclus',
        dirham: 'DH',
      })[key] ?? key,
  }),
}));

const applicationInput: CreateApplicationInput = {
  packId: 'standard',
  locale: 'fr',
  applicant: {
    firstName: 'Samira',
    lastName: 'El Amrani',
    email: 'samira@example.com',
    phone: '0612345678',
  },
};

describe('mobile setup', () => {
  it('uses the in-memory mock client by default', async () => {
    const client = createApiClient();

    await expect(client.getHealth()).resolves.toEqual({ status: 'ok', uptimeSeconds: 0 });
    await expect(client.createApplication(applicationInput)).resolves.toMatchObject({
      id: 'preview-1',
      reference: expect.stringMatching(/^VSG-\d{2}-[A-HJ-NP-Z2-9]{4}$/),
    });
  });

  it('refuses mock mode in production unless preview is explicitly allowed', () => {
    expect(() => assertMockAllowed(true, false)).toThrow('Mock API is disabled in production');
    expect(() => assertMockAllowed(true, true)).not.toThrow();
  });

  it('renders all three packs from shared types on the home screen', async () => {
    const { getByTestId, getByText } = await render(<HomeScreen />);

    for (const pack of PACKS) {
      expect(getByTestId(`pack-${pack.id}`)).toBeTruthy();
      expect(getByText(pack.name)).toBeTruthy();
    }
  });
});
