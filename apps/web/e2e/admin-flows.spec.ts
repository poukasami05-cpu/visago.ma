import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'visago2026';
const ACTION_MESSAGE = 'Merci de renvoyer le passeport (vérification de démonstration).';

async function loginAsAdvisor(page: Page): Promise<void> {
  await page.goto('/fr/admin/login');
  await page.locator('#admin-email').fill('conseiller@visago.demo');
  await page.locator('#admin-password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/fr\/admin\/dashboard$/);
}

async function confirmTransition(page: Page, label: string): Promise<void> {
  await page.getByRole('button', { name: `Passer à : ${label}` }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Confirmer' }).click();
  await expect(page.getByTestId('admin-status-pill')).toHaveText(label);
}

test('a. advisor moves a dossier through the flow and the client sees it', async ({ page }) => {
  await loginAsAdvisor(page);

  await expect(page.locator('.admin-table tbody tr').first()).toBeVisible();
  await page.locator('#admin-filter-status').selectOption('ADVISOR_REVIEW');
  const firstRow = page.locator('.admin-table tbody tr').first();
  await expect(firstRow).toBeVisible();
  await firstRow.getByRole('link', { name: 'Ouvrir' }).click();

  await expect(page).toHaveURL(/\/fr\/admin\/dossiers\/app-/);
  await expect(page.getByTestId('admin-status-pill')).toHaveText('En vérification');

  const reference = (await page.getByTestId('admin-dossier-reference').innerText()).trim();
  const email = (await page.getByTestId('admin-applicant-email').innerText()).trim();
  const dossierUrl = page.url();

  await page.getByRole('button', { name: 'Passer à : Action requise' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.locator('#admin-status-message').fill(ACTION_MESSAGE);
  await dialog.getByRole('button', { name: 'Confirmer' }).click();
  await expect(page.getByTestId('admin-status-pill')).toHaveText('Action requise');

  await page.getByRole('link', { name: 'Ouvrir le suivi client (démo)' }).click();
  await expect(page.locator('#tracking-identity')).toBeVisible();
  await page.locator('#tracking-reference').fill(reference);
  await page.locator('#tracking-identity').fill(email);
  await page.getByRole('button', { name: 'Recevoir un code' }).click();

  const otp = page.locator('.preview-otp strong');
  await expect(otp).toBeVisible();
  await page.locator('#tracking-code').fill((await otp.innerText()).trim());
  await page.getByRole('button', { name: 'Accéder au suivi' }).click();

  await expect(page).toHaveURL(new RegExp(`/fr/suivi/${reference}$`));
  await expect(page.locator('.status-pill')).toHaveText('Action requise');
  await expect(page.locator('.advisor-messages')).toContainText(ACTION_MESSAGE);

  await page.goto(dossierUrl);
  await expect(page.getByTestId('admin-status-pill')).toHaveText('Action requise');

  await confirmTransition(page, 'En vérification');
  await confirmTransition(page, 'Prêt au dépôt');
  await confirmTransition(page, 'Terminé');
  await expect(page.getByTestId('admin-status-pill')).toHaveText('Terminé');
});

test('b. an advisor cannot open a dossier assigned to another advisor', async ({ page }) => {
  await loginAsAdvisor(page);
  await page.goto('/fr/admin/dossiers/app-002');
  await expect(page.getByText('Accès refusé')).toBeVisible();
  await expect(page.getByTestId('admin-dossier-reference')).toHaveCount(0);
});

test('c. the Arabic admin login is RTL', async ({ page }) => {
  await page.goto('/ar/admin/login');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('lang', 'ar');
  await expect(html).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#admin-email')).toBeVisible();
});
