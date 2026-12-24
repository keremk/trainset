# Designing a layout with an AI app

Someone draws a track on paper, tells Claude, ChatGPT or Codex where and when it should be, and gets a finished layout in Layout Yard. This page explains how the pieces work together and where to change them. The [track guide](../plugin/skills/layout-yard/references/track.md), [scenery guide](../plugin/skills/layout-yard/references/scenery.md) and [kit reference](../plugin/skills/layout-yard/references/kit.md) are written for the AI model.

## From a drawing to a landscape

1. The owner connects their AI app once. [The start page](../src/start/design.ts) has the steps for each app.
2. The model opens a project, gives the owner a link and asks a few questions: how large the table is, and what else the drawing leaves open. The owner's page connects to that project and stays connected.
3. The model reads the drawing and sends lines, stations and bridges in millimetres. The [solver](../src/track/design.ts) turns them into Märklin C Track pieces that close, adds ramps for overpasses and explains what doesn't fit. The model gets a picture of the result to compare with the drawing.
4. The owner sees the track in the conversation, and in Layout Yard on a wooden table with suggested trains, buildings and people. They answer in the conversation. A yes there starts the scenery, and the app has no button for it.
5. The model writes scenery code: the land, its own buildings, people and vehicles, lamps and planting. The owner's page builds it and sends back a check and pictures, so the model can correct what it sees.
6. The finished layout opens in Run and Build like the starters. The owner can move and repaint everything, and the [parts list](../src/parts) shows what to order and what it costs.

```text
AI app ── MCP ──→ connector ←── WebSocket ──→ the owner's page
                 (draft, limits)               solver · renderer · browser storage
                                                     │ scenery files
                                                     ▼
                                               the box: a worker without
                                               network, storage or page
```

## One format for every layout

A [project](../src/project/format.ts) holds the track, setting, colors, cameras, light and opening train as plain data. The four starters use it too. A [draft](../src/project/draft.ts) is a project in the making. It keeps what the model asked for, and `compose()` works out the rest: positions, gaps, counts, contrast and camera limits. A design tool therefore can't send a track that doesn't close or text nobody can read.

| Layer | Contents | Who decides |
| --- | --- | --- |
| Design | Lines, places and heights in millimetres | The model, from the drawing |
| Piece plan | Catalog pieces, joints, turnouts, routes | The solver |
| Setting | Era, place, five colors, light, trains, views and ambience | The model, within limits |
| Scenery files | `landscape.js`, `models/*.js`, `shared/*.js` | The model |
| Optional recordings | MP3 clips for the landscape, engine, wheels and horn | The model, with the owner's agreement |
| Layout | Train, moved and repainted copies | The owner, in Build |

The browser keeps drafts in [IndexedDB](../src/project/store.ts) and asks for persistent storage. **Download layout file** saves everything in one file that opens in any browser. Accounts can later replace this one module. When the model sends new scenery after the owner has edited the layout, [reconcile](../src/made/reconcile.ts) keeps the owner's changes.

A loop that the main train can't reach gets [a train of its own](../src/vehicles/others.ts). It starts and stops with the main one. Build and the cameras deal with the main train only.

Kyoto in Spring and Montana Steam, 1905 are starters that Claude designed through the connector. Each has a project ([Kyoto](../src/project/kyoto.ts), [Montana](../src/project/montana.ts)), which is the finished draft as plain data, and files ([Kyoto](../src/kyoto), [Montana](../src/montana)), which are the scenery code that the box builds when someone opens it. They load only then. To turn another draft into a starter, download its layout file and run [the import](../tools/starter.mjs), which writes both. Then list the project in [projects.ts](../src/railway/projects.ts), reserve its name in `draft.ts`, set the crop of its window in `start.ts`, choose the scene of its clip in [start-media.mjs](../tools/start-media.mjs) and make its pictures. The tests and `pnpm check:starters` name whatever is missing.

### Adding a track system or scale

Piece geometry is in [parts.ts](../src/track/parts.ts), prices and pack sizes in [shopping.ts](../src/track/shopping.ts). The plan names its system, currently always `maerklin-c`. A second system needs its own straights, curves and turnouts there, a choice in the design and a review of the solver's clearances, which use H0 dimensions. The prices are Märklin's list prices with the date they were read. They age, so the parts list shows that date.

## Sound effects

All AI apps can choose a background with `update_project` and give a custom locomotive an `info.sound` from the [library](../src/sound/media). Old layouts get meadow sounds and an engine voice automatically. Choose `none` for a quiet background. For a new recording, Codex can use the Sound plugin when available. Claude and Claude Code may only have the built-in options. A layout works without any audio service.

After `start_scenery`, the [sounds guide](../plugin/skills/layout-yard/references/sounds.md) and its file helper explain how to attach an MP3 with `write_sound`. The four optional slots are `ambience`, `engine`, `wheels` and `horn`. Each holds up to 420 kB. The browser checks that a loop is between 0.1 and 30 seconds or a signal between 0.1 and 6 seconds. If decoding or playback validation fails, it uses the built-in sound. Changing the lead locomotive in Build gives it its own engine and signal.

The connector keeps the clips with its temporary draft. It sends a separate list of sound revisions and only the missing bytes. `get_status` lists the filenames, and `detail` for a filename lists its earlier revisions. A recording never goes through the scenery worker. An open Run page picks up a new clip without rebuilding the landscape.

The browser stores `draft.sounds` as base64 MP3 data in the same IndexedDB record as the rendered pictures. Each save merges just the changed fields, so a late picture cannot replace a new sound. The recordings stay available after the link expires. Downloading the layout includes the recordings, and deleting the local layout removes its copy. Clearing this site's browser data also clears the local copy, so download a file before switching devices.

When a layout becomes a starter, [the import](../tools/starter.mjs) writes attached MP3s to `src/sound/media/<id>-<slot>.mp3`. They ship as cacheable assets online and are embedded in the portable file.

## How scenery code runs

Scenery is real code, since that is what gives the built-in layouts their detail. It comes from outside, so it never runs in the page.

- [The box](../public/box.html) is an iframe with an address of its own that nobody else shares. Its [headers](../public/_headers) allow no network at all. The code runs in a [worker](../src/box/worker.ts) inside it, without a page, storage or the site's address.
- It uses [the kit](../src/box/kit.ts), which wraps the same batches, finishes, leaves and grass as the starters. Its own materials change a standard one at [fixed places](../src/box/dress.ts), so the app's light, shadows and evening keep working.
- Only [plain data](../src/box/wire.ts) comes back. The page [checks every part](../src/made/unpack.ts) and refuses what it doesn't know. Limits: two minutes (up to four when the browser runs the page slowly in the background; the skill asks for less than 40 seconds), 4 million triangles, 900 draw calls, 500 MB and 64 lamps.
- Finished meshes go through the normal renderer, shadow cache and lens, at the same speed as built-in scenery.

- Wheels and rods that a vehicle brings along are marked in that data and [turned by the app](../src/vehicles/library.ts) with the distance driven.

A model could still write a shader that is slow. When the AI app asks for a check, the page [times large surfaces](../src/made/cost.ts) on the owner's graphics card, compares them with the app's own ground and names the slow ones. The box adds which parts need the most draw calls and triangles. Neither says how a weaker device will do.

Scenery is built again each time the layout opens, which takes 3 to 4 seconds for a full one on an M-series Mac. A layout that no AI app can reach skips the search for faults.

## The connector

[A small Worker](../connector/index.ts) answers at `layoutyard.com/mcp` with [its tools](../connector/tools.ts) and passes messages to the owner's page. One Durable Object holds each draft for 30 days after its last use. The website stays a set of static files and keeps working without the connector.

Each project has two secrets: one in the value the AI app uses, one in the owner's link. The room stores only their hashes. The second follows from the first, so the AI app can repeat the link at any time. Whoever has the owner's link can see that draft, so it should be treated like a shared document link.

The owner's yes is a step in the work and not a lock. `start_scenery` records it, and `write_scenery` refuses to work before that, so that a model which forgets to ask is stopped. But the connector can't hear the conversation and relies on the model to report it. A wrong report costs some scenery code in one draft, never the owner's other layouts, their account or anything they have to pay for.

### Working while the owner is away

Building a landscape takes dozens of calls. Claude and Codex stop for a confirmation at each call of a tool that is marked as destructive, even in their automatic modes. One such tool is enough to stop a build overnight. So no tool here is destructive, and that has to stay true and not only be claimed: before a scenery file changes or goes, the room [keeps the text it had](../connector/room.ts), up to 20 versions of each file, and `restore` brings one back. A test fails if a tool gets the label.

AI apps refresh their list of tools only now and then. After a release, the connector still accepts scenery and status calls in their earlier form, so a build that is under way goes on.

Every change also comes with one plain sentence about what it does. An AI app that does ask shows it beside the code, and the owner's page shows it as progress.

### Cards in the conversation

`ask_owner` and `propose_track` show [a card](../connector/card/card.ts) in Claude and ChatGPT, by the [MCP Apps](https://modelcontextprotocol.io/docs/extensions/apps) standard that both share. The [bundler](../tools/card.mjs) puts its script and styles into one HTML text, and it loads nothing from outside. A button in a card writes a message for the owner to send, so the conversation always holds what they decided. The card also saves the answers in the room, to show them when the conversation is opened again.

Terminals show no cards. The result of each tool holds the same data as text, and tells the model to ask the questions itself there.

[Limits](../connector/limits.ts) bound the cost: 300 new projects a day for the whole service and at most 100 from one address, 600 calls a day for each project, plus limits per minute, on sizes and on processor time. The key is checked before anything else happens. Working out a track counts its steps, stops at a fixed number and has a daily total for each project.

Text from the model or a layout file is cleaned in `readDraft()` and shown as text.

## Working on it

```sh
pnpm dev
pnpm exec vite --config connector/vite.config.ts
```

The app runs at port 5187 and the connector at 5188. Links from the local connector open `http://localhost:5187`. Browser storage belongs to one address, so a draft at `localhost` isn't visible at `127.0.0.1`.

`pnpm check:made` runs landscapes, common mistakes and forged data through the box.

`pnpm check:connector` builds the example from the guides over MCP, against the built site with its published headers. It covers the questions and the track card in [a stand-in for the chat](../tools/chat.mjs), the owner's yes, the scenery check, pictures, a syntax error, the box and wrong keys. It tests a custom whistle across two tabs, a disconnected page and a downloaded layout file. Its pictures go to `.local/connector/`. Because it reads the examples from the guides, an example that no longer works fails the check.

The guides are the connector's instructions and part of the [plugin](../plugin/README.md) for Claude and Codex. When you change the kit, solver or a tool, change the guide in the same commit.

## Known limits

- Curved places aren't supported. A station needs straight rails.
- Tracks that cross at the same height become an overpass, because the solver has no crossing piece.
- The parts list covers track, turnouts, their motors and decoders, and control sets. It leaves out bridge supports, wiring, wood and scenery material.
- Clearances follow NEM 102 and own slope limits: a note above 3.5% and an error above 5%.
- Suggested real products come from the model's knowledge. The app doesn't check that they are in stock.
