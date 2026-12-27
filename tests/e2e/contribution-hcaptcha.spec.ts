import { expect, test } from '@playwright/test';
import { createClient } from '@libsql/client';

test('contribution form submits through the real hCaptcha test widget', async ({ page }) => {
  test.skip(process.env.CONTRIBUTION_HCAPTCHA_E2E !== '1', 'Requires hCaptcha test keys and network access.');
  const url = process.env.TURSO_DATABASE_URL ?? '';
  if (!url.startsWith('file:')) throw new Error('hCaptcha E2E tests require an isolated local database.');
  const db = createClient({ url });
  const message = `hCaptcha E2E ${crypto.randomUUID()}`;
  try {
    await page.goto('/contribute');
    await page.getByLabel('Contribution type').selectOption('topic');
    await page.getByLabel('Message', { exact: true }).fill(message);
    await expect(page.getByRole('button', { name: 'Submit contribution' })).toBeDisabled();
    await page.getByRole('checkbox', { name: /I agree to the Privacy Policy/ }).check();
    const submit = page.getByRole('button', { name: 'Submit contribution' });
    await expect(submit).toBeEnabled({ timeout: 30000 });
    await submit.click();
    await expect(page.getByRole('status').filter({ hasText: 'contribution has been received' })).toBeVisible();
    const result = await db.execute({ sql: 'SELECT status FROM contributions WHERE message = ?', args: [message] });
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].status).toBe('new');
  } finally {
    await db.execute({ sql: 'DELETE FROM contributions WHERE message = ?', args: [message] });
    db.close();
  }
});
