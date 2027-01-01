// The picture that a layout shows while it loads is gone, and its header is there. Builds from before
// 2027, which some checks compare with, only faded that picture out.
export const opened = (page, timeout = 60_000) =>
  page.waitForFunction(
    () => {
      const boot = document.getElementById('boot');
      return boot ? getComputedStyle(boot).opacity === '0' : !!document.getElementById('top');
    },
    null,
    { timeout },
  );
// UI SDK controls, operated the way a person does it.
export const controls = (page) => ({
  // Each slider keeps a native range input inside its thumb.
  slide: (id, value) => page.fill(id + ' input', String(value)),
  value: (id) => page.locator(id).evaluate((element) => String(element.value)),
  async choose(id, option) {
    await page.locator(id + ' button').click();
    await page.locator(id).getByRole('option', { name: option, exact: true }).click();
    await page.waitForSelector(id + ' ui-select-content', { state: 'hidden' });
  },
  async fromMenu(opener, item, tap = false) {
    const press = (target) => (tap ? target.tap() : target.click());
    await press(page.locator(opener));
    const items = page.locator('ui-menu-content[data-open] [role^=menuitem]');
    await press(items.filter({ hasText: item }));
  },
});

// Go to Play, Build or Plan, and wait for the short fade
export async function goTo(page, mode, tap = false) {
  const button = page.locator('#mode-' + mode);
  await (tap ? button.tap() : button.click());
  await page.waitForSelector({ play: '#desk .transport', build: '#workshop #line', plan: '#plan' }[mode], { state: 'visible' });
}

// From the menu beside the layout's name. It asks first.
export async function restoreLayout(page) {
  await controls(page).fromMenu('#top .layout-name', 'Restore starting layout');
  await page.locator('#restore-now').click();
  await page.waitForSelector('#start-over ui-dialog-content', { state: 'hidden' });
}

// What is in the View menu of the header
export async function openView(page) {
  await page.locator('#open-view').click();
  await page.waitForSelector('#view-menu ui-popover-content', { state: 'visible' });
}
export async function closeView(page) {
  await page.keyboard.press('Escape');
  await page.waitForSelector('#view-menu ui-popover-content', { state: 'hidden' });
}
export async function setView(page, ...buttons) {
  await openView(page);
  for (const button of buttons) await page.locator(button).click();
  await closeView(page);
}

// The models of the layout stand in front of its table, each kind on its own. This shows the right kind.
export async function inFront(page, id) {
  const model = page.locator('#row .model[data-entry="' + id + '"] > button').first();
  for (const kind of ['', 'Trains', 'Buildings', 'People']) {
    if (kind) await page.locator('#line [data-kind=' + kind + ']').click();
    if (await model.count()) return model;
  }
  throw new Error('Not in front of the layout: ' + id);
}
export const say = (page) => page.locator('#say').innerText();
// A model in the hand goes to ground where it has room. Looks for such a place from the middle of the
// view outwards, as a person's eye does, and leaves the pointer there.
export async function overOpenGround(page, { x = 0.5, y = 0.45 } = {}) {
  const box = await page.locator('#board-window').boundingBox();
  const spots = [];
  for (let i = 0; i <= 24; i++) for (let k = 0; k <= 14; k++) spots.push([0.04 + (i / 24) * 0.92, 0.08 + (k / 14) * 0.72]);
  spots.sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y));
  for (const [u, v] of spots) {
    const at = { x: Math.round(box.x + u * box.width), y: Math.round(box.y + v * box.height) };
    await page.mouse.move(at.x, at.y);
    // Beside the table it's a picture at the pointer. Without room it's red, and so is the cursor.
    if (await page.evaluate(() => !document.querySelector('body > .ghost:not(.model)').childElementCount && !document.querySelector('#railway').classList.contains('blocked'))) return at;
  }
  throw new Error('No open ground in view');
}
// Points at the table until the name of this model shows, the way a person looks for it, and clicks it.
export async function onTable(page, name) {
  const box = await page.locator('#board-window').boundingBox();
  // A rough look first, then between the places that were tried
  for (const [u, v] of [[0.5, 0.5], [0, 0], [0.5, 0], [0, 0.5], [0.25, 0.25], [0.75, 0.75], [0.25, 0.75], [0.75, 0.25]])
    for (let k = 0; k < 14; k++)
      for (let i = 0; i < 30; i++) {
        const [x, y] = [box.x + ((i + u) / 30) * box.width, box.y + (0.14 + (k + v) * 0.04) * box.height];
        await page.mouse.move(x, y);
        const label = await page.evaluate(async () => {
          for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
          const label = document.querySelector('#label');
          return label.hidden ? '' : label.textContent;
        });
        if (label !== name) continue;
        await page.mouse.click(x, y);
        if ((await page.isVisible('#tag')) && (await page.textContent('#tag b')) === name) return { x, y };
        // Something in front of it was closer to the pointer.
        await page.keyboard.press('Escape');
      }
  throw new Error(name + ' can’t be chosen on the table');
}
// The foot of the piece whose tag is up
export async function chosenPiece(page) {
  const handle = await page.locator('#rotation-handle').boundingBox(),
    tag = await page.locator('#tag').boundingBox();
  const x = tag.x + tag.width / 2;
  // A small one is beside its round handle, which turns it.
  const free = x < handle.x - 4 || x > handle.x + handle.width + 4;
  return { x: free ? x : handle.x - 5, y: Math.min(tag.y + tag.height + 58, handle.y + handle.height / 2) };
}
export const act = (page, name) => page.locator('#tag').getByRole('button', { name, exact: true });

// Room taken by the camera cutout of a phone lying on its side.
export async function cutout(page, side) {
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: side, right: side } });
}

// Waits until a coach of the start page is in view and has stopped. Playwright scrolls a target that
// still moves, and the row ends up elsewhere. The condition can't be async: only its first answer counts.
export const coachAtRest = (page, id) =>
  page.waitForFunction((id) => {
    const { left, right } = document.querySelector('[data-coach=' + id + ']').getBoundingClientRect(),
      now = performance.now();
    if (window.coachAt?.left !== left) window.coachAt = { left, since: now };
    return left > -2 && right < innerWidth + 2 && now - window.coachAt.since > 120;
  }, id);

// In the page: every picture in view has loaded. The rest of a long row waits until it's scrolled to.
export const pictured = (root) =>
  [...document.querySelectorAll(root + ' img')].every((i) => {
    if (!i.getClientRects().length || (i.complete && i.naturalWidth)) return true;
    const box = i.getBoundingClientRect();
    for (let o = i.parentElement; o; o = o.parentElement) {
      if (o !== document.documentElement && getComputedStyle(o).overflow === 'visible') continue;
      const clip = o === document.documentElement ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight } : o.getBoundingClientRect();
      if (box.bottom <= clip.top || box.top >= clip.bottom || box.right <= clip.left || box.left >= clip.right) return true;
    }
    return false;
  });

// What the owner's own copy holds. A starter stays as it is, so there is nothing to see until the first
// change makes a copy, and the page goes on under its name.
export const savedLayout = (page) =>
  page.evaluate(() => {
    const id = new URLSearchParams(location.search).get('layout');
    return id?.startsWith('copy-') ? JSON.parse(localStorage.getItem('layoutyard.project.' + id)) : null;
  });
export const ownKey = (page) => page.evaluate(() => 'layoutyard.project.' + new URLSearchParams(location.search).get('layout'));
// The finishes that the owner saved, for all layouts
export const savedPaint = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('layoutyard.creations.v1'))?.items ?? []);
// Another engine for the train in front: one goes off, and the next one takes its place.
export async function swapEngine(page, id, tap = false) {
  const press = (target) => (tap ? target.tap() : target.click());
  const model = await inFront(page, id);
  const first = await page.locator('#coupled .car').evaluateAll((all) => all.sort((a, b) => b.style.zIndex - a.style.zIndex)[0].dataset.car);
  const engine = page.locator('#coupled .car[data-car="' + first + '"]');
  if ((await engine.getAttribute('aria-pressed')) !== 'true') await press(engine);
  await press(act(page, 'Take off'));
  await press(model);
}
