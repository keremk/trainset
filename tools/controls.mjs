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

// Room taken by the camera cutout of a phone lying on its side.
export async function cutout(page, side) {
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: side, right: side } });
}
