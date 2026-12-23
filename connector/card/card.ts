// What an AI app shows inside a conversation: the questions before the first track, and the
// track itself. It uses the MCP Apps standard, which Claude and ChatGPT share.
import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
  type McpUiHostContext,
} from '@modelcontextprotocol/ext-apps';
import { answered, metres, type Answers, type Form, type Question, type Table } from './form.ts';

interface State {
  form?: number;
  answers?: Answers;
  track?: number;
  agreed?: number;
}
interface Track {
  title: string;
  version: number;
  link?: string;
  facts: Record<string, string>;
}
type Shown = ({ card: 'questions' } & Form) | ({ card: 'track' } & Track);

const root = document.getElementById('card')!;
const app = new App({ name: 'Layout Yard', version: '1.0.0' }, {});
let project = '';

// Everything here came through a model, so it only ever becomes text.
function make<K extends keyof HTMLElementTagNameMap>(
  name: K,
  props: Record<string, unknown> = {},
  ...inside: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const it = document.createElement(name);
  Object.assign(it, props);
  it.append(...inside);
  return it;
}
function draw(name: string, props: Record<string, string | number>, ...inside: Node[]) {
  const it = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(props)) it.setAttribute(key, String(value));
  it.append(...inside);
  return it;
}

async function state(answers?: Answers & { number: number }): Promise<State | undefined> {
  try {
    const { isError, structuredContent } = await app.callServerTool({
      name: 'card_state',
      arguments: { project, ...(answers ? { answers } : {}) },
    });
    return isError ? undefined : (structuredContent as State);
  } catch {
    return;
  }
}
// The app may send the text at once, ask first, or put it in the message box. It doesn't say which.
async function send(text: string) {
  const { isError } = await app
    .sendMessage({ role: 'user', content: [{ type: 'text', text }] })
    // Without an answer in time, the message can still have arrived.
    .catch(() => ({ isError: false }));
  return isError
    ? 'This app didn’t take the message. Write it in the chat instead.'
    : 'Sent to the chat. If it’s waiting in your message box, send it from there.';
}

// ---- The questions
const reach = { width: [600, 6000], depth: [300, 2200] } as const;
const sizes: [string, Table][] = [
  ['Small', { width: 1800, depth: 1000 }],
  ['Medium', { width: 2400, depth: 1200 }],
  ['Large', { width: 3000, depth: 1500 }],
  ['Room', { width: 4500, depth: 2000 }],
];
// R1 curves need this much depth to turn a train round.
const turning = 850;
const feet = (mm: number) => {
  const inches = Math.round(mm / 25.4);
  return `${Math.floor(inches / 12)} ft ${inches % 12} in`;
};

// Seen from above in centimetres, with a person and a train for comparison
function plan({ width, depth }: Table) {
  const [w, d] = [width / 10, depth / 10];
  const [cx, base] = [330, 234];
  const cars = [22, 27, 27, 27];
  let x = cx - Math.min(w / 2 - 6, 53);
  return draw(
    'svg',
    { viewBox: '0 0 660 290', role: 'img', 'aria-label': `A table of ${metres({ width, depth })} beside a person, to scale` },
    draw('rect', { class: 'table', x: cx - w / 2, y: base - d, width: w, height: d, rx: 5 }),
    ...cars.flatMap((length, i) => {
      const at = x;
      x += length + 1;
      return x > cx + w / 2 - 4 ? [] : [draw('rect', { class: i ? 'coach' : 'engine', x: at, y: base - 15, width: length, height: 4.5, rx: 1.4 })];
    }),
    draw('ellipse', { class: 'person', cx, cy: base + 32, rx: 24, ry: 13 }),
    draw('circle', { class: 'head', cx, cy: base + 30, r: 9.5 }),
  );
}
function tableField(form: Form, answers?: Answers) {
  const fits = (side: keyof Table, mm: number) => Math.min(reach[side][1], Math.max(reach[side][0], Math.round(mm / 50) * 50));
  let any = !!answers && !answers.table;
  const size = { width: fits('width', form.table.width), depth: fits('depth', form.table.depth), ...answers?.table };
  const picture = make('div', { className: 'plan' }),
    words = make('output'),
    note = make('p', { className: 'note' });
  const slider = (side: keyof Table, label: string) =>
    make('input', { type: 'range', id: side, min: String(reach[side][0]), max: String(reach[side][1]), step: '50', ariaLabel: label });
  const width = slider('width', 'Width from left to right'),
    depth = slider('depth', 'Depth from front to back');
  const chips = [
    ...sizes.map(([name, table]) => ({ chip: make('button', { type: 'button' }, name), table })),
    { chip: make('button', { type: 'button' }, 'Any that fits'), table: undefined },
  ];
  const update = () => {
    for (const { chip, table } of chips)
      chip.ariaPressed = String(table ? !any && table.width === size.width && table.depth === size.depth : any);
    width.value = String(size.width);
    depth.value = String(size.depth);
    picture.replaceChildren(plan(size));
    box.classList.toggle('any', any);
    words.textContent = any ? 'As large as the track needs' : metres(size);
    note.textContent = any
      ? 'The table follows from the track.'
      : `${feet(size.width)} × ${feet(size.depth)}. The person and the train are to scale.` +
        (size.depth < turning ? ' Too narrow for trains to turn round, so the line runs from end to end.' : '');
  };
  for (const { chip, table } of chips)
    chip.onclick = () => {
      any = !table;
      if (table) Object.assign(size, table);
      update();
    };
  for (const [side, input] of [['width', width], ['depth', depth]] as const)
    input.oninput = () => {
      any = false;
      size[side] = +input.value;
      update();
    };
  const box = make(
    'fieldset',
    { className: 'size' },
    make('legend', {}, 'How large is the table?'),
    make('div', { className: 'chips' }, ...chips.map((c) => c.chip)),
    picture,
    make('p', { className: 'measure' }, words, note),
    make('label', {}, make('span', {}, 'Width'), width),
    make('label', {}, make('span', {}, 'Depth'), depth),
  );
  update();
  return { box, value: () => (any ? undefined : { ...size }) };
}
function questionField({ id, question, options, suggested, several }: Question, answer?: string[]) {
  const chosen = new Set(answer ?? suggested);
  // An answer in the owner's own words
  const own = [...chosen].find((label) => !options.some((o) => o.label === label)) ?? '';
  const other = make('input', { type: 'text', maxLength: 160, value: own, placeholder: 'In your words', ariaLabel: question + ' In your words', hidden: !own });
  const more = make('button', { type: 'button' }, 'Something else');
  let mine = !!own;
  chosen.delete(own);
  const chips = options.map(({ label, note }) => ({
    label,
    chip: make('button', { type: 'button' }, label, ...(note ? [make('small', {}, note)] : [])),
  }));
  const update = () => {
    for (const { label, chip } of chips) chip.ariaPressed = String(chosen.has(label));
    more.ariaPressed = String(mine);
    other.hidden = !mine;
  };
  for (const { label, chip } of chips)
    chip.onclick = () => {
      if (several) chosen[chosen.has(label) ? 'delete' : 'add'](label);
      else {
        chosen.clear();
        chosen.add(label);
        mine = false;
      }
      update();
    };
  more.onclick = () => {
    mine = !mine || !several;
    if (mine && !several) chosen.clear();
    update();
    if (mine) other.focus();
  };
  update();
  return {
    id,
    box: make(
      'fieldset',
      { className: options.some((o) => o.note) ? 'wide' : '' },
      make('legend', {}, question),
      make('div', { className: 'chips' }, ...chips.map((c) => c.chip), more),
      other,
    ),
    value: () => [...chosen, ...(mine && other.value.trim() ? [other.value.trim()] : [])],
  };
}
function questions(form: Form, before?: Answers) {
  const table = tableField(form, before),
    fields = form.questions.map((q) => questionField(q, before?.choices[q.id])),
    status = make('p', { id: 'status', role: 'status' }, before ? 'You have answered. You can change it and send it again.' : ''),
    go = make('button', { type: 'button', className: 'main' }, before ? 'Send again' : 'Design my track');
  // Not a real form: the frame around a card may not send any.
  const sheet = make(
    'section',
    {},
    make('header', {}, make('h1', {}, form.title), make('p', {}, form.understood)),
    table.box,
    ...fields.map((f) => f.box),
    make('footer', {}, status, go),
  );
  go.onclick = async () => {
    go.disabled = true;
    const answers: Answers = { table: table.value(), choices: Object.fromEntries(fields.map((f) => [f.id, f.value()])) };
    const now = await state();
    if (now?.form && now.form > form.number) status.textContent = 'There are newer questions further down in the chat.';
    else {
      // The message holds everything, so a failed copy on the server does no harm.
      void state({ ...answers, number: form.number });
      status.textContent = await send(['My answers for ' + form.title + ':', ...answered(form, answers).map((line) => '- ' + line)].join('\n'));
      go.textContent = 'Send again';
    }
    go.disabled = false;
  };
  root.replaceChildren(sheet);
}

// ---- The track
const wanted = ['Table', 'Track length', 'Turnouts', 'Longest train', 'C Track pieces'];
function track({ title, version, link, facts }: Track, picture?: string) {
  const status = make('p', { id: 'status', role: 'status' }, 'Want something different? Write it in the chat.'),
    yes = make('button', { type: 'button', className: 'main' }, 'Build the scenery'),
    open = make('button', { type: 'button' }, 'Open in 3D');
  const settle = (now?: State) => {
    const newer = !!now?.track && now.track > version,
      agreed = now?.agreed === version;
    if (newer) status.textContent = `Version ${now.track} is further down in the chat.`;
    else if (agreed) status.textContent = 'You agreed to this track. The scenery appears in Layout Yard.';
    if (newer || agreed) yes.hidden = true;
    return newer || agreed;
  };
  yes.onclick = async () => {
    yes.disabled = true;
    if (!settle(await state())) status.textContent = await send(`I like track version ${version}. Go ahead and build the scenery.`);
    yes.disabled = false;
  };
  open.onclick = async () => {
    const { isError } = await app.openLink({ url: link! }).catch(() => ({ isError: true }));
    if (isError) status.textContent = 'This app can’t open the page. Use the link in the chat.';
  };
  root.replaceChildren(
    make(
      'article',
      {},
      make('header', {}, make('h1', {}, title), make('p', {}, 'Track version ' + version)),
      ...(picture ? [make('img', { src: picture, alt: 'The track from above' })] : []),
      make(
        'dl',
        {},
        ...wanted.filter((label) => facts[label]).map((label) => make('div', {}, make('dt', {}, label), make('dd', {}, facts[label]))),
      ),
      make('footer', {}, status, ...(link ? [open] : []), yes),
    ),
  );
  void state().then(settle);
}

// ---- The conversation around it
function dress(context?: McpUiHostContext) {
  if (context?.theme) applyDocumentTheme(context.theme);
  if (context?.styles?.variables) applyHostStyleVariables(context.styles.variables);
  if (context?.styles?.css?.fonts) applyHostFonts(context.styles.css.fonts);
  const { top = 0, right = 0, bottom = 0, left = 0 } = context?.safeAreaInsets ?? {};
  root.style.padding = [top, right, bottom, left].map((side) => side + 'px').join(' ');
}
app.ontoolinput = ({ arguments: input }) => {
  project = String(input?.project ?? '');
};
app.ontoolresult = ({ content, structuredContent, isError }) => {
  const shown = structuredContent as Shown | undefined;
  if (isError || !shown?.card) {
    const text = content?.find((c) => c.type === 'text')?.text ?? '';
    // Some errors are data for the model.
    root.replaceChildren(make('p', { className: 'note' }, /^[{[]/.test(text) ? 'This track doesn’t work yet.' : text));
    return;
  }
  if (shown.card === 'track') {
    const image = content?.find((c) => c.type === 'image');
    track(shown, image && `data:${image.mimeType};base64,${image.data}`);
    return;
  }
  questions(shown);
  void state().then((now) => {
    // Opened again later: show what the owner had chosen.
    if (now?.form === shown.number && now.answers) questions(shown, now.answers);
  });
};
app.ontoolcancelled = () => root.replaceChildren();
app.onhostcontextchanged = (change) => dress({ ...app.getHostContext(), ...change });
void app.connect().then(() => dress(app.getHostContext()));
