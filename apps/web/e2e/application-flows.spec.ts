import { expect, test, type Page } from '@playwright/test';

const ONE_PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

function buildPdf(label: string): Buffer {
  return Buffer.from(
    [
      '%PDF-1.4',
      '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj',
      '2 0 obj<</Type/Pages/Count 0>>endobj',
      `% ${label}`,
      'trailer<</Root 1 0 R>>',
      '%%EOF',
      '',
    ].join('\n'),
    'utf8',
  );
}

interface SyntheticUpload {
  readonly slot: 'photo' | 'passport' | 'cinRecto' | 'cinVerso';
  readonly name: string;
  readonly mimeType: string;
  readonly bytes: Buffer;
}

const requiredUploads: readonly SyntheticUpload[] = [
  { slot: 'photo', name: 'sample-photo.png', mimeType: 'image/png', bytes: ONE_PIXEL_PNG },
  {
    slot: 'passport',
    name: 'sample-passport.pdf',
    mimeType: 'application/pdf',
    bytes: buildPdf('passport'),
  },
  {
    slot: 'cinRecto',
    name: 'sample-cin-front.pdf',
    mimeType: 'application/pdf',
    bytes: buildPdf('cin-front'),
  },
  {
    slot: 'cinVerso',
    name: 'sample-cin-back.pdf',
    mimeType: 'application/pdf',
    bytes: buildPdf('cin-back'),
  },
];

const REFERENCE_PATTERN = /^VSG-\d{2}-[A-Z2-9]{4}$/;

async function fillApplicant(page: Page): Promise<void> {
  await page.locator('#firstName').fill('Salma');
  await page.locator('#lastName').fill('Test');
  await page.locator('#email').fill('salma@example.test');
  await page.locator('#phone').fill('0612345678');
}

async function uploadRequiredDocuments(page: Page): Promise<void> {
  for (const upload of requiredUploads) {
    await page.locator(`#upload-${upload.slot}`).setInputFiles({
      name: upload.name,
      mimeType: upload.mimeType,
      buffer: upload.bytes,
    });
  }
}

async function mockApplicationCount(page: Page): Promise<number> {
  return page.evaluate(() => {
    const runtime = window as Window & {
      __visagoPreviewStore?: { applications: Map<string, unknown> };
    };
    return runtime.__visagoPreviewStore?.applications.size ?? 0;
  });
}

async function submitApplication(page: Page): Promise<string> {
  await fillApplicant(page);
  await uploadRequiredDocuments(page);
  await page.getByRole('button', { name: 'Continuer vers le consentement' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'J’accepte et je continue' }).click();
  const reference = page.locator('.reference-box');
  await expect(reference).toHaveText(REFERENCE_PATTERN);
  return (await reference.innerText()).trim();
}

test('a. la landing mène au Pack Gold pré-sélectionné sur la demande', async ({ page }) => {
  await page.goto('/fr');
  const goldCta = page.locator('a[href="/fr/demande?pack=gold"]');
  await expect(goldCta).toBeVisible();
  await goldCta.click();

  await expect(page).toHaveURL(/\/fr\/demande\?pack=gold$/);
  await expect(page.locator('#pack-select')).toHaveValue('gold');
});

test('b. la soumission vide affiche les erreurs et focalise le premier champ', async ({ page }) => {
  await page.goto('/fr/demande?pack=premium');
  await page.getByRole('button', { name: 'Continuer vers le consentement' }).click();

  await expect(page.locator('input[aria-invalid="true"]')).toHaveCount(4);
  await expect(page.getByText('Ajoutez ce document pour continuer.')).toHaveCount(4);
  await expect(page.locator('#firstName')).toBeFocused();
});

test('c. refuser le consentement ne soumet rien et conserve la saisie', async ({ page }) => {
  await page.goto('/fr/demande?pack=standard');
  await fillApplicant(page);
  await uploadRequiredDocuments(page);
  await page.getByRole('button', { name: 'Continuer vers le consentement' }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Refuser' }).click();
  await expect(dialog).not.toBeVisible();

  await expect(page.locator('.form-alert')).toContainText('Aucune information n’a été envoyée.');
  await expect(page.locator('#firstName')).toHaveValue('Salma');
  await expect(page.locator('#email')).toHaveValue('salma@example.test');
  await expect(page.locator('.upload-file')).toHaveCount(4);
  expect(await mockApplicationCount(page)).toBe(0);
  await expect(page.locator('.reference-box')).toHaveCount(0);
});

test('d. la soumission complète confirme une référence valide', async ({ page }) => {
  await page.goto('/fr/demande?pack=premium');
  const reference = await submitApplication(page);

  expect(reference).toMatch(REFERENCE_PATTERN);
  expect(await mockApplicationCount(page)).toBe(1);
  await expect(
    page.locator('.confirmation-card').getByRole('link', { name: 'Suivre mon dossier' }),
  ).toBeVisible();
});

test('e. le suivi avec le code mock affiche le dossier', async ({ page }) => {
  await page.goto('/fr/demande?pack=standard');
  const reference = await submitApplication(page);

  await page
    .locator('.confirmation-card')
    .getByRole('link', { name: 'Suivre mon dossier' })
    .click();
  await expect(page.locator('#tracking-reference')).toHaveValue(reference);
  await page.locator('#tracking-identity').fill('salma@example.test');
  await page.getByRole('button', { name: 'Recevoir un code' }).click();

  const otp = page.locator('.preview-otp strong');
  await expect(otp).toBeVisible();
  await page.locator('#tracking-code').fill((await otp.innerText()).trim());
  await page.getByRole('button', { name: 'Accéder au suivi' }).click();

  await expect(page).toHaveURL(new RegExp(`/fr/suivi/${reference}$`));
  await expect(page.locator('.tracking-reference')).toHaveText(reference);
  await expect(page.locator('.tracking-timeline')).toBeVisible();
});

test('f. /ar est en RTL et sans défilement horizontal à 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/ar');

  const html = page.locator('html');
  await expect(html).toHaveAttribute('lang', 'ar');
  await expect(html).toHaveAttribute('dir', 'rtl');

  const hasHorizontalScroll = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth > root.clientWidth + 1;
  });
  expect(hasHorizontalScroll).toBe(false);
});
