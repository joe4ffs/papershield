import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
async function nav(page: Page, name: string) {
  if (
    await page
      .getByRole('button', { name: 'Open navigation', exact: true })
      .isVisible()
  )
    await page
      .getByRole('button', { name: 'Open navigation', exact: true })
      .click();
  await page
    .getByRole('navigation', { name: 'Workspace navigation' })
    .getByRole('button', { name, exact: true })
    .click();
}
async function review(page: Page) {
  await page.goto('/#new');
  await page
    .getByRole('button', { name: 'Enable private mode', exact: true })
    .click();
  await page.getByRole('button', { name: /Insurance denial/ }).click();
  await expect(page.getByLabel('Paste your document text')).toHaveValue(
    /SYNTHETIC SAMPLE/,
  );
  await page.getByRole('button', { name: 'Start privacy review' }).click();
  await expect(
    page.getByRole('heading', { name: 'Flight Check.' }),
  ).toBeVisible();
}
async function approve(page: Page) {
  await page.getByLabel('I reviewed the text that will be sent').check();
  await page
    .getByRole('button', { name: 'Approve & send', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Your next move.' }),
  ).toBeVisible();
}
test('navigation preserves tasks and letter edits; changes invalidate stale results; receipts remain inspectable', async ({
  page,
}) => {
  let calls = 0;
  await page.route('**/__test_ai', async (r) => {
    calls++;
    await r.fulfill({ status: 200, body: '{}' });
  });
  await review(page);
  const allIdentifiers=await page.getByRole('checkbox',{name:/^Redact /}).count();
  await page.getByLabel('Search identifiers',{exact:true}).fill('Jordan');
  expect(await page.getByRole('checkbox',{name:/^Redact /}).count()).toBeLessThan(allIdentifiers);
  await page.getByLabel('Search identifiers',{exact:true}).fill('');
  await page.getByRole('combobox',{name:'Identifier category',exact:true}).selectOption('PHONE');
  for(const checkbox of await page.getByRole('checkbox',{name:/^Redact /}).all()) await expect(checkbox).toHaveAttribute('aria-label',/PHONE/);
  await page.getByRole('combobox',{name:'Identifier category',exact:true}).selectOption('all');
  await page.getByLabel('Original document',{exact:true}).evaluate(el=>{el.scrollTop=160;});
  await expect.poll(()=>page.getByTestId('outbound').evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  await page.getByRole('button',{name:'Jump to review decision ↓',exact:true}).click();
  await expect(page.getByRole('button',{name:'Approve & send',exact:true})).toBeDisabled();
  expect(calls).toBe(0);
  await approve(page);
  expect(calls).toBe(1);
  await nav(page, 'Action Center');
  await page.getByLabel('Request supporting records', { exact: true }).check();
  await nav(page, 'Letter Studio');
  await page
    .getByLabel('Review and edit before using')
    .fill('My revised correspondence.');
  await page
    .getByLabel('I reviewed this letter and checked its claims')
    .check();
  await nav(page, 'Overview');
  await expect(
    page.getByRole('heading', { name: '1 of 1 actions complete' }),
  ).toBeVisible();
  await nav(page, 'Letter Studio');
  await expect(page.getByLabel('Review and edit before using')).toHaveValue(
    'My revised correspondence.',
  );
  await expect(
    page.getByRole('button', { name: 'Download .txt' }),
  ).toBeEnabled();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download .txt' }).click();
  expect((await download).suggestedFilename()).toBe('reviewed-letter.txt');
  await nav(page, 'Action Center');
  await expect(
    page.getByLabel('Request supporting records', { exact: true }),
  ).toBeChecked();
  await nav(page, 'Flight Check');
  await page
    .getByLabel('Missed something? Redact an exact phrase')
    .fill('prior authorization');
  await page
    .getByRole('button', { name: 'Add redaction', exact: true })
    .click();
  await nav(page, 'Document Intelligence');
  await expect(
    page.getByRole('heading', { name: 'A brief begins with your approval.' }),
  ).toBeVisible();
  expect(calls).toBe(1);
  await nav(page, 'Privacy Ledger');
  await page.getByRole('button', { name: 'Self-check', exact: true }).click();
  await page.getByRole('button', { name: 'Run self-check' }).click();
  await expect(page.getByText(/PASS for recorded checks/)).toBeVisible();
});
test('direct routes cannot bypass approval, and unavailable local mode shows a recoverable error', async ({
  page,
}) => {
  let calls = 0;
  await page.route('**/__test_ai', async (r) => {
    calls++;
    await r.fulfill({ status: 200, body: '{}' });
  });
  await page.goto('/#intelligence');
  await expect(
    page.getByRole('heading', { name: 'A brief begins with your approval.' }),
  ).toBeVisible();
  await nav(page, 'New Document');
  await page.getByRole('button', { name: /Insurance denial/ }).click();
  await page.getByRole('button', { name: 'Start privacy review' }).click();
  await page.getByLabel('I reviewed the text that will be sent').check();
  await page
    .getByRole('button', {
      name: 'Keep everything on this device',
      exact: true,
    })
    .click();
  await expect(page.getByRole('alert')).toContainText(
    'On-device analysis is not ready',
  );
  expect(calls).toBe(0);
  await page.getByRole('button', { name: 'Return to review & retry' }).click();
  await page
    .getByRole('button', { name: 'Approve & send', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Your next move.' }),
  ).toBeVisible();
  expect(calls).toBe(1);
});
test('cloud failure without a local model is visible and can be retried after recovery', async ({
  page,
}) => {
  await page.route('**/__test_ai', (r) =>
    r.fulfill({ status: 503, body: '{}' }),
  );
  await page.goto('/#new');
  await page.getByRole('button', { name: /Insurance denial/ }).click();
  await page.getByRole('button', { name: 'Start privacy review' }).click();
  await page.getByLabel('I reviewed the text that will be sent').check();
  await page
    .getByRole('button', { name: 'Approve & send', exact: true })
    .click();
  await expect(page.getByRole('alert')).toContainText(
    'AI service could not complete',
  );
  await page.unroute('**/__test_ai');
  await page.route('**/__test_ai', (r) =>
    r.fulfill({ status: 200, body: '{}' }),
  );
  await page.getByRole('button', { name: 'Return to review & retry' }).click();
  await approve(page);
});
test('all workspaces are responsive and accessible across both themes', async ({
  page,
}) => {
  test.setTimeout(300000);
  await page.route('**/__test_ai', (r) =>
    r.fulfill({ status: 200, body: '{}' }),
  );
  await review(page);
  await approve(page);
  for (const size of [
    { width: 1440, height: 1000 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size);
    for (const theme of ['light', 'dark']) {
      if ((await page.locator('html').getAttribute('data-theme')) !== theme)
        await page
          .getByRole('button', { name: `Use ${theme} theme`, exact: true })
          .click();
      for (const name of [
        'Overview',
        'New Document',
        'Document Sessions',
        'Flight Check',
        'Document Intelligence',
        'Action Center',
        'Letter Studio',
        'Privacy Ledger',
        'Hybrid AI Lab',
        'Settings',
      ]) {
        await nav(page, name);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          `${size.width}/${theme}/${name} overflow`,
        ).toBe(true);
        const violations = (
          await new AxeBuilder({ page }).analyze()
        ).violations.filter((v) =>
          ['serious', 'critical'].includes(v.impact ?? ''),
        );
        expect(violations, `${size.width}/${theme}/${name}`).toEqual([]);
      }
    }
  }
});
test('new sessions keep only coarse completion history', async ({ page }) => {
  await page.route('**/__test_ai', (r) =>
    r.fulfill({ status: 200, body: '{}' }),
  );
  await review(page);
  await approve(page);
  await nav(page, 'Document Sessions');
  await page
    .getByRole('button', { name: 'New document', exact: true })
    .last()
    .click();
  await page
    .getByRole('button', { name: 'Start new session', exact: true })
    .click();
  await expect(page.getByLabel('Paste your document text')).toHaveValue('');
  await nav(page, 'Document Sessions');
  await expect(
    page.getByText('Document content cleared', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Jordan Example', { exact: false })).toHaveCount(
    0,
  );
});
