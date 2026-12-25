// Written by `dh accept` from .deckhand/sitemap.json on every run: edit the plan, not this file.
// A form's error state is found by data-state="<name>" (state:order.error) or role="alert".
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const plan = JSON.parse(readFileSync(process.env.DH_PLAN, 'utf8'));
const who = { email: process.env.DH_TEST_EMAIL, password: process.env.DH_TEST_PASSWORD };
const path = (v) => String(v || '').replace(/^route:/, '');
const state = (v) => String(v || '').replace(/^state:/, '');

async function open(page, form) {
  if (form.private) {
    test.skip(!who.email || !who.password, 'behind sign-in: set DH_TEST_EMAIL and DH_TEST_PASSWORD (a test account)');
    test.skip(!plan.login, 'behind sign-in: the plan has no page with a login section');
    await page.goto(plan.login);
    await page.waitForLoadState('networkidle');
    await page.locator('input[type=email], input[name=email]').first().fill(who.email);
    await page.locator('input[type=password]').first().fill(who.password);
    await page.locator('input[type=password]').first().press('Enter');
    await page.waitForURL((u) => u.pathname !== plan.login);
  }
  await page.goto(form.route);
  await page.waitForLoadState('networkidle'); // let the page hydrate before typing into it
}

const formOf = (page, form) =>
  page.locator('form').filter({ has: page.locator(`[name="${(form.fields || [])[0]}"]`) }).first();

async function fill(page, form) {
  const box = formOf(page, form);
  for (const name of form.fields || []) {
    const el = box.locator(`[name="${name}"]`).first();
    await expect(el, `the plan's field "${name}" needs an input with name="${name}"`).toBeAttached();
    const [tag, type] = await el.evaluate((n) => [n.tagName.toLowerCase(), (n.getAttribute('type') || '').toLowerCase()]);
    if (tag === 'select') await el.selectOption({ index: 1 });
    else if (type === 'hidden') continue;
    else if (type === 'checkbox' || type === 'radio') await el.check();
    else if (type === 'email' || /e-?mail|courriel/i.test(name)) await el.fill(`deckhand+${Date.now()}@example.com`);
    else if (type === 'password') await el.fill('Deckhand-test-1234!');
    else if (type === 'number') await el.fill('1');
    else if (type === 'date') await el.fill('2030-01-15');
    else if (type === 'time') await el.fill('10:30');
    else if (type === 'datetime-local') await el.fill('2030-01-15T10:30');
    else if (type === 'tel' || /phone|tel/i.test(name)) await el.fill('5145550100');
    else if (type === 'url') await el.fill('https://example.com');
    else await el.fill('Deckhand test');
  }
}

const submit = (page, form) => formOf(page, form).locator('button:not([type=button]):not([type=reset]), input[type=submit]').first().click();

const errorShown = (page, form) => {
  const marked = page.locator(`[data-state="${state(form.error)}"]`);
  return marked.or(page.getByRole('alert').filter({ hasText: /\S/ })).first();
};

for (const form of plan.forms) {
  const id = form.id || form.route;

  test(`${id}: a valid submit reaches success`, async ({ page }) => {
    await open(page, form);
    await fill(page, form);
    await submit(page, form);
    if (String(form.success).startsWith('route:')) {
      await expect(page).toHaveURL((u) => u.pathname.replace(/\/$/, '') === path(form.success).replace(/\/$/, ''));
    } else {
      await expect(page.locator(`[data-state="${state(form.success)}"]`).first()).toBeVisible();
    }
  });

  test(`${id}: an empty submit is refused`, async ({ page }) => {
    await open(page, form);
    const box = formOf(page, form);
    await expect(box).toBeAttached();
    await submit(page, form);
    // refused = the browser holds it (:invalid) or the app shows its error
    await expect
      .poll(async () => (await box.locator(':invalid').count()) > 0 || (await errorShown(page, form).isVisible()), {
        message: 'an empty form went through, or was refused without saying so',
      })
      .toBe(true);
  });

  const api = /^api:(\w+)\s+(\S+)$/.exec(form.submit || '');
  if (!api) continue; // no planned API to break

  test(`${id}: a server failure shows the error state`, async ({ page }) => {
    await open(page, form);
    let hit = false;
    await page.route(
      (u) => u.pathname === api[2],
      (route) => {
        if (route.request().method() !== api[1]) return route.continue();
        hit = true;
        return route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"deckhand test"}' });
      },
    );
    await fill(page, form);
    await submit(page, form);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    test.skip(!hit, `the browser never called ${api[1]} ${api[2]} (a server action?): prove this error in e2e/features/`);
    await expect(errorShown(page, form), `show data-state="${state(form.error)}" when the server fails`).toBeVisible();
  });
}

for (const route of plan.shells) {
  test(`${route}: an anonymous visitor is turned away`, async ({ page }) => {
    await page.goto(route);
    await expect
      .poll(async () => new URL(page.url()).pathname !== route || (await page.locator('input[type=password]').isVisible()))
      .toBe(true);
  });
}
