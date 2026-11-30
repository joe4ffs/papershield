import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
const truth = JSON.parse(
  readFileSync('public/samples/insurance-denial.truth.json', 'utf8'),
) as { value: string }[];
async function start(page: Page, local = true) {
  await page.goto('/#new', { waitUntil: 'domcontentloaded' });
  if (local)
    await page
      .getByRole('button', { name: 'Enable private mode', exact: true })
      .click();
  await page.getByRole('button', { name: /Insurance denial/ }).click();
  await expect(page.getByLabel('Paste your document text')).toHaveValue(
    /SYNTHETIC SAMPLE/,
    { timeout: 20000 },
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
}
test('full flow proves outbound boundary and local restoration', async ({
  page,
}) => {
  const requests: string[] = [];
  await page.route('**/__test_ai', async (route) => {
    requests.push(route.request().postData() ?? '');
    await route.fulfill({ status: 200, body: '{}' });
  });
  await start(page);
  expect(requests).toHaveLength(0);
  const outgoing = await page.getByTestId('outbound').innerText();
  for (const value of truth)
    expect(outgoing.toLowerCase()).not.toContain(value.value.toLowerCase());
  await approve(page);
  await expect(
    page.getByRole('heading', { name: 'Your next move.' }),
  ).toBeVisible();
  expect(requests).toHaveLength(1);
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((key) => key !== 'papershield-theme'),
    ),
  ).toEqual([]);
  for (const value of truth)
    expect(requests[0]?.toLowerCase()).not.toContain(value.value.toLowerCase());
  const body = JSON.parse(requests[0]!) as {
    contents: { parts: { text: string }[] }[];
  };
  expect(
    body.contents[0]?.parts[0]?.text.split(
      'DOCUMENT TEXT (redacted):\n"""\n',
    )[1],
  ).toBe(`${outgoing}\n"""`);
  await page
    .getByRole('button', { name: 'Letter Studio', exact: true })
    .click();
  await expect(page.getByLabel('Review and edit before using')).toContainText(
    'Jordan Example',
  );
  await expect(
    page.getByRole('button', { name: 'Copy letter', exact: true }),
  ).toBeDisabled();
  await page
    .getByLabel('I reviewed this letter and checked its claims')
    .check();
  await expect(
    page.getByRole('button', { name: 'Copy letter', exact: true }),
  ).toBeEnabled();
  await page.getByRole('button', { name: /Proof of Privacy/ }).click();
  await page.getByRole('button', { name: 'Self-check', exact: true }).click();
  await page.getByRole('button', { name: 'Run self-check' }).click();
  await expect(page.getByRole('main').getByRole('status')).toContainText(
    'PASS for recorded checks',
  );
});

test('appearance follows the system until chosen, persists, and never persists the document', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/#new');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page
    .getByRole('button', { name: 'Use light theme', exact: true })
    .click();
  await page
    .getByLabel('Paste your document text')
    .fill('SYNTHETIC private document to discard');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  if (page.url().endsWith('#overview'))
    await page
      .getByRole('button', { name: 'New Document', exact: true })
      .click();
  await expect(page.getByLabel('Paste your document text')).toHaveValue('');
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({
    'papershield-theme': 'light',
  });
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page
    .getByRole('button', { name: 'Use system appearance', exact: true })
    .click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('appearance works when local preference storage is unavailable', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Disabled', 'SecurityError');
      },
    }),
  );
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/#new');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page
    .getByRole('button', { name: 'Use light theme', exact: true })
    .click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByLabel('Paste your document text')).toBeVisible();
});
test('manual redaction invalidates approval and disabled detection needs confirmation', async ({
  page,
}) => {
  await start(page, false);
  await expect(
    page.getByText('Pattern-only review.', { exact: true }),
  ).toBeVisible();
  await page.getByLabel('I reviewed the text that will be sent').check();
  await page
    .getByLabel('Missed something? Redact an exact phrase')
    .fill('Riverbend Example Health Plan');
  await page.getByRole('button', { name: 'Add redaction' }).click();
  await expect(
    page.getByLabel('I reviewed the text that will be sent'),
  ).not.toBeChecked();
  await expect(page.getByTestId('outbound')).not.toContainText(
    'Riverbend Example Health Plan',
  );
  await page
    .getByRole('checkbox', { name: 'Redact [PERSON_1]', exact: true })
    .uncheck();
  await page.getByLabel('I reviewed the text that will be sent').check();
  await expect(
    page.getByRole('button', { name: 'Approve & send', exact: true }),
  ).toBeDisabled();
  await page.getByLabel(/I understand I am sending/).check();
  await expect(
    page.getByRole('button', { name: 'Approve & send', exact: true }),
  ).toBeEnabled();
});
test('cloud failure falls back locally and records source', async ({
  page,
}) => {
  await page.route('**/__test_ai', (r) =>
    r.fulfill({ status: 503, body: '{}' }),
  );
  await start(page);
  await approve(page);
  await expect(
    page.getByRole('heading', { name: 'Your next move.' }),
  ).toBeVisible();
  await expect(page.getByText(/Limited mode:/)).toBeVisible();
  await expect(page.getByText('On-device', { exact: true })).toBeVisible();
});
test('offline uses local model without network request', async ({
  page,
  context,
}) => {
  await start(page);
  await context.setOffline(true);
  await approve(page);
  await expect(
    page.getByRole('heading', { name: 'Your next move.' }),
  ).toBeVisible();
  await expect(page.getByText(/Limited mode:/)).toBeVisible();
});
test('clear session and reload remove document state', async ({ page }) => {
  await start(page);
  await page
    .getByRole('button', { name: 'Clear session', exact: true })
    .click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Clear session', exact: true })
    .click();
  if (page.url().endsWith('#overview'))
    await page
      .getByRole('button', { name: 'New Document', exact: true })
      .click();
  await expect(page.getByLabel('Paste your document text')).toHaveValue('');
  await page.getByRole('button', { name: /Medical bill Duplicate/ }).click();
  await page.reload();
  if (page.url().endsWith('#overview'))
    await page
      .getByRole('button', { name: 'New Document', exact: true })
      .click();
  await expect(page.getByLabel('Paste your document text')).toHaveValue('');
});
test('accessibility and responsive layouts across key screens', async ({
  page,
}) => {
  await page.route('**/__test_ai', (r) =>
    r.fulfill({ status: 200, body: '{}' }),
  );
  await page.goto('/#new', { waitUntil: 'domcontentloaded' });
  for (const dark of [false, true]) {
    if (dark)
      await page.getByRole('button', { name: 'Use dark theme' }).click();
    const violations = (
      await new AxeBuilder({ page }).analyze()
    ).violations.filter((v) =>
      ['serious', 'critical'].includes(v.impact ?? ''),
    );
    expect(violations).toEqual([]);
  }
  await page.getByRole('button', { name: 'Use light theme' }).click();
  await start(page);
  await page.getByRole('button', { name: 'Use dark theme' }).click();
  expect(
    (await new AxeBuilder({ page }).analyze()).violations.filter((v) =>
      ['serious', 'critical'].includes(v.impact ?? ''),
    ),
  ).toEqual([]);
  await page.screenshot({ path: '.local/flight-check.png', fullPage: true });
  await approve(page);
  expect(
    (await new AxeBuilder({ page }).analyze()).violations.filter((v) =>
      ['serious', 'critical'].includes(v.impact ?? ''),
    ),
  ).toEqual([]);
  await page.getByRole('button', { name: /Proof of Privacy/ }).click();
  expect(
    (await new AxeBuilder({ page }).analyze()).violations.filter((v) =>
      ['serious', 'critical'].includes(v.impact ?? ''),
    ),
  ).toEqual([]);
  await page.getByRole('button', { name: 'Use light theme' }).click();
  await page.setViewportSize({ width: 360, height: 800 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: '.local/results-mobile.png', fullPage: true });
});

test('pattern-only review stays usable and requires explicit approval', async ({
  page,
}) => {
  let calls = 0;
  await page.route('**/__test_ai', async (route) => {
    calls++;
    await route.fulfill({ status: 200, body: '{}' });
  });
  await start(page, false);
  await expect(page.getByText(/Pattern-only review/)).toBeVisible();
  expect(calls).toBe(0);
  await page
    .getByLabel('Missed something? Redact an exact phrase')
    .fill('Riverbend Example Health Plan');
  await page
    .getByRole('button', { name: 'Add redaction', exact: true })
    .click();
  await expect(page.getByTestId('outbound')).not.toContainText(
    'Riverbend Example Health Plan',
  );
  await approve(page);
  await expect(
    page.getByRole('heading', { name: 'Your next move.' }),
  ).toBeVisible();
  expect(calls).toBe(1);
});

test('clearing while a document loads cannot restore the old session', async ({
  page,
}) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  let completed!: () => void;
  const delivered = new Promise<void>((resolve) => {
    completed = resolve;
  });
  await page.route('**/samples/insurance-denial.txt', async (route) => {
    await pending;
    await route.fulfill({
      status: 200,
      body: 'SYNTHETIC SAMPLE: old document',
    });
    completed();
  });
  await page.goto('/#new', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Insurance denial/ }).click();
  await expect(page.getByLabel('Paste your document text')).toBeDisabled();
  await page
    .getByRole('button', { name: 'Clear session', exact: true })
    .click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Clear session', exact: true })
    .click();
  release();
  await delivered;
  await page.getByRole('button', { name: 'New Document', exact: true }).click();
  await expect(page.getByLabel('Paste your document text')).toBeEnabled();
  if (page.url().endsWith('#overview'))
    await page
      .getByRole('button', { name: 'New Document', exact: true })
      .click();
  await expect(page.getByLabel('Paste your document text')).toHaveValue('');
  await page
    .getByLabel('Paste your document text')
    .fill('New session document');
  await expect(page.getByLabel('Paste your document text')).toHaveValue(
    'New session document',
  );
});
