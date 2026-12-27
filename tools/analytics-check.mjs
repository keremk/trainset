// Check the analytics banner and everything that would be sent to PostHog. Nothing reaches it:
// the check answers those requests itself. Run it on the built site. --shots saves pictures.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { chromium } from 'playwright-core';
import { serveSite } from './site.mjs';

const shots = process.argv.includes('--shots');
if (shots) await mkdir('.local/analytics', { recursive: true });
// Playwright doesn't see what a page sends while it closes, so that goes to this server instead.
const collected = new Map();
const { origin, close } = await serveSite((path, request, response) => {
  if (!path.startsWith('/collect/')) return false;
  const parts = [];
  request.on('data', (part) => parts.push(part));
  request.on('end', () => {
    collected.get(path.slice(9))(Buffer.concat(parts));
    response.writeHead(204).end();
  });
  return true;
});
// Both the app and PostHog ignore automated browsers, so this one hides that it is one.
const options = { channel: 'chrome', headless: true };
const agent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const browser = await chromium.launch({ ...options, args: ['--disable-blink-features=AutomationControlled', '--user-agent=' + agent] });
const failures = [];

function decode(body) {
  if (!body) return [];
  const text = body[0] === 0x1f ? gunzipSync(body).toString() : body.toString();
  const value = JSON.parse(text.startsWith('data=') ? Buffer.from(decodeURIComponent(text.slice(5)), 'base64').toString() : text);
  return Array.isArray(value) ? value : (value.batch ?? [value]);
}
// A new visitor
async function visitor(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options });
  const events = [];
  let requests = 0;
  const receive = (body) => {
    requests++;
    events.push(...decode(body));
  };
  const name = String(collected.size);
  collected.set(name, receive);
  await context.addInitScript((collector) => {
    const send = navigator.sendBeacon;
    navigator.sendBeacon = (url, data) => send.call(navigator, String(url).startsWith('https://eu.i.posthog.com/') ? collector : url, data);
  }, origin + '/collect/' + name);
  await context.route('https://eu.i.posthog.com/**', async (route) => {
    receive(route.request().postDataBuffer());
    await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, json: { status: 1 } });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => failures.push(e.message));
  page.on('console', (m) => m.type() === 'error' && failures.push(m.text()));
  return {
    context, page, events,
    requests: () => requests,
    named: (name) => events.filter((e) => e.event === name),
    async sent(name, count = 1) {
      for (let i = 0; i < 100 && this.named(name).length < count; i++) await page.waitForTimeout(100);
      assert.equal(this.named(name).length, count, `${count} × ${name}, got ${JSON.stringify(events.map((e) => [e.event, e.properties.section]))}`);
      return this.named(name).at(-1).properties;
    },
    open: (query) => page.goto(origin + query),
    ready: () => page.waitForSelector('#boot.ready', { state: 'attached', timeout: 60_000 }),
    keys: () => page.evaluate(() => Object.keys(localStorage).filter((k) => /^(ph_|__ph)|analytics/.test(k)).sort()),
  };
}
const banner = '#analytics-banner';
const loaded = (page) => page.waitForFunction(() => performance.getEntriesByType('resource').some((r) => /\/posthog-/.test(r.name)));

try {
  // No answer: one anonymous page view, sent on leaving, and nothing stored.
  let v = await visitor();
  await v.open('/?utm_source=friend&gclid=secret');
  await v.page.waitForSelector(banner);
  await loaded(v.page);
  await v.page.waitForTimeout(800);
  assert.equal(v.requests(), 0, 'Page views wait for the answer');
  await v.page.click('#open-yard');
  // The page changes in a view transition, a frame after the click.
  await v.page.waitForSelector('#start.yard');
  await v.open('/?layout=bernina&track&cam=1,2');
  await v.sent('$pageview', 2);
  for (const e of v.events) assert.equal(e.event, '$pageview');
  const [home, yard] = v.events.map((e) => e.properties);
  assert.equal(home.section, 'home');
  assert.equal(home.utm_source, 'friend');
  assert.equal(home.$current_url, origin + '/?utm_source=friend');
  assert.equal(yard.section, 'layouts');
  assert.equal(home.surface, 'layoutyard');
  assert.equal(home.$geoip_disable, true);
  assert.ok(home.$cookieless_mode);
  for (const name of ['title', '$browser', '$os', '$screen_width', '$referrer', '$timezone', 'gclid', '$set', '$set_once'])
    assert.ok(!(name in home), name + ' must not be sent before a Yes');
  assert.deepEqual(await v.keys(), [], 'Nothing is stored before an answer');
  assert.ok(await v.page.isVisible(banner), 'The track page asks, too');
  await v.context.close();

  // Yes: the waiting page view is sent once, then the events.
  v = await visitor();
  await v.open('/');
  await v.page.click(banner + ' [data-choice=yes]');
  let props = await v.sent('$pageview');
  assert.equal(props.section, 'home');
  assert.ok(!props.$cookieless_mode, 'A Yes counts with the identifier');
  assert.ok((await v.keys()).some((k) => k.startsWith('ph_')));
  assert.equal(await v.page.locator(banner).count(), 0);
  await v.page.click('.design-new');
  await v.page.fill('#wish', 'My secret garden railway');
  await v.page.click('#connect-app');
  await v.sent('design_opened');
  assert.equal((await v.sent('connect_opened')).app, 'claude');
  await v.open('/?layout=falkenried&view=follow&still');
  await v.ready();
  assert.equal(await v.page.locator(banner).count(), 0, 'One answer is enough');
  props = await v.sent('$pageview', 2);
  assert.deepEqual([props.section, props.layout], ['run', 'falkenried']);
  await v.page.click('#enter-build');
  props = await v.sent('$pageview', 3);
  assert.equal(props.section, 'build');
  await v.page.click('#line [data-kind=Trains]');
  await v.page.click('#row .model[data-entry=timber] > button:first-child');
  props = await v.sent('layout_edited');
  assert.equal(props.layout, 'falkenried');
  assert.ok(!JSON.stringify(v.events).includes('secret garden'), 'A request never leaves the browser');
  assert.ok(v.events.every((e) => !('title' in e.properties)));

  // Change it to No from the help dialog: the identifier goes, and nothing more is sent.
  await v.page.click('#build-help');
  await v.page.click('#build-guide [data-analytics-choice]');
  assert.equal(await v.page.locator('#build-guide ui-dialog-content[data-open]').count(), 0);
  await v.page.waitForTimeout(3500);
  const until = v.events.length;
  await v.page.click(banner + ' [data-choice=no]');
  await v.page.waitForTimeout(300);
  assert.ok(!(await v.keys()).some((k) => k.startsWith('ph_')), 'The identifier is removed');
  await v.open('/?layouts');
  await v.page.waitForTimeout(3500);
  assert.deepEqual(v.events.slice(until).map((e) => e.event), []);
  assert.ok(!(await v.page.evaluate(() => performance.getEntriesByType('resource').some((r) => /\/posthog-/.test(r.name)))));
  await v.context.close();

  // No from the start
  v = await visitor();
  await v.open('/');
  await loaded(v.page);
  await v.page.click(banner + ' [data-choice=no]');
  await v.open('/?layout=montana&parts');
  await v.page.waitForTimeout(3500);
  assert.equal(v.events.length, 0);
  assert.equal(await v.page.locator(banner).count(), 0);
  await v.context.close();

  // The ID and key of someone's own layout stay in the browser, before and after a Yes.
  v = await visitor();
  const [id, key] = ['fjord-railway-1234', 'k3yk3yk3yk3yk3yk3yk3y'];
  // The connector isn't part of this server, so its address fails here.
  await v.page.routeWebSocket(/connect/, () => {});
  await v.open(`/#draft=${id}.${key}`);
  await v.page.waitForSelector('#waiting');
  await loaded(v.page);
  await v.page.click(banner + ' [data-choice=yes]');
  props = await v.sent('$pageview');
  assert.deepEqual([props.section, props.layout], ['waiting', 'own']);
  await v.open('/?privacy');
  await v.sent('$pageview', 2);
  assert.ok(v.events.length > 2);
  for (const secret of [id, key]) assert.ok(!JSON.stringify(v.events).includes(secret), 'A private link was sent');
  assert.equal(await v.page.textContent('#privacy h2'), 'Privacy notice');
  await v.page.click('#privacy [data-analytics-choice]');
  await v.page.waitForSelector(banner);
  await v.context.close();

  // One answer closes the banner in every open tab.
  v = await visitor();
  await v.open('/');
  const other = await v.context.newPage();
  await other.goto(origin + '/?privacy');
  await other.click(banner + ' [data-choice=no]');
  await v.page.waitForSelector(banner, { state: 'detached' });
  await v.context.close();

  // Automated browsers, such as the other checks, are left out.
  const automated = await chromium.launch(options);
  const plain = await automated.newPage();
  await plain.goto(origin);
  await plain.waitForSelector('#start');
  assert.equal(await plain.locator(banner).count(), 0);
  await automated.close();

  // The banner fits, and the main controls stay free.
  for (const [size, viewport] of Object.entries({
    wide: { width: 1360, height: 850 }, phone: { width: 390, height: 714 }, side: { width: 844, height: 292 },
  }))
    for (const [name, query, main] of [
      ['start', '/', '[data-coach=lapland] .go .main'],
      ['run', '/?layout=lapland&view=follow&still', '#play'],
      ['build', '/?layout=falkenried&build', '#row .model > button:first-child'],
      ['track', '/?layout=bernina&track', '#play'],
      ['parts', '/?layout=montana&parts', '#to-track'],
      ['privacy', '/?privacy'],
    ]) {
      const w = await visitor({ viewport });
      await w.open(query);
      if (/run|build/.test(name)) await w.ready();
      await w.page.waitForSelector(banner);
      await w.page.waitForTimeout(900);
      const [box, scrolls] = await w.page.evaluate((q) => {
        const el = document.querySelector(q), { left, top, right, bottom } = el.getBoundingClientRect();
        return [{ left, top, right, bottom }, el.scrollHeight > el.clientHeight + 1];
      }, banner);
      assert.ok(box.left >= 0 && box.top >= 0 && box.right <= viewport.width && box.bottom <= viewport.height, `${size} ${name}`);
      if (size !== 'side') assert.ok(!scrolls, `${size} ${name}: the banner should fit without scrolling`);
      if (main && size !== 'side') {
        const free = await w.page.evaluate((q) => {
          const el = document.querySelector(q), r = el.getBoundingClientRect();
          return !r.width || el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        }, main);
        assert.ok(free, `${size} ${name}: the banner covers ${main}`);
      }
      if (shots) await w.page.screenshot({ path: `.local/analytics/${size}-${name}.png` });
      await w.context.close();
    }
  assert.deepEqual(failures, []);
  console.log('The banner, the consent states, the events and their contents are as described in docs/analytics.md.');
} finally {
  await browser.close();
  close();
}
