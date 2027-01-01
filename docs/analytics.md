# Analytics

How layoutyard.com counts visits, what it sends to PostHog, and how the dashboard is published. The consent model and setup are the ones of readtheupside.com and previously.fyi.

| What | Where |
| --- | --- |
| The only code that talks to PostHog | [analytics.ts](../src/analytics/analytics.ts) |
| Banner and the links in the help dialogs | [banner.ts](../src/analytics/banner.ts), [banner.css](../src/analytics/banner.css) |
| What an address may say | [address.ts](../src/analytics/address.ts) |
| Privacy notice, at [/?privacy](https://layoutyard.com/?privacy) | [privacy.ts](../src/analytics/privacy.ts) |
| Permission to reach PostHog | `connect-src` in [_headers](../public/_headers) |
| Dashboard | [analytics-dashboard.mjs](../tools/analytics-dashboard.mjs) |
| Browser check | [analytics-check.mjs](../tools/analytics-check.mjs) |

The PostHog project is in the EU and shared with other sites, because the free plan allows one. Its token is public and part of the page. This site's events carry `surface: 'layoutyard'`, and the dashboard also filters on `$host = layoutyard.com`. To move to a project of its own, change the token in `analytics.ts` and the project name in the dashboard script.

PostHog is part of the build and loads on demand. The offline file has no analytics and no banner: [offline.mjs](../tools/offline.mjs) swaps in [analytics-offline.ts](../src/analytics/analytics-offline.ts). Automated browsers are left out too, so the other checks never see the banner.

## Consent

| Answer | What happens |
| --- | --- |
| None yet | The banner shows. Page views wait in the page until the visitor answers or leaves. Leaving sends them, with only the properties in `counted`. PostHog counts them under a code that it computes on its servers and changes daily ([`cookieless_mode: 'on_reject'` with `opt_out_capturing_by_default`](https://posthog.com/docs/privacy/data-collection#cookieless-tracking)). Nothing is stored in the browser. |
| Yes | PostHog stores an identifier in `localStorage`. It receives page views, page leaves and the events below. The waiting page view is sent then, once. |
| No | Nothing is sent. PostHog doesn't load on later visits. Only the choice is stored. |
| Yes, then No | PostHog deletes its identifier. Nothing is sent from then on. |

The choice is saved as `layoutyard.analytics`. **Analytics choice** in every help dialog, on the parts page and in the privacy notice opens the banner again. An answer closes the banner in every open tab.

The setting **Enable cookieless tracking** of the PostHog project must stay on. Without it PostHog discards page views from visitors who haven't answered.

A visitor who opens several pages before choosing Yes is counted anonymously for the earlier ones and once more with the identifier. A change of mode, such as Play to Build, counts as a page view, too.

## Page views

| Property | Values |
| --- | --- |
| `section` | `home`, `layouts`, `catalog`, `play`, `build`, `track`, `parts`, `waiting` (before the first track of an AI app), `privacy` |
| `layout` | The ID of a starter, or `own` for a layout someone made |

The ID, title and private link of someone's own layout never leave the browser. `before_send` removes page titles and cleans every address of this site, including the ones PostHog adds itself.

## Events

Only after a Yes. Each one also carries the `section` and `layout` of its page.

| Event | When | Properties |
| --- | --- | --- |
| `design_opened` | Design with AI opens | |
| `connect_opened` | The steps to connect an AI app are shown | `app` |
| `design_sent` | A request is opened in an AI app | `app` |
| `ask_opened` | Ask AI opens in Build | `what`: `model`, `train` or `table` |
| `ask_sent` | A request from Ask AI is opened in an AI app | `app`, `what` |
| `ask_settled` | The owner decides about the changes | `as`, for example `kept` or `discarded` |
| `layout_file` | A layout is imported (`opened`) or exported (`downloaded`) | `action` |
| `layout_edited` | A change to the trains, the scenery or the season is applied | `what`, the type of the edit |
| `sound_turned_on` | The sound is turned on | |
| `parts_list_used` | The parts list is copied or printed | `how` |
| `link_opened` | An outside link is followed | `domain` |

Never send anything a visitor typed. Add a new event to `Events` in `analytics.ts`, to this table and to the privacy notice together, and update the date of the notice.

## Dashboard

```sh
pnpm analytics:dashboard --check
pnpm analytics:dashboard
```

The first command runs each query and changes nothing. The second one also creates or updates the **Layout Yard** dashboard and prints its address. It finds charts by name and overwrites edits made in PostHog.

The first row shows how many people used AI to create or change a layout, and visitors by country. PostHog knows the country only after a Yes, so all other visitors are under Unknown.

Both read `POSTHOG_PERSONAL_API_KEY` from `.publish.vars`, which Git ignores, or from the environment. Copy `.publish.vars.example` to start. The key is a [personal API key](https://posthog.com/docs/api) limited to the project, with Dashboard: Write, Insight: Write, Query: Read and Project: Read. The key of another site in the same project works, too.

## Checking it

```sh
pnpm build
pnpm check:analytics --shots
```

The check answers PostHog's requests itself, so nothing is recorded. It goes through every answer, reads what would be sent and looks at the banner at three window sizes. Pictures go to `.local/analytics/`.

`pnpm dev` and `pnpm preview` in a normal browser do send events, with `localhost` as `$host`. The dashboard leaves them out. New events can take a few minutes to appear in PostHog.
