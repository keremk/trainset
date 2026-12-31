// What to buy for a track: every piece with its article number, the cheapest packs, and what
// the budget leaves out.
import '@ui-sdk/web/menu';
import { brand, connectBrand, layoutUrl } from '../interface/layouts.ts';
import { euro } from '../project/facts.ts';
import { plain, type Draft } from '../project/draft.ts';
import { catalog, type VehicleId } from '../railway/catalog.ts';
import type { OpenProject } from '../railway/projects.ts';
import { plan } from '../track/drawing.ts';
import type { Network } from '../track/network.ts';
import { curves, straights, turntable } from '../track/parts.ts';
import { control, pieceName, priced, productPage, shopping, type Item } from '../track/shopping.ts';
import { privacyLinks, track as count } from '../analytics/analytics.ts';

const link = (article: number, text: string | number = article) =>
  `<a href="${productPage(article)}" target="_blank" rel="noopener">${text}</a>`;
const when = new Date(priced.date + 'T12:00').toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const packs = (item: Item) =>
  [
    ...(item.included ? [`${item.included} come with the turntable`] : []),
    ...item.buy.map((o) => `${o.packs} × ${link(o.article)}${o.pieces > 1 ? ` <span>pack of ${o.pieces}</span>` : ''}`),
  ].join('<br>');

// Every piece to the same scale
function shape(sku: number) {
  const scale = 0.115;
  if (sku === turntable.sku) return `<svg viewBox="0 0 46 20"><circle cx="23" cy="10" r="9" fill="none" stroke="currentColor"/><path d="M14 10h18"/></svg>`;
  if (straights[sku]) {
    const w = straights[sku] * scale;
    return `<svg viewBox="0 0 46 20"><path d="M${23 - w / 2} 10h${w}"/></svg>`;
  }
  if (curves[sku]) {
    const [radius, degrees] = curves[sku],
      r = radius * scale,
      a = (degrees * Math.PI) / 360;
    const x = r * Math.sin(a),
      y = r * (1 - Math.cos(a));
    return `<svg viewBox="0 0 46 20"><path d="M${23 - x} ${10 + y / 2}a${r} ${r} 0 0 1 ${2 * x} 0"/></svg>`;
  }
  const left = sku % 2 ? -1 : 1;
  return `<svg viewBox="0 0 46 20"><path d="M12 ${10 - 3 * left}h22M12 ${10 - 3 * left}q12 0 21 ${8 * left}"/></svg>`;
}

export function parts(project: OpenProject, draft?: Draft) {
  document.title = project.title + ' parts and budget — Layout Yard';
  const track = project.line.single ? undefined : (project.line as Network);
  const list = track && shopping(track);
  const root = document.createElement('div');
  root.id = 'parts';
  document.body.innerHTML = '';
  document.body.append(root);
  const suggestions = draft?.setting.suggestions ?? project.suggestions ?? [];
  const who = draft?.by ?? 'your AI app';

  // Big packs for a few pieces cost the most for the least track.
  const wasteful = (list?.items ?? [])
    .filter((i) => i.spare > 3 && i.cost > 20)
    .map((i) => ({ ...i, waste: i.cost * (i.spare / (i.need + i.spare)) }))
    .sort((a, b) => b.waste - a.waste)
    .slice(0, 3);
  const spare = wasteful.reduce((sum, i) => sum + i.waste, 0);
  const names = wasteful.map((i) => i.sku).join(', ').replace(/, (\d+)$/, ' and $1');

  // The layout's own models are only known once the scenery runs. Their files say the name.
  const nameOf = (id: string) => {
    if (Object.hasOwn(catalog, id)) return catalog[id as VehicleId].name;
    const file = id.slice(5),
      said = /\bname:\s*(['"`])(.{1,40}?)\1/.exec(draft?.files[`models/${file}.js`]?.text ?? '')?.[2];
    return plain(said ?? file.replaceAll('-', ' '));
  };
  const named = new Map<string, number>();
  for (const name of project.service.map(nameOf)) named.set(name, (named.get(name) ?? 0) + 1);
  const ideas = (kinds: string[]) =>
    suggestions
      .filter((s) => kinds.includes(s.kind))
      .map(
        (s) =>
          `<li><b>${s.name}</b><span>${s.note ?? ''}</span><em>${
            /^\d{4,6}$/.test(s.article ?? '')
              ? `Suggested: ${link(Number(s.article), 'Märklin ' + s.article)}. Check the number and price before you order.`
              : 'In the app only. No product or price is known.'
          }</em></li>`,
      );
  const own = [...named].map(
    ([name, count]) =>
      `<li><b>${count > 1 ? count + ' × ' : ''}${name}</b><span>In this layout’s train</span><em>In the app only. No product or price is known.</em></li>`,
  );
  const trains = ideas(['train']);
  const things = ideas(['building', 'people', 'scenery']);
  const row = (item: Item) =>
    `<tr tabindex="0" data-sku="${item.sku}"><td>${link(item.sku)}</td><td class="shape">${shape(item.sku)}</td><td>${item.name}</td><td>${item.need}</td><td>${packs(item)}</td><td>${euro(item.cost)}</td></tr>`;
  const extras = list
    ? [list.motors, list.decoders].filter((i) => i.need).map((i) => row(i).replace(/<td class="shape">.*?<\/td>/, '<td></td>'))
    : [];
  const controls = control.map(
    (c) =>
      `<tr><td>${link(c.article)}</td><td></td><td>${c.name}<small>${c.note}</small></td><td>1</td><td>1 × ${link(c.article)}</td><td>${euro(c.price)}</td></tr>`,
  );
  const table = (rows: string[], label: string) =>
    `<table aria-label="${label}"><thead><tr><th>Number</th><th></th><th>Piece</th><th>Need</th><th>Buy</th><th>Price</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  const controlSum = control.reduce((sum, c) => sum + c.price, 0);

  const tabs = [
    track && { id: 'track', name: 'Track', count: list!.pieces, body: table(list!.items.map(row), 'Track pieces') },
    {
      id: 'trains',
      name: 'Trains',
      count: trains.length || named.size,
      body: `<ul class="things">${(trains.length ? trains : own).join('')}</ul>`,
    },
    things.length && {
      id: 'buildings',
      name: 'Buildings and scenery',
      count: things.length,
      body: `<ul class="things">${things.join('')}</ul>`,
    },
    {
      id: 'control',
      name: 'Power and control',
      count: 0,
      body: `<h3>Drive the trains</h3><p>One way to run a digital layout, ${euro(controlSum)} in all. A starter set can replace these.</p>${table(controls, 'Power and control')}
        ${extras.length ? `<h3>Switch turnouts from the controller</h3><p>Every C Track turnout also works by hand. A motor and a decoder for each let the controller switch it.</p>${table(extras, 'Turnout motors and decoders')}` : ''}`,
    },
  ].filter((t) => !!t);

  root.innerHTML = `<header class="bar">
      <div class="plate">${brand(project.id, 'parts')}</div>
      <div class="bar-tools"><button type="button" id="to-track">Track plan</button><button type="button" id="copy-list">Copy list</button><button type="button" id="print-list">Print</button></div>
    </header>
    <main>
      <section class="sum">
        <div><h2>Parts and budget</h2><p>Märklin C Track, H0. List prices in Germany on ${when}. Shops may charge less.</p></div>
        ${track ? plan(track) : ''}
        ${
          list
            ? `<div class="total"><p>Track, cheapest packs</p><strong>${euro(list.cost)}</strong><span>The ${list.pieces} pieces alone ${euro(list.exact)}</span></div>`
            : '<p>This track is a freely drawn curve. It has no parts list.</p>'
        }
        ${
          wasteful.length
            ? `<div class="hint"><p>${names} ${wasteful.length > 1 ? 'come' : 'comes'} only in packs much larger than you need. The spare pieces cost about ${euro(spare)}.</p>${
                draft ? `<button type="button" id="avoid" class="main">Copy a request to avoid them</button>` : ''
              }<p id="avoid-reply" role="status"></p></div>`
            : ''
        }
        <p class="missing">Not counted: supports for raised track, wires, the table${things.length ? ', and items without a price' : ''}.</p>
        ${track?.turntables.length ? '<p class="missing">The turntable needs a digital controller. Its tracks get their power from wires of their own.</p>' : ''}
        ${privacyLinks()}
      </section>
      <section class="lists">
        <div class="segments" role="group" aria-label="Lists">${tabs
          .map((t, i) => `<button type="button" data-tab="${t.id}" aria-pressed="${!i}">${t.name}${t.count ? ` <span>${t.count}</span>` : ''}</button>`)
          .join('')}</div>
        ${tabs.map((t, i) => `<div data-list="${t.id}"${i ? ' hidden' : ''}>${t.body}</div>`).join('')}
      </section>
    </main>`;

  connectBrand(root, project.id, 'parts', (url) => location.assign(url));
  const $ = <E extends HTMLElement>(q: string) => root.querySelector<E>(q)!;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-tab]')];
  for (const button of buttons)
    button.onclick = () => {
      for (const b of buttons) b.setAttribute('aria-pressed', String(b === button));
      for (const el of root.querySelectorAll<HTMLElement>('[data-list]'))
        el.hidden = el.dataset.list !== button.dataset.tab;
    };
  // Point at a row to find its pieces on the plan.
  const mark = (sku?: string) => {
    for (const g of root.querySelectorAll<SVGGElement>('.plan g'))
      g.classList.toggle('on', !!sku && g.dataset.sku === sku);
  };
  for (const tr of root.querySelectorAll<HTMLElement>('tr[data-sku]')) {
    tr.onpointerenter = tr.onfocus = () => mark(tr.dataset.sku);
    tr.onpointerleave = tr.onblur = () => mark();
  }
  $('#to-track').onclick = () => location.assign(layoutUrl(project.id, 'track'));
  $('#print-list').onclick = () => {
    count('parts_list_used', { how: 'printed' });
    window.print();
  };
  const copy = $<HTMLButtonElement>('#copy-list');
  copy.onclick = async () => {
    const lines = list
      ? list.items.flatMap((i) => i.buy.map((o) => [o.article, pieceName(i.sku), o.packs + (o.pieces > 1 ? ' packs of ' + o.pieces : ''), euro(o.packs * o.price)]))
      : [];
    const text = [
      `${project.title}: Märklin C Track`,
      ...lines.map((l) => l.join('\t')),
      ...(list ? [`Total\t\t\t${euro(list.cost)}`] : []),
      `List prices from ${priced.source}, ${when}`,
    ].join('\n');
    const done = await navigator.clipboard.writeText(text).then(
      () => 'Copied',
      () => 'Could not copy',
    );
    copy.textContent = done;
    if (done === 'Copied') count('parts_list_used', { how: 'copied' });
    setTimeout(() => (copy.textContent = 'Copy list'), 1800);
  };
  const avoid = root.querySelector<HTMLButtonElement>('#avoid');
  if (avoid)
    avoid.onclick = async () => {
      const wish = `Please change the track of my layout “${project.title}” so that it needs fewer pieces of ${names}. They only come in large packs.`;
      $('#avoid-reply').textContent = await navigator.clipboard.writeText(wish).then(
        () => `Copied. Paste it into your chat with ${who}.`,
        () => `Could not copy. Ask ${who} in your chat for fewer of these pieces.`,
      );
    };
}
