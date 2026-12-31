// What one draft and one day may use. These keep the cost of the connector bounded.
// Projects for the whole service, and how many of them one address may start. Calls and
// solving steps for each project: a step is one combination of rails that the solver tries. A rich
// track takes up to six million, and a million take up to half a second.
export const perDay = { projects: 300, share: 100, calls: 600, steps: 400e6 };
// Models, trains and tables that go from Build to an AI app. They need no track, so they cost far less.
export const benches = { projects: 1500, share: 200, keepDays: 7, code: 30 * 60_000 };
// Messages from one of the owner's pages
export const perMinute = 240;
export const keepDays = 30;
// Revisions per file and total characters per group. Scenery and sounds each have their own budget.
export const earlier = { versions: 20, total: 10_000_000 };
// Pages that follow a draft, and connections that haven't shown their key yet
export const sockets = 6;
export const strangers = 12;
export const greeting = 10_000;
// How long a tool waits for a page, and how long a page may be gone while it builds a new version.
// In the background a large layout takes over a minute.
export const answerWait = 50_000;
export const returnWait = 150_000;
// A picture from the app, as base64
export const pictureSize = 1_400_000;
export const day = 86_400_000;
export const today = () => Math.floor(Date.now() / day);
