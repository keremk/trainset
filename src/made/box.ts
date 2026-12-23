// Run scenery files in the box and get plain data back.
import type { Order, Outcome } from '../box/wire.ts';

const patience = 40_000;

const slow = 'The scenery took longer than ' + patience / 1000 + ' seconds. Look for an endless loop, or build less.';

export async function build(order: Order): Promise<Outcome> {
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
    hear: ((e: MessageEvent) => void) | undefined;
  try {
    return await new Promise<Outcome>((done) => {
      const fail = (error: string) => done({ error, notes: [] });
      hear = (e) => {
        if (e.source === frame.contentWindow && typeof e.data?.failed === 'string') fail(e.data.failed.slice(0, 500));
      };
      addEventListener('message', hear);
      channel.port1.onmessage = (e) => done(e.data as Outcome);
      // The page itself may not load either.
      timer = window.setTimeout(() => fail('The workshop for scenery did not open. Reload the page.'), patience);
      frame.onload = () => {
        clearTimeout(timer);
        timer = window.setTimeout(() => fail(slow), patience);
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
