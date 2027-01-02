// The 3D page of a layout that a design tool works on: new versions appear, and the tool gets
// its pictures and reports.
import * as T from 'three';
import type { Outcome } from '../box/wire.ts';
import type { Draft } from '../project/draft.ts';
import type { Answer, Ask } from '../project/messages.ts';
import type { Kept } from '../project/store.ts';
import type { OpenProject } from '../railway/projects.ts';
import { surfaces } from './cost.ts';
import { encode, look, type Stage } from './look.ts';
import { portray } from './pictures.ts';

export interface Page extends Stage {
  outcome?: Outcome;
  fallback: boolean;
  sounds: (recordings: Draft['sounds']) => void;
  building: () => boolean;
  // The plan lies over the railway.
  resting: () => boolean;
  plan: () => void;
  // Draw the owner's view again
  settle: () => void;
  state: () => { view: string; eye: number[]; center: number[]; still: boolean; paused: boolean; dusk: boolean; s: number; route?: string };
}
// What the page passes on to the railway
export interface Connected {
  change: (now: Draft) => void;
  ask: (wish: Ask) => Promise<Answer>;
  state: (state: 'on' | 'off' | 'gone') => void;
  // The owner comes back to the railway.
  wake: () => void;
}
// Draw a new version once the tool has stopped writing for this long.
const quiet = 20_000;

// Shader errors name a line of the finished program, so show the text of that line.
export function watchShaders(renderer: T.WebGLRenderer) {
  const errors = new Set<string>();
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    let found = false;
    for (const shader of [vertex, fragment]) {
      const log = gl.getShaderInfoLog(shader) ?? '',
        lines = (gl.getShaderSource(shader) ?? '').split('\n');
      for (const [, line, text] of log.matchAll(/ERROR: \d+:(\d+): (.*)/g)) {
        found = true;
        errors.add('GLSL: ' + text.trim() + ' in the line: ' + (lines[Number(line) - 1] ?? '').trim().slice(0, 200));
      }
    }
    if (!found) errors.add('GLSL: ' + (gl.getProgramInfoLog(program) ?? 'The shader does not link.').trim().slice(0, 300));
  };
  return errors;
}

export function connect(kept: Kept, project: OpenProject, errors: Set<string>, page: Page): Connected {
  const drawn = kept.draft!,
    who = drawn.by ?? 'Your AI app',
    them = drawn.by ?? 'your AI app';
  let draft = drawn,
    timer = 0,
    compiled = false,
    slow: string[] = [];
  const notice = document.createElement('div');
  notice.id = 'notice';
  notice.setAttribute('role', 'status');
  document.body.append(notice);
  function tell(text: string, action?: { name: string; run: () => void }) {
    notice.textContent = text;
    if (!action) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = action.name;
    b.onclick = action.run;
    notice.append(b);
  }
  // The same picture after a reload, with the new scenery in it
  function again() {
    const { view, eye, center, still, paused, dusk, s, route } = page.state();
    const query = new URLSearchParams({ layout: project.id, view, s: s.toFixed(2) });
    if (view === 'free') query.set('cam', [...eye, ...center].map((n) => n.toFixed(2)).join(','));
    if (route && project.line.routes.length > 1) query.set('route', route);
    if (still) query.set('still', '');
    if (paused) query.set('paused', '');
    if (dusk) query.set('dusk', '');
    location.replace('?' + query);
  }
  const sceneryOf = (d: Draft) => JSON.stringify([d.files, d.setting, d.approved]);
  const shown = sceneryOf(drawn);
  const old = () => sceneryOf(draft) !== shown;
  const connected: Connected = {
    change(now) {
      const news = now.latest !== draft.latest && now.latest;
      draft = now;
      page.sounds(now.sounds);
      clearTimeout(timer);
      if (!old() || page.resting()) return;
      if (page.building()) return tell('New scenery is ready.', { name: 'Show it', run: again });
      tell(news ? who + ': ' + news : 'New scenery from ' + them + '…');
      timer = window.setTimeout(() => {
        if (!page.building() && !page.resting()) again();
      }, quiet);
    },
    async ask(wish) {
      if (old()) {
        if (page.building()) return { error: 'The owner is changing the layout in Build. Ask them to go back to Play.' };
        // The question comes again after the page has the new version.
        again();
        // A background browser can defer the first navigation.
        setTimeout(again, 9000);
        return new Promise(() => {});
      }
      if (wish.kind === 'check') return check();
      if (!Object.keys(draft.files).length) return { error: 'There is no scenery yet.' };
      if (page.outcome && 'error' in page.outcome)
        return { error: 'The scenery could not be built. ' + fault(page.outcome) };
      try {
        const { canvas, text } = look(page, project, wish);
        return { picture: encode(canvas), text: text + ' Revision ' + draft.revision + '.' };
      } finally {
        page.settle();
      }
    },
    state(state) {
      if (state === 'gone') tell('');
    },
    wake() {
      if (old()) again();
    },
  };

  const fault = ({ error, file, line }: Extract<Outcome, { error: string }>) =>
    (file ? file + (line ? ':' + line : '') + ': ' : '') + error;
  function check(): Answer {
    const { outcome } = page;
    if (!outcome)
      return {
        ok: false,
        notes: [
          Object.keys(draft.files).length
            ? 'The owner has not agreed to this version of the track yet. Call start_scenery after their yes.'
            : 'There is no scenery yet. Write landscape.js first.',
        ],
      };
    if ('error' in outcome) return { ok: false, notes: [fault(outcome), ...outcome.notes] };
    if (!compiled) {
      page.renderer.compile(page.scene, page.nav.camera);
      // Programs report their errors when they are used for the first time.
      for (const program of page.renderer.info.programs ?? []) program.getUniforms();
      if (!errors.size)
        slow = surfaces(page.renderer, page.scene, page.scene, new T.Vector3(0.3, 0.75, 1)).map(
          ({ name, times }) =>
            `Slow surface: “${name}” takes ${times.toFixed(1)} times as long to draw as the app's own ground. Use fewer noise layers, and put those that show only up close or in one place inside an if.`,
        );
      compiled = true;
    }
    const { problems, notes, milliseconds, drawn: size } = outcome.pack.report;
    const wrong = [...problems, ...errors];
    for (const { id, follow } of project.look.cameras.shots) {
      if (follow && page.nav.travel?.(follow, new T.Vector3()) === undefined)
        wrong.push(`The camera "${id}" has no moving subject "${follow}". Give a travel or walk this tag in landscape.js, or change the view's follow setting.`);
    }
    return {
      ok: !wrong.length,
      notes: [
        ...wrong,
        `Built in ${(milliseconds / 1000).toFixed(1)} s${outcome.slower ? `, while the owner's browser ran about ${Math.max(2, Math.round(outcome.slower))} times slower than usual, as it does behind other windows. That is no reason to build less` : ''}: ${size.calls} draw calls, ${(size.triangles / 1e6).toFixed(2)} million triangles, ${Math.round(size.megabytes)} MB.`,
        ...slow,
        ...notes,
      ],
    };
  }

  if (page.outcome && 'error' in page.outcome) {
    const text = fault(page.outcome);
    const view = page.fallback ? 'Showing the last working scenery.' : 'The table is bare for now.';
    tell(`${view} ${who} can correct the new scenery.`, {
      name: 'Copy the error',
      run: () => void navigator.clipboard.writeText(text),
    });
  } else if (!page.outcome)
    tell(
      drawn.approved === drawn.track!.revision
        ? `${who} is making the scenery. It appears here.`
        : 'The scenery appears here once you have agreed to the track in your chat.',
      { name: 'See the plan', run: page.plan },
    );
  else if (!drawn.files['landscape.js'])
    tell(`${who} is making the scenery. It appears here.`);
  else if (kept.pictures?.revision !== drawn.revision)
    // Pictures for the start page, once nothing else is going on
    setTimeout(() => {
      if (!page.building() && !document.hidden && !old()) void portray(kept.id, page, project, drawn.revision).catch(console.warn);
    }, 6000);
  return connected;
}
