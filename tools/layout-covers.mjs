// Regenerate the layout menu from the built railway, with a fresh browser
// profile so local edits and saved consists never enter the catalog artwork.
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { projects } from '../src/railway/projects.ts';

const dir = 'src/interface/covers';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 858, height: 418 } });
  const base = pathToFileURL('dist/falkenried.html');
  for (const id of Object.keys(projects)) {
    await page.goto(
      base.href + '?layout=' + id + '&view=follow&still&clean' + (id === 'falkenried' ? '&s=36.5' : ''),
    );
    await page.waitForFunction(
      () =>
        document.querySelector('#railway')?.dataset.settled &&
        getComputedStyle(document.getElementById('boot')).opacity === '0',
    );
    const image = await page.screenshot({ path: dir + '/' + id + '.jpg', type: 'jpeg', quality: 78 });
    console.log(id, Math.round(image.byteLength / 1024) + ' KiB');
  }
} finally {
  await browser.close();
}
