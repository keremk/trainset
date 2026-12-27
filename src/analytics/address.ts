// What an address may tell the analytics. A layout someone made has an ID of its own, and the
// link from an AI app carries a key after the #. Neither may leave the browser.

// Views of the app, worth knowing. Camera positions and the like are left out.
const flags = ['layouts', 'catalog', 'privacy', 'design', 'track', 'parts', 'build', 'run', 'model', 'place'];
const campaign = /^utm_(source|medium|campaign|content|term)$/;

export type IsStarter = (id: string) => boolean;
export const layoutName = (id: string, starter: IsStarter) => (starter(id) ? id : 'own');

export function cleanAddress(address: string, starter: IsStarter) {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return '';
  }
  const kept = new URLSearchParams();
  for (const [name, value] of url.searchParams) {
    if (name === 'layout') kept.set(name, layoutName(value, starter));
    else if (flags.includes(name)) kept.set(name, '');
    else if (campaign.test(name) && value) kept.set(name, value);
  }
  const query = kept.toString().replace(/=(?=&|$)/g, '');
  return url.origin + url.pathname + (query && '?' + query);
}

// Cleans every address of this site, however deep it is in an event. The browser library adds
// several of its own: the current page, the page before and the first page of the visit.
export function cleanEvent(value: unknown, origin: string, starter: IsStarter): unknown {
  if (typeof value === 'string') return value.startsWith(origin) ? cleanAddress(value, starter) : value;
  if (Array.isArray(value)) return value.map((item) => cleanEvent(item, origin, starter));
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype)
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, cleanEvent(v, origin, starter)]));
  return value;
}
