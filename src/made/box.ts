// Run scenery files in the box and get plain data back.
import type { Order, Outcome } from '../box/wire.ts';

// Only an endless loop should run out of time. Behind other windows the browser runs the box on the
// slow cores, where a build takes three to eight times as long, and that is no mistake in the
// scenery. The box measures its own speed before and after, to tell one from the other. An app can
// also freeze a page that nobody sees. Then nothing starts until the page is in view.
const patience = 120_000,
  most = 240_000;
// Milliseconds at full speed, for code that has just been loaded and for code that is warm
const cold = 60,
  warm = 30;

export async function build(order: Order, limit = patience): Promise<Outcome> {
  const { code, page } = await import('virtual:box');
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.title = 'Scenery workshop';
  // Its own origin: no access to this page, its storage or its cookies
  frame.setAttribute('sandbox', 'allow-scripts');
  if (page) frame.srcdoc = page;
  else frame.src = new URL('box.html', document.baseURI).href;
  const channel = new MessageChannel();
  let timer = 0,
    slower = 0,
    hear: ((e: MessageEvent) => void) | undefined;
  try {
    return await new Promise<Outcome>((done) => {
      const fail = (error: string) => done({ error, notes: [] });
      hear = (e) => {
        if (e.source === frame.contentWindow && typeof e.data?.failed === 'string') fail(e.data.failed.slice(0, 500));
      };
      addEventListener('message', hear);
      const wait = (time: number) => {
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          // The owner may have gone to another window since.
          if (document.hidden && time < most) wait(most);
          else if (!slower) fail('The scenery could not start, because the browser has paused this page. Keep it in view and reload it.');
          else fail('The scenery took longer than ' + Math.round(time / 1000) + ' seconds. Look for an endless loop, or build less.');
        }, time);
      };
      channel.port1.onmessage = ({ data }) => {
        if (typeof data?.pace !== 'number') {
          if (data?.pack) slower = Math.max(slower, data.pack.report?.pace / warm || 0);
          return done(slower > 1.8 ? { ...(data as Outcome), slower } : (data as Outcome));
        }
        // Only the first one counts. It comes before any scenery code runs.
        if (slower) return;
        slower = Math.max(1, data.pace / cold || 1);
        wait(Math.min(most, limit * slower));
      };
      // The page itself may not load either.
      timer = window.setTimeout(() => fail('The workshop for scenery did not open. Reload the page.'), 40_000);
      frame.onload = () => {
        wait(most);
        frame.contentWindow!.postMessage({ code, order }, '*', [channel.port2]);
      };
      document.body.append(frame);
    });
  } finally {
    clearTimeout(timer);
    if (hear) removeEventListener('message', hear);
    channel.port1.close();
    // Removing the page also stops its worker.
    frame.remove();
  }
}
