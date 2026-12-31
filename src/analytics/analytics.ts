// Website analytics: the only file that talks to PostHog. See docs/analytics.md. The consent
// model is the one of readtheupside.com and previously.fyi:
// - No answer yet: page views are counted and nothing else. They wait in the page until the
//   visitor answers or leaves. Yes sends them once, under the new identifier. No drops them.
//   Leaving sends them anonymously. Nothing is stored in the browser. PostHog tells the visits
//   of a day apart with a code that it computes on its servers and changes daily.
// - Yes: PostHog keeps an identifier in localStorage and receives page views, page leaves and
//   the events below.
// - No: nothing is sent. PostHog doesn't load, and if it already has, it drops every event.
// PostHog is part of the build and loads on demand. The offline file has none of this: the build
// puts analytics-offline.ts in place of this file.
import type { PostHog } from 'posthog-js/dist/module.slim.no-external';
import { starters } from '../railway/projects.ts';
import { cleanEvent, layoutName } from './address.ts';
import { closeBanner, openBanner, type Consent } from './banner.ts';

export { privacyLinks } from './banner.ts';

// The project token is a public browser identifier, not a secret. The PostHog project is shared
// with other sites, because the free plan allows one. "surface" and "$host" tell them apart.
const token = 'phc_rTTOTmP5c7ZzNTKVMbVwEzmyofCP3dio7ZSI1Zavub6';
const host = 'https://eu.i.posthog.com';
const surface = 'layoutyard';
const saveAs = 'layoutyard.analytics';

export type Section =
  | 'home' | 'layouts' | 'catalog' | 'privacy' // The start page, the shared catalog and the notice
  | 'run' | 'play' | 'build' | 'track' | 'parts' | 'waiting'; // Pages of a layout

// Sent only after a Yes. Each one also carries the section and layout of its page. Never add
// anything a visitor typed, or the title or ID of a layout they made.
export interface Events {
  design_opened: Record<never, never>;
  connect_opened: { app: string };
  design_sent: { app: string };
  // Ask AI in Build, never with the request
  ask_opened: { what: string };
  ask_sent: { app: string; what: string };
  ask_settled: { as: string };
  layout_file: { action: 'opened' | 'downloaded' };
  layout_edited: { what: string };
  sound_turned_on: Record<never, never>;
  parts_list_used: { how: 'copied' | 'printed' };
  link_opened: { domain: string };
}

// All that a page view keeps before a Yes: what PostHog needs to count it, and the page. Browser,
// device, screen, language, full referrer and ad click IDs are removed before sending.
const counted = new Set([
  'token', 'distinct_id', '$device_id', '$session_id', '$window_id', '$pageview_id',
  '$cookieless_mode', '$process_person_profile', '$is_identified', '$config_defaults',
  '$lib', '$lib_version', '$insert_id', '$time', '$sent_at',
  // PostHog computes the daily code from this and does not store it. Without it the event is dropped.
  '$raw_user_agent',
  '$current_url', '$host', '$pathname', '$referring_domain',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
  'surface', 'section', 'layout',
]);

let posthog: PostHog | undefined;
let loading: Promise<PostHog> | undefined;
let page: { section: Section; layout?: string } | undefined;
let held: { props: Record<string, string>; at: Date }[] = [];
// Checks and other automated browsers are not visitors.
const off = navigator.webdriver;

function consent(): Consent | undefined {
  try {
    const value = localStorage.getItem(saveAs);
    return value === 'yes' || value === 'no' ? value : undefined;
  } catch {
    return undefined;
  }
}
const starter = (id: string) => Object.hasOwn(starters, id);
const clean = <T>(value: T) => cleanEvent(value, location.origin, starter) as T;

const load = () =>
  (loading ??= import('posthog-js/dist/module.slim.no-external').then(({ default: client }) => {
    client.init(token, {
      api_host: host,
      capture_pageview: false,
      capture_pageleave: true,
      // The project's settings could turn these on from afar. The privacy notice says they are off.
      autocapture: false,
      enable_heatmaps: false,
      capture_dead_clicks: false,
      capture_performance: false,
      disable_session_recording: true,
      disable_surveys: true,
      advanced_disable_flags: true,
      persistence: 'localStorage',
      person_profiles: 'identified_only',
      cookieless_mode: 'on_reject',
      // Together with on_reject this counts visitors without an answer. A Yes adds the identifier.
      opt_out_capturing_by_default: true,
      before_send(event) {
        const choice = consent();
        if (!event || choice === 'no') return null;
        if (!choice) {
          if (event.event !== '$pageview') return null;
          event.properties = Object.fromEntries(
            Object.entries(event.properties).filter(([name]) => counted.has(name)),
          );
          event.properties.$geoip_disable = true;
          delete event.$set;
          delete event.$set_once;
        }
        // The title of the page can be the name of a visitor's own layout.
        delete event.properties.title;
        event.properties = clean(event.properties);
        if (event.$set) event.$set = clean(event.$set);
        if (event.$set_once) event.$set_once = clean(event.$set_once);
        event.properties.surface = surface;
        return event;
      },
    });
    return (posthog = client);
  }));
// Without PostHog, for example because of a content blocker, the site works as usual.
const ready = (then: (client: PostHog) => void) => void load().then(then).catch(() => {});

function sendPage() {
  const choice = consent();
  if (!page || choice === 'no') return;
  if (choice === 'yes') return void posthog?.capture('$pageview', page);
  // The address and campaign go with it, because the page may have changed when it is sent.
  const campaign = [...new URLSearchParams(location.search)].filter(([name]) => name.startsWith('utm_'));
  held.push({
    props: { ...page, ...Object.fromEntries(campaign), $current_url: location.href },
    at: new Date(),
  });
}
function sendHeld(leaving: boolean) {
  if (!posthog) return;
  for (const { props, at } of held.splice(0))
    posthog.capture('$pageview', props, {
      timestamp: at,
      ...(leaving ? { transport: 'sendBeacon' as const } : {}),
    });
}
const leave = () => {
  if (!consent()) sendHeld(true);
};
const ask = () => openBanner(choose);
function forget() {
  held = [];
  // Removes the identifier. before_send drops everything from now on.
  if (loading) ready((client) => client.opt_out_capturing());
}

function start() {
  // Links open in new tabs, so one page can answer for another. A page that comes back
  // with the Back button also has to catch up.
  const catchUp = (back: boolean) => {
    const choice = consent();
    if (choice) closeBanner();
    if (choice === 'yes')
      ready((client) => {
        client.opt_in_capturing({ captureEventName: false });
        sendHeld(false);
        if (back) sendPage();
      });
    else if (choice === 'no') forget();
    else if (back) sendPage();
  };
  window.addEventListener('storage', (e) => {
    if (e.key === saveAs) catchUp(false);
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) catchUp(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) leave();
  });
  window.addEventListener('pagehide', leave);
  document.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    if (e.target.closest('[data-analytics-choice]')) {
      const dialog = e.target.closest<HTMLElement & { open: boolean }>('ui-dialog');
      if (dialog) dialog.open = false;
      ask();
    }
    // Requests to an AI app are counted as design_sent and ask_sent. Only the host of a link is ever sent.
    const link = e.target.closest<HTMLAnchorElement>('a[href^="https:"]:not([data-go])');
    if (link && link.origin !== location.origin)
      track('link_opened', { domain: link.hostname.replace(/^www\./, '') });
  });

  const choice = consent();
  if (choice === 'no') return;
  if (!choice) ask();
  ready((client) => {
    if (consent() === 'yes' && choice) {
      client.opt_in_capturing({ captureEventName: false });
      sendPage();
    } else if (document.hidden) leave();
  });
}

function choose(choice: Consent) {
  const before = consent();
  closeBanner();
  try {
    localStorage.setItem(saveAs, choice);
  } catch {
    // An answer that can't be stored can't be honored on the next page, so count nothing here.
    held = [];
    return;
  }
  if (choice === 'no') forget();
  else
    ready((client) => {
      client.opt_in_capturing();
      // Without held page views they have already been sent, except after a No.
      if (held.length) sendHeld(false);
      else if (before === 'no') sendPage();
    });
}

// Call this for every page, and when one page turns into another, such as Build into Run.
export function trackPage(section: Section, id?: string) {
  if (off) return;
  const layout = id && layoutName(id, starter);
  if (page?.section === section && page.layout === layout) return;
  const first = !page;
  page = { section, ...(layout ? { layout } : {}) };
  sendPage();
  if (first) start();
}
export function track<E extends keyof Events>(event: E, props: Events[E]) {
  if (posthog && consent() === 'yes') posthog.capture(event, { ...page, ...props }, { transport: 'sendBeacon' });
}
