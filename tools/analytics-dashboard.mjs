// Creates or updates the "Layout Yard" dashboard in PostHog (docs/analytics.md). Every chart is
// defined here, so running it again puts the dashboard back the way this file describes.
//
//   pnpm analytics:dashboard --check   runs each query only
//   pnpm analytics:dashboard           runs each query, then publishes
//
// Needs POSTHOG_PERSONAL_API_KEY in .publish.vars or the environment: a personal API key limited
// to the PostHog project, with Dashboard: Write, Insight: Write, Query: Read and Project: Read.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = "https://eu.posthog.com";
const PROJECT_NAME = "Renku Website";
const DASHBOARD_NAME = "Layout Yard";
const DASHBOARD_DESCRIPTION =
  "layoutyard.com: visits, railways, and what people do with them. Managed by tools/analytics-dashboard.mjs in the trainset repository; edits made here are overwritten.";
const NOTE_HEAD = "## layoutyard.com";
const NOTE = `${NOTE_HEAD}\n\nVisits count everyone except visitors who chose No in the analytics banner, and are counted as sessions, because visitors who have not answered are new each day. Unique visitors are counted per day for the same reason. Actions and countries are known only for visitors who chose Yes. A layout someone made with an AI app shows as "own". Local traffic is left out.`;

/* ── chart builders ── */

// Production only, and only this site's events in the shared project.
const SITE = [
  { key: "$host", value: ["layoutyard.com"], operator: "exact", type: "event" },
  { key: "surface", value: ["layoutyard"], operator: "exact", type: "event" },
];
const SITE_SQL = `properties.$host = 'layoutyard.com' AND properties.surface = 'layoutyard'`;

const series = (event, { math = "total", name = event, properties = [] } = {}) => ({
  kind: "EventsNode",
  event,
  name: event,
  custom_name: name,
  math,
  properties,
});

const trends = (list, { interval = "day", dateFrom = "-30d", display = "ActionsLineGraph", breakdown } = {}) => ({
  kind: "InsightVizNode",
  source: {
    kind: "TrendsQuery",
    series: list,
    interval,
    dateRange: { date_from: dateFrom },
    properties: SITE,
    ...(breakdown ? { breakdownFilter: breakdown } : {}),
    trendsFilter: { display, showLegend: true },
  },
});

const table = (query) => ({ kind: "DataVisualizationNode", source: { kind: "HogQLQuery", query }, display: "ActionsTable" });

const visits = (name = "Visits") => series("$pageview", { math: "unique_session", name });
const byEvent = (property) => ({ breakdown: property, breakdown_type: "event" });

/* ── the charts, in dashboard order (12 columns) ── */

const week = { interval: "week", dateFrom: "-90d", display: "ActionsBar" };
const onPage = (section) => [{ key: "section", value: [section], operator: "exact", type: "event" }];
const CHARTS = [
  {
    name: "People using AI on Layout Yard",
    description:
      "People in the last 30 days who used AI to create a layout (Design with AI) or to change one (Ask AI), and how far they got. Visitors who chose Yes only, except \"opened the new layout\", which counts everyone but a No.",
    width: 7,
    height: 6,
    query: trends(
      [
        ["design_opened", "Create: opened Design with AI"],
        ["design_sent", "Create: sent a request"],
        // An AI app's link to a new layout opens this page first.
        ["$pageview", "Create: opened the new layout", onPage("waiting")],
        ["ask_opened", "Change: opened Ask AI"],
        ["ask_sent", "Change: sent a request"],
        ["ask_settled", "Change: kept or discarded the result"],
      ].map(([event, name, properties]) => series(event, { math: "dau", name, properties })),
      { display: "ActionsBarValue" },
    ),
  },
  {
    name: "Layout Yard visitors by country",
    description:
      "Different browsers in the last 30 days, by country. The country is known only for visitors who chose Yes. Everyone else is under Unknown, and is counted again on each day they visit.",
    width: 5,
    height: 6,
    query: trends([series("$pageview", { math: "dau", name: "Visitors" })], {
      display: "ActionsBarValue",
      breakdown: { breakdown: "coalesce(properties.$geoip_country_name, 'Unknown')", breakdown_type: "hogql" },
    }),
  },
  {
    name: "Layout Yard visits by channel",
    description: "Visits to layoutyard.com per week, split by where visitors came from.",
    width: 8,
    query: trends([visits()], { ...week, breakdown: { breakdown: "$channel_type", breakdown_type: "session" } }),
  },
  {
    name: "Layout Yard visits, last 30 days",
    description: "Sessions on layoutyard.com, against the 30 days before.",
    width: 4,
    query: (() => {
      const q = trends([visits()], { display: "BoldNumber" });
      q.source.compareFilter = { compare: true };
      return q;
    })(),
  },
  {
    name: "Layout Yard unique visitors per day",
    description:
      "Different browsers that visited each day, last 30 days. A visitor who has not answered the banner gets a new code every day, so add up days with care. One who opens several pages before clicking Yes can be counted twice that day.",
    width: 12,
    query: trends([series("$pageview", { math: "dau", name: "Unique visitors" })]),
  },
  {
    name: "Layout Yard visits by page",
    description:
      "Visits in the last 30 days that opened each kind of page: home, layouts, run, build, track, parts, waiting (for the first track of an AI app), privacy.",
    width: 6,
    query: trends([visits()], { display: "ActionsBarValue", breakdown: byEvent("section") }),
  },
  {
    name: "Layout Yard visits by railway",
    description: "Visits per week that opened a railway. \"own\" is a layout someone made with an AI app.",
    width: 6,
    query: trends([series("$pageview", { math: "unique_session", name: "Visits", properties: [{ key: "layout", value: "is_set", operator: "is_set", type: "event" }] })], {
      ...week,
      breakdown: byEvent("layout"),
    }),
  },
  {
    name: "Railways",
    description: "What visits did with each railway in the last 30 days. Edits and sound count visitors who chose Yes only.",
    width: 12,
    height: 6,
    query: table(`
      SELECT properties.layout AS railway,
        uniqIf($session_id, event = '$pageview') AS visits,
        uniqIf($session_id, event = '$pageview' AND properties.section = 'run') AS ran_it,
        uniqIf($session_id, event = '$pageview' AND properties.section = 'play') AS played,
        uniqIf($session_id, event = '$pageview' AND properties.section = 'build') AS opened_build,
        uniqIf($session_id, event = '$pageview' AND properties.section = 'track') AS saw_the_track,
        uniqIf($session_id, event = '$pageview' AND properties.section = 'parts') AS saw_the_parts,
        uniqIf($session_id, event = 'layout_edited') AS edited_it,
        uniqIf($session_id, event = 'sound_turned_on') AS turned_on_sound
      FROM events
      WHERE event IN ('$pageview', 'layout_edited', 'sound_turned_on') AND ${SITE_SQL}
        AND properties.layout IS NOT NULL AND timestamp >= now() - INTERVAL 30 DAY
      GROUP BY railway
      ORDER BY visits DESC
      LIMIT 50`),
  },
  {
    name: "Where Layout Yard visitors come from",
    description: "Visits in the last 30 days by referring website. $direct means no referrer.",
    width: 6,
    height: 6,
    query: table(`
      SELECT coalesce(properties.$referring_domain, '$direct') AS referrer, uniq($session_id) AS visits
      FROM events
      WHERE event = '$pageview' AND ${SITE_SQL} AND timestamp >= now() - INTERVAL 30 DAY
        AND coalesce(properties.$referring_domain, '') != 'layoutyard.com'
      GROUP BY referrer
      ORDER BY visits DESC
      LIMIT 25`),
  },
  {
    name: "Design with AI by app",
    description: "Visits in the last 30 days that connected an AI app or sent it a request. Visitors who chose Yes only.",
    width: 6,
    height: 6,
    query: table(`
      SELECT properties.app AS app,
        uniqIf($session_id, event = 'connect_opened') AS opened_connect,
        uniqIf($session_id, event = 'design_sent') AS sent_a_request
      FROM events
      WHERE event IN ('connect_opened', 'design_sent') AND ${SITE_SQL} AND timestamp >= now() - INTERVAL 30 DAY
      GROUP BY app
      ORDER BY sent_a_request DESC
      LIMIT 10`),
  },
  {
    name: "Layout Yard actions per week",
    description: "Visits per week with each action. Visitors who chose Yes only.",
    width: 12,
    query: trends(
      [
        ["design_opened", "Design with AI opened"],
        ["design_sent", "Request sent to an AI app"],
        ["layout_edited", "Layout edited"],
        ["sound_turned_on", "Sound turned on"],
        ["parts_list_used", "Parts list copied or printed"],
        ["layout_file", "Layout imported or exported"],
        ["link_opened", "Outside link opened"],
      ].map(([event, name]) => series(event, { math: "unique_session", name })),
      week,
    ),
  },
];

/* ── publishing ── */

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function apiKey() {
  const path = join(root, ".publish.vars");
  const line =
    existsSync(path) && readFileSync(path, "utf8").split("\n").find((l) => /^\s*POSTHOG_PERSONAL_API_KEY\s*=/.test(l));
  const key = line
    ? line.split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "")
    : process.env.POSTHOG_PERSONAL_API_KEY;
  if (!key) throw new Error("POSTHOG_PERSONAL_API_KEY is not set in .publish.vars (see docs/analytics.md).");
  return key;
}

function client(key) {
  return async function request(method, path, body) {
    const res = await fetch(new URL(path, APP), {
      method,
      redirect: "error",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(30000),
    });
    const text = await res.text();
    if (!res.ok) {
      const hint =
        res.status === 401 || res.status === 403
          ? " Give the key Dashboard: Write, Insight: Write, Query: Read and Project: Read."
          : "";
      throw new Error(`PostHog ${method} ${path} answered HTTP ${res.status}: ${text.replaceAll(key, "[key]").slice(0, 300)}${hint}`);
    }
    return text ? JSON.parse(text) : null;
  };
}

/** Lays the charts out left to right in rows of 12 columns, under the note. */
function layouts() {
  let x = 0;
  let y = 2;
  let row = 0;
  return CHARTS.map((chart) => {
    const h = chart.height ?? 5;
    if (x + chart.width > 12) {
      y += row;
      x = 0;
      row = 0;
    }
    const layout = { x, y, w: chart.width, h };
    x += chart.width;
    row = Math.max(row, h);
    return layout;
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some((a) => a !== "--check")) throw new Error("Usage: pnpm analytics:dashboard [--check]");
  const api = client(apiKey());
  const project = await api("GET", "/api/projects/@current/");
  if (project.name !== PROJECT_NAME) throw new Error(`The key's project is "${project.name}", not "${PROJECT_NAME}".`);
  const base = `/api/projects/${project.id}`;

  // Every query first, so a broken chart stops the run before the dashboard changes.
  const failures = [];
  for (const chart of CHARTS) {
    try {
      const result = await api("POST", `${base}/query/`, { query: chart.query.source });
      console.log(`Checked "${chart.name}": ${result.results?.length ?? 0} rows.`);
    } catch (e) {
      failures.push(`"${chart.name}": ${e.message}`);
    }
  }
  if (failures.length) throw new Error(`${failures.length} chart queries failed:\n${failures.join("\n")}`);
  if (args.includes("--check")) return;

  const all = await api("GET", `${base}/dashboards/?limit=200`);
  const found = all.results.find((d) => d.name === DASHBOARD_NAME && !d.deleted);
  const dashboard = found
    ? await api("PATCH", `${base}/dashboards/${found.id}/`, { description: DASHBOARD_DESCRIPTION })
    : await api("POST", `${base}/dashboards/`, { name: DASHBOARD_NAME, description: DASHBOARD_DESCRIPTION });
  const path = `${base}/dashboards/${dashboard.id}/`;
  const tiles = () => api("GET", path).then((d) => d.tiles.filter((t) => !t.deleted));

  let current = await tiles();
  for (const chart of CHARTS) {
    const insight = { name: chart.name, description: chart.description, query: chart.query };
    const tile = current.find((t) => t.insight?.name === chart.name);
    if (tile) await api("PATCH", `${base}/insights/${tile.insight.id}/`, insight);
    else await api("POST", `${base}/insights/`, { ...insight, dashboards: [dashboard.id] });
  }
  const note = current.find((t) => t.text?.body?.startsWith(NOTE_HEAD));
  await api("PATCH", path, {
    tiles: [note ? { id: note.id, text: { id: note.text.id, body: NOTE } } : { text: { body: NOTE } }],
  });

  current = await tiles();
  const planned = layouts();
  const positions = current.map((t, i) => {
    const at = CHARTS.findIndex((c) => c.name === t.insight?.name);
    const layout = t.text?.body?.startsWith(NOTE_HEAD)
      ? { x: 0, y: 0, w: 12, h: 2 }
      : at >= 0
        ? planned[at]
        : { x: 0, y: 100 + i * 5, w: 6, h: 5 };
    return { id: t.id, layouts: { sm: layout, xs: { x: 0, y: layout.y, w: 1, h: layout.h } } };
  });
  await api("PATCH", path, { tiles: positions });
  console.log(`Published "${DASHBOARD_NAME}" with ${CHARTS.length} charts: ${APP}/project/${project.id}/dashboard/${dashboard.id}`);
}

main().catch((e) => {
  console.error(`[analytics-dashboard] ${e.message}`);
  process.exitCode = 1;
});
