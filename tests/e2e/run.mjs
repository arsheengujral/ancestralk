/**
 * End-to-end tests for the Family Connect demo, driven with Playwright against
 * a running server:  npm run build && npx next start -p 3100 &  then
 *   BASE_URL=http://localhost:3100 npm run test:e2e
 * Exits non-zero on the first failure. Prints one line per check.
 */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL ?? 'http://localhost:3100';
const results = [];
let failed = 0;

async function check(name, fn) {
  try { await fn(); results.push(`PASS ${name}`); console.log(`PASS ${name}`); }
  catch (e) { failed++; console.log(`FAIL ${name}\n     ${String(e?.message ?? e).split('\n')[0]}`); }
}
const expectVisible = async (loc, msg) => { await loc.first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => { throw new Error(msg); }); };
const expectGone = async (loc, msg) => { await loc.first().waitFor({ state: 'detached', timeout: 8000 }).catch(() => { throw new Error(msg); }); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(String(e)));
page.on('dialog', (d) => d.accept());
const go = (p) => page.goto(BASE + p, { waitUntil: 'load' });
const stamp = Date.now().toString(36);
const POST = `E2E hello ${stamp}`;
const post = () => page.locator('[data-testid="post"]', { hasText: POST });

await check('outside demo mode, /feed explains it is not connected (no fake data)', async () => {
  await go('/feed');
  await expectVisible(page.getByRole('heading', { name: 'Family Connect is in early access' }), 'gate heading missing');
  if (await page.locator('[data-testid="post"]').count()) throw new Error('posts shown without demo mode');
});

await check('entering the demo shows the Sharma family feed', async () => {
  await page.getByRole('button', { name: 'Explore the Sharma family demo' }).click();
  await expectVisible(page.getByRole('heading', { name: /, Arjun$/ }), 'greeting missing');
  await expectVisible(page.getByText('Fictional Sharma family'), 'demo label missing');
  await expectVisible(page.locator('[data-testid="post"]', { hasText: 'Family reunion in Lucknow' }), 'seed post missing');
});

await check('create a post', async () => {
  await page.getByTestId('open-composer').click();
  await page.locator('#composer-body').fill(POST);
  await page.getByTestId('submit-post').click();
  await expectVisible(post(), 'new post not in feed');
});

await check('post persists after reload', async () => {
  await page.reload({ waitUntil: 'load' });
  await expectVisible(post(), 'post lost on reload');
});

await check('react and comment on the post', async () => {
  await post().getByRole('button', { name: 'React' }).click();
  await post().getByRole('button', { name: 'So proud' }).click();
  await expectVisible(post().getByRole('button', { name: /So proud/ }), 'reaction not applied');
  await post().getByRole('button', { name: 'Comment', exact: true }).click();
  await post().getByPlaceholder('Write something kind…').fill('E2E comment');
  await post().getByRole('button', { name: 'Post comment' }).click();
  await expectVisible(post().getByText('E2E comment'), 'comment missing');
});

await check('edit the post', async () => {
  await post().getByRole('button', { name: 'Post options' }).click();
  await page.getByRole('menuitem', { name: 'Edit post' }).click();
  await post().locator('textarea').fill(`${POST} (edited)`);
  await post().getByRole('button', { name: 'Save changes' }).click();
  await expectVisible(page.getByText(`${POST} (edited)`), 'edit not saved');
  await expectVisible(post().getByText('edited', { exact: false }), 'edited marker missing');
});

await check('save a post and find it under Saved', async () => {
  await post().getByRole('button', { name: 'Save' }).click();
  await page.getByRole('tab', { name: /Saved/ }).click();
  await expectVisible(post(), 'saved post not in Saved');
  await page.getByRole('tab', { name: 'Everything' }).click();
});

await check('selected-people audience: post is labelled and stored', async () => {
  await page.getByTestId('open-composer').click();
  await page.locator('#composer-body').fill(`Private ${stamp}`);
  const sel = page.locator('form[aria-label="Create a post"] select').first();
  await sel.selectOption('only_me');
  await page.getByTestId('submit-post').click();
  await expectVisible(page.locator('[data-testid="post"]', { hasText: `Private ${stamp}` }).getByText('Only me'), 'only-me label missing');
});

await check('block an author hides their posts; unblock in Profile restores them', async () => {
  const reunion = page.locator('[data-testid="post"]', { hasText: 'Family reunion in Lucknow' });
  await reunion.getByRole('button', { name: 'Post options' }).click();
  await page.getByRole('menuitem', { name: 'Block Vikram' }).click();
  await expectGone(reunion, 'blocked author still visible');
  await go('/me');
  await page.getByRole('button', { name: 'Unblock' }).click();
  await go('/feed');
  await expectVisible(page.locator('[data-testid="post"]', { hasText: 'Family reunion in Lucknow' }), 'post not restored after unblock');
});

await check('report a post requires a reason and confirms', async () => {
  const p = page.locator('[data-testid="post"]', { hasText: 'Family reunion in Lucknow' });
  await p.getByRole('button', { name: 'Post options' }).click();
  await page.getByRole('menuitem', { name: 'Report' }).click();
  await page.getByRole('button', { name: 'Send report' }).click();
  await expectVisible(page.getByRole('dialog').getByRole('alert'), 'empty report accepted');
  await page.getByRole('dialog').locator('textarea').fill('E2E test report');
  await page.getByRole('button', { name: 'Send report' }).click();
  await expectVisible(page.getByText('your family admins will review it'), 'no confirmation');
});

await check('messages: open a chat, send, persist, delete', async () => {
  await go('/messages');
  await page.getByRole('button', { name: /Priya/ }).first().click();
  await page.getByLabel('Message', { exact: true }).fill(`E2E msg ${stamp}`);
  await page.getByRole('button', { name: 'Send' }).click();
  await expectVisible(page.getByText(`E2E msg ${stamp}`), 'message not shown');
  await page.reload({ waitUntil: 'load' });
  await expectVisible(page.locator('.msg-body').getByText(`E2E msg ${stamp}`), 'message lost on reload');
  await page.locator('.msg-bubble.mine', { hasText: `E2E msg ${stamp}` }).getByRole('button', { name: 'Delete' }).click();
  await expectVisible(page.getByText('This message was deleted.'), 'delete tombstone missing');
});

await check('messages: create a group chat', async () => {
  await page.getByRole('button', { name: 'New' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel(/Rohan/).check();
  await dlg.getByLabel(/Priya/).check();
  await dlg.getByLabel('Group name').fill(`E2E group ${stamp}`);
  await dlg.getByRole('button', { name: 'Create group' }).click();
  await expectVisible(page.locator('.msg-thread-head').getByText(`E2E group ${stamp}`), 'group not opened');
});

await check('messaging is not described as end-to-end encrypted', async () => {
  await expectVisible(page.getByText('not end-to-end encrypted'), 'missing honest encryption note');
});

await check('family: how are we related shows Mama for Anil', async () => {
  await go('/family?tab=relate');
  await expectVisible(page.getByText('Mama', { exact: true }), 'kinship term missing');
});

await check('family: tree selects a person and shows the relation', async () => {
  await go('/family');
  await page.locator('[data-node][aria-label^="Rohan"]').click();
  await expectVisible(page.getByText('Chachera Bhai').first(), 'relation card missing');
});

await check('family directory search filters people', async () => {
  await go('/family?tab=directory');
  await page.getByLabel('Find someone').fill('London');
  await expectVisible(page.locator('.app-person', { hasText: 'Priya' }), 'Priya not found');
  if ((await page.locator('.app-person').count()) !== 1) throw new Error('filter returned extra people');
});

await check('profile page opens and links to messaging', async () => {
  await go('/family/kamala');
  await expectVisible(page.getByRole('heading', { name: 'Kamala Devi Sharma' }), 'profile heading missing');
  await page.getByRole('button', { name: /Message Dadi/ }).click();
  await page.waitForURL(/\/messages\?c=/);
});

await check('global search finds a voice-note transcript', async () => {
  await go('/search?q=achaar');
  await expectVisible(page.getByText(/result/), 'no result count');
  await expectVisible(page.locator('.app-person', { hasText: 'Aam ka achaar' }), 'achaar post not found');
});

await check('display preference persists (larger text)', async () => {
  await go('/me');
  await page.getByLabel(/Larger text/).check();
  await page.reload({ waitUntil: 'load' });
  const t = await page.locator('.ui-app').first().getAttribute('data-text');
  if (t !== 'large') throw new Error(`data-text is ${t}`);
  await page.getByLabel(/Larger text/).uncheck();
});

await check('older pages use the shared app shell with no print or Western sample content', async () => {
  const before = pageErrors.length;
  for (const r of ['/begin', '/album', '/book', '/future', '/settings', '/business', '/values', '/ask', '/collaborate', '/archive']) {
    await go(r);
    await expectVisible(page.locator('aside.sh-rail, nav.sh-bar'), `${r}: app shell missing`);
    const text = await page.locator('body').innerText();
    for (const bad of ['Ellis', 'Hardcover', 'hardcover', 'Ships worldwide', 'in print', '$60']) {
      if (text.includes(bad)) throw new Error(`${r} still shows “${bad}”`);
    }
  }
  if (pageErrors.length > before) throw new Error(pageErrors.slice(before).join(' | '));
});

await check('reset demo removes demo changes', async () => {
  await go('/feed');
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await page.getByRole('button', { name: 'Yes, reset' }).click();
  await expectGone(post(), 'post survived reset');
});

await check('mobile: bottom navigation with five destinations', async () => {
  const m = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mp = await m.newPage();
  await mp.goto(BASE + '/feed', { waitUntil: 'load' });
  await mp.getByRole('button', { name: 'Explore the Sharma family demo' }).click();
  const bar = mp.locator('nav.sh-bar');
  await expectVisible(bar, 'bottom bar missing');
  for (const l of ['Home', 'Family', 'Create', 'Messages', 'Profile']) await expectVisible(bar.getByText(l, { exact: true }), `${l} missing`);
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) throw new Error('horizontal overflow on mobile');
  await m.close();
});

await check('exit demo returns to the gate', async () => {
  await go('/feed');
  await page.getByRole('button', { name: 'Exit demo' }).click();
  await page.waitForURL(BASE + '/');
  await go('/feed');
  await expectVisible(page.getByRole('heading', { name: 'Family Connect is in early access' }), 'still in demo after exit');
});

await check('public homepage: tagline, honest pricing, no page errors', async () => {
  const before = pageErrors.length;
  await go('/');
  await expectVisible(page.getByRole('heading', { name: 'No one in your family should ever be forgotten.' }), 'tagline missing');
  await expectVisible(page.getByText('₹1,999'), 'Family plan price missing');
  await expectVisible(page.getByText(/indicative/), 'indicative price note missing');
  await go('/preview');
  await page.waitForURL(BASE + '/');
  if (pageErrors.length > before) throw new Error(pageErrors.slice(before).join(' | '));
});

await check('no uncaught page errors during the run', async () => {
  if (pageErrors.length) throw new Error(pageErrors.join(' | '));
});

await browser.close();
console.log(`\n${results.length} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
