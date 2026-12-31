# Publishing Layout Yard

[Layout Yard](https://layoutyard.com/) serves [Christmas in Lapland](https://layoutyard.com/?layout=lapland&view=follow), Falkenried, [Bernina Pass](https://layoutyard.com/?layout=bernina&view=follow), [Kyoto in Spring](https://layoutyard.com/?layout=kyoto&view=follow), [Montana Steam, 1905](https://layoutyard.com/?layout=montana&view=follow) and [Falkenried 1945](https://layoutyard.com/?layout=falkenried-1945&view=follow) from Cloudflare Workers Static Assets. These releases run from the project directory on a maintainer's computer. GitHub pushes and pushes to Cloudflare are independent.

| Host | Worker | Purpose |
| --- | --- | --- |
| [layoutyard.com](https://layoutyard.com/) | `layoutyard` | Serves the Vite website, third-party notices and an image of the train for link previews. |
| `layoutyard.com/mcp` and `layoutyard.com/connect/*` | `layoutyard-connect` | The connector for AI apps. It holds a layout while someone designs it. See [how it works](ai-layouts.md#the-connector). |
| [www.layoutyard.com](https://www.layoutyard.com/) and HTTP requests to either host | `layoutyard-www` | Redirects permanently to the main HTTPS site, keeping the path and query string. |

The [Cloudflare config](../cloudflare.config.ts) attaches the custom domains with public `workers.dev` and version URLs disabled. An [HTTP-only route](https://developers.cloudflare.com/workers/configuration/routing/routes/) sends plain HTTP visits to the main domain through the same [redirect rule](../deploy/www/_redirects) as www. This leaves other subdomains alone. The website runs no server code. The [connector](../connector/cloudflare.config.ts) is a separate Worker on two [routes](https://developers.cloudflare.com/workers/configuration/routing/routes/) of the same host, which take precedence over the custom domain. The website works without it, apart from new designs.

The app stores layouts in the visitor's browser. A localhost or standalone-file layout stays at its original address. All public entry points lead to the same HTTPS origin so the browser uses the same save.

## Local setup

Use Node 24, pnpm 10.14 and `pnpm install --frozen-lockfile`. The project pins the Cloudflare CLI as a development tool. Deployment requires access to the active zone and the relevant Workers. For a fresh setup, sign in with `pnpm exec cf auth login`. For unattended operation set `CLOUDFLARE_API_TOKEN` in the deployment environment. The script selects the account that owns the active zone and rejects a conflicting `CLOUDFLARE_ACCOUNT_ID`.

An existing Wrangler sign-in can also supply credentials. In the ignored file `.deploy.vars`, set `LAYOUTYARD_WRANGLER` to the path to the installed Wrangler executable. The release script reads the session through [Wrangler's authentication command](https://developers.cloudflare.com/workers/wrangler/commands/general/#auth-token) in memory after the build. An explicit API token takes priority. Keep credentials outside the repository and out of all `VITE_*` variables. The railway needs no runtime secrets.

The release script reads the zone and deploys Worker versions. Initial setup also needs permission to create the Workers and attach their custom domains. See [Workers permissions](https://developers.cloudflare.com/workers/authorization/workers/#routes-and-custom-domains). Verify any existing DNS records or domain assignments before first use. Cloudflare provisions the [custom domains and certificates](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

## Review and publish

```sh
pnpm deploy:connector --dry-run
pnpm deploy:production --dry-run
pnpm deploy:www --dry-run
```

Dry runs need no credentials and work with uncommitted changes. The [release script](../tools/deploy.mjs) tests and builds the app, copies the existing station screenshot for link previews and checks the [generated upload](https://developers.cloudflare.com/cf/projects/#deploy-a-static-assets-directory). It verifies the Worker name, host, exposure settings and exact public file list. The script follows the Vite manifest from the homepage to include the start page pictures, scenes and track preview loaded on demand. The [asset exclusions](../public/.assetsignore) keep the manifest and standalone HTML file local. The [headers](../public/_headers) allow browsers to retain versioned files under `assets/` for a year. They also let the start page play its window clips from memory, and let the app show the pictures it draws of your own models and paints. Cloudflare's static files [don't support range requests](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), which Safari needs to play a video by address, so the page fetches each clip whole. The HTML revalidates so it can point to new bundles. A separate rule closes off `/box`, where scenery code from AI apps runs. The only outside address the app's pages may send data to is PostHog in the EU, for [analytics](analytics.md).

The connector's dry run also designs a small layout with it on the built site, in local Chrome. It then checks that the package has the two routes, the two rate limits and the two Durable Object classes, and nothing else.

After local review, commit the intended changes. Run these commands in sequence. The website offers what the connector can do, so publish the connector first.

```sh
pnpm deploy:connector
pnpm deploy:production
pnpm deploy:www
pnpm check:live
pnpm check:connector --live
```

For later app releases, skip `pnpm deploy:www` unless the redirect or its settings changed. Deploy the connector again when anything in `connector/`, `plugin/`, `src/track/` or `src/project/` changed. Both sides work out tracks with the same code. Each release starts from a clean working tree and tags the uploaded version with the Git revision. The script repeats the dry run and publishes that checked package. It does not publish a preview or set up automatic deployment.

[The live check](../tools/check-live.mjs) uses local Chrome. It tests HTTPS, HTTP and www redirects with a query and a path, current JS and CSS, cache headers, the link preview, notices and real 404s. It opens a new disposable browser context, places a cottage, then opens the start page, waits for the clip of the first layout, and finds Falkenried in the bottom row and runs it. It checks that the locomotive moves and the cottage is still saved. It then finds Bernina Pass under All layouts, opens the High Crossing preview, switches to the snowy scene in Follow, checks the moving Allegra and selects a panorama coach. Last, it opens Christmas in Lapland, Kyoto in Spring, Montana Steam, 1905 and Falkenried 1945, whose scenery is built in the box at `/box`. A new hostname can take time to resolve or receive its certificate. Check both hostnames before announcing a release. For a minute or so after a release, some requests can still get the previous page, whose files are already gone. If the live check reports a 404 for an old bundle, wait and run it again.

The connector check with `--live` makes one real project, which counts toward the daily limit and is deleted after 30 days.

## Costs and limits of the connector

It runs on the Workers Paid plan. Drafts are in Durable Objects with SQLite storage and disappear 30 days after their last use. [The limits](../connector/limits.ts) cap new projects and calls per day, and the [config](../connector/cloudflare.config.ts) caps requests per minute and processor time. Raise them there if people run into them. Logs keep one request in ten and leave out query strings.

## Roll back a release

In Cloudflare, open **Workers & Pages → layoutyard → Deployments**. Find the desired earlier release by Git tag and copy its Cloudflare version UUID. Review the [rollback behavior](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) and set `VERSION_ID` to that UUID. These commands apply to the main site only.

```sh
pnpm rollback:production "$VERSION_ID" --dry-run
pnpm rollback:production "$VERSION_ID"
pnpm check:live
```

This routes all traffic to the selected version. Visitors with a tab open may need to refresh. The connector has its own command, `pnpm rollback:connector`, with a version of `layoutyard-connect`. Cloudflare [refuses a rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/#bindings) across a change to its Durable Object classes, and drafts stay as they are. A rollback leaves browser saves alone, so check save-format compatibility before picking an older release. For the redirect, select the earlier version of `layoutyard-www` in its own Deployments panel.
