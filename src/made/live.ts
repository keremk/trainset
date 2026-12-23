// The 3D page of a layout that a design tool works on: new versions appear, the tool gets
// its pictures and reports, and the owner can ask for changes.
import * as T from 'three';
import type { Outcome } from '../box/wire.ts';
import { modal, modalHead, type UiDialogElement } from '../interface/controls.ts';
import { layoutUrl } from '../interface/layouts.ts';
import type { Draft } from '../project/draft.ts';
import { follow } from '../project/live.ts';
import type { Answer } from '../project/messages.ts';
import type { Kept } from '../project/store.ts';
import type { OpenProject } from '../railway/projects.ts';
import { surfaces } from './cost.ts';
import { encode, look, type Stage } from './look.ts';
import { portray } from './pictures.ts';

export interface Page extends Stage {
  outcome?: Outcome;
  building: () => boolean;
  // Draw the owner's view again
  settle: () => void;
  state: () => { view: string; eye: number[]; center: number[]; still: boolean; dusk: boolean; s: number; route?: string };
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

export function connect(kept: Kept, project: OpenProject, errors: Set<string>, page: Page) {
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
    const { view, eye, center, still, dusk, s, route } = page.state();
    const query = new URLSearchParams({ layout: project.id, view, s: s.toFixed(2) });
    if (view === 'free') query.set('cam', [...eye, ...center].map((n) => n.toFixed(2)).join(','));
    if (route && project.line.routes.length > 1) query.set('route', route);
    if (still) query.set('still', '');
    if (dusk) query.set('dusk', '');
    location.replace('?' + query);
  }
  const track = () => location.assign(layoutUrl(project.id, 'track'));
  const sceneryOf = (d: Draft) => JSON.stringify([d.files, d.setting, d.title, d.approved]);
  const shown = sceneryOf(drawn);
  const old = () => sceneryOf(draft) !== shown;
  const live = kept.key
    ? follow(kept, {
        change(now) {
          draft = now;
          if (now.track?.revision !== drawn.track!.revision) return track();
          clearTimeout(timer);
          if (!old()) return;
          if (page.building()) return tell('New scenery is ready.', { name: 'Show it', run: again });
          tell('New scenery from ' + them + '…');
          timer = window.setTimeout(() => {
            if (!page.building()) again();
          }, quiet);
        },
        async ask(wish): Promise<Answer> {
          if (old() || draft.track?.revision !== drawn.track!.revision) {
            if (page.building()) return { error: 'The owner is changing the layout in Build. Ask them to go back to Run.' };
            // The question comes again after the page has the new version.
            if (draft.track?.revision === drawn.track!.revision) {
              again();
              setInterval(again, 9000);
            }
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
      })
    : undefined;

  const fault = ({ error, file, line }: Extract<Outcome, { error: string }>) =>
    (file ? file + (line ? ':' + line : '') + ': ' : '') + error;
  function check(): Answer {
    const { outcome } = page;
    if (!outcome)
      return {
        ok: false,
        notes: [
          Object.keys(draft.files).length
            ? 'The owner has not approved this version of the track yet.'
            : 'There is no scenery yet. Write landscape.js first.',
        ],
      };
    if ('error' in outcome) return { ok: false, notes: [fault(outcome) + (/ seconds\. /.test(outcome.error) ? ' If it was quicker before, the computer was busy: check again.' : ''), ...outcome.notes] };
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
    return {
      ok: !wrong.length,
      notes: [
        ...wrong,
        `Built in ${(milliseconds / 1000).toFixed(1)} s: ${size.calls} draw calls, ${(size.triangles / 1e6).toFixed(2)} million triangles, ${Math.round(size.megabytes)} MB.`,
        ...slow,
        ...notes,
      ],
    };
  }

  if (page.outcome && 'error' in page.outcome) {
    const text = fault(page.outcome);
    tell(`The scenery has a mistake in it, so the table is bare. ${who} can find and correct it.`, {
      name: 'Copy the error',
      run: () => void navigator.clipboard.writeText(text),
    });
  } else if (!page.outcome)
    tell(
      drawn.approved === drawn.track!.revision
        ? `${who} is making the scenery. It appears here.`
        : 'Approve the track first. Then the scenery appears here.',
      { name: 'Track plan', run: track },
    );
  else if (kept.pictures?.revision !== drawn.revision)
    // Pictures for the start page, once nothing else is going on
    setTimeout(() => {
      if (!page.building() && !document.hidden && !old()) void portray(kept.id, page, project, drawn.revision).catch(console.warn);
    }, 6000);

  // ---- Ask for changes without leaving the page
  if (!live) return;
  const tools = document.querySelector('#desk .bar-tools')!;
  tools.insertAdjacentHTML(
    'afterbegin',
    `<button type="button" id="open-wish" class="track-view">Ask for changes</button>`,
  );
  document.getElementById('desk')!.insertAdjacentHTML(
    'beforeend',
    modal(
      'wish-dialog',
      `${modalHead('Ask for changes', 'close-wish', 'Close')}
      <form id="scenery-wish"><label for="scenery-text">What should ${them} change?</label>
        <textarea id="scenery-text" rows="4" maxlength="2000" placeholder="More cherry trees by the river, and lights in the windows in the evening."></textarea>
        <p id="scenery-reply" role="status"></p>
        <div class="actions"><button class="primary">Send</button></div></form>`,
      '#scenery-text',
    ),
  );
  const dialog = document.getElementById('wish-dialog') as UiDialogElement,
    text = document.getElementById('scenery-text') as HTMLTextAreaElement,
    reply = document.getElementById('scenery-reply')!;
  document.getElementById('open-wish')!.onclick = () => (dialog.open = true);
  document.getElementById('scenery-wish')!.onsubmit = async (event) => {
    event.preventDefault();
    const wish = text.value.trim();
    if (!wish) return;
    if (live.request(wish)) {
      text.value = '';
      dialog.open = false;
      tell(`Sent. If ${them} has stopped, tell it to go on.`);
      return;
    }
    const copied = await navigator.clipboard.writeText(wish).then(
      () => true,
      () => false,
    );
    reply.textContent = copied ? 'Not connected. Your words are copied, so you can paste them into your chat.' : 'Not connected. Write in your chat instead.';
  };
}
