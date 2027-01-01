import { tabler } from './tabler.ts';

const drawing = {
  ...tabler,
  up: tabler.chevronUp,
  left: tabler.rotate,
  right: '<path d="M19.95 11a8 8 0 1 0 -.5 4m.5 5v-5h-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.4M12 7.7v.1"/>',
  prev: '<path d="m15 6-6 6 6 6"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
  free: '<ellipse cx="12" cy="12" rx="10" ry="4.3" transform="rotate(-34 12 12)"/><circle cx="12" cy="12" r="6.8"/><circle cx="19.3" cy="6.9" r="1.6" fill="currentColor"/>',
  follow:
    '<path d="M3 19h18M4 13h16l-1-3h-5V5H6v8M4 5h11M16 10V7h2v3M5 13v2m14-2v2"/><circle cx="8" cy="15.5" r="2.5"/><circle cx="16" cy="15.5" r="2.5"/>',
  cab: '<path d="m8 3-5 18m13-18 5 18M6 17h12M7.5 12h9M9 8h6M10 5h4"/>',
  platform: '<path d="M2 9l10-6 10 6M5 8v12h14V8M9 20v-6h6v6"/><circle cx="12" cy="9" r="2"/>',
  piste: '<path d="m2 18 7-13 4 7 3-4 6 10H2Zm4-7 3 2 3-2m2 1 3 2 2-1"/>',
  bridge: '<path d="M2 8h20M2 11h20M3 8V5m6 3V5m6 3V5m6 3V5M2 18c0-7 10-7 10 0 0-7 10-7 10 0M3 21h18"/>',
  spot: '<path d="M3 8h4l2-3h6l2 3h4v11H3Z"/><circle cx="12" cy="13" r="3.6"/>',
  layout: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  play: '<path stroke="none" fill="currentColor" d="M6.5 4.8q0-2 2-1l12 7q1.9 1.2 0 2.4l-12 7q-2 1-2-1Z"/>',
  pause:
    '<rect x="5.6" y="4.1" width="4.4" height="15.8" rx="1.3" fill="currentColor" stroke="none"/><rect x="14" y="4.1" width="4.4" height="15.8" rx="1.3" fill="currentColor" stroke="none"/>',
  stop: '<rect x="5.2" y="5.2" width="13.6" height="13.6" rx="2.2" fill="currentColor" stroke="none"/>',
  points: '<path d="M5 21V3M5 15c0-6 12-4 12-12M2.5 18h5M2.5 8.5h5"/><circle cx="18" cy="17" r="3.4"/>',
  replay: '<path d="M4 10a8 8 0 1 1 .8 6M4 4v6h6"/><path d="M10.5 9.2v5.6l4.6-2.8z" fill="currentColor"/>',
  reverse: '<path d="M5 7h15l-4-4M19 17H4l4 4"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM15.5 9a4 4 0 0 1 0 6M18.5 6a8 8 0 0 1 0 12"/>',
  muted: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9.5l5 5m0-5-5 5"/>',
  horn: '<path d="M2 10h5c3 0 6-1 9-4v12c-3-3-6-4-9-4H2zM5 10v4M16 5v14M19 11l2-1m-2 3 2 1"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.2a2.8 2.8 0 1 1 4.7 2c-1 .9-2 1.3-2 2.8M12 17v.1"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  shrink: '<path d="M9 4v5H4m11-5v5h5M9 20v-5H4m11 5v-5h5"/>',
  sun: '<circle cx="12" cy="12" r="4.4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5m0-15.6-1.5 1.5M5.7 18.3l-1.5 1.5"/>',
  moon: '<path d="M20.7 14.3A9 9 0 1 1 9.7 3.2a7.4 7.4 0 0 0 11 11.1z"/><path d="M17 3v6m-3-3h6"/>',
  // The seasons of the table
  tree: '<path d="M12 22v-9m0 4.4 3.4-3M12 2.6a5.7 5.7 0 0 1 5.4 7.6A4.4 4.4 0 0 1 14.6 17H9.4a4.4 4.4 0 0 1-2.8-6.8A5.7 5.7 0 0 1 12 2.6Z"/>',
  leaf: '<path d="M6.2 17.8C2.6 10.4 9 3.6 20.6 3.4 21 15 13.6 21.4 6.2 17.8Z"/><path d="M3 21 14.2 9.8"/>',
  flake:
    '<path d="M12 2v20M3.34 7l17.32 10M20.66 7 3.34 17M9.3 3.6 12 6.2l2.7-2.6M9.3 20.4 12 17.8l2.7 2.6M3.5 10.7l3.6-1-1-3.6M20.5 13.3l-3.6 1 1 3.6M20.5 10.7l-3.6-1 1-3.6M3.5 13.3l3.6 1-1 3.6"/>',
  drop: '<path d="M12 2.5c4.3 5 6.6 8.5 6.6 12a6.6 6.6 0 0 1-13.2 0c0-3.5 2.3-7 6.6-12Z"/><path d="M8.9 14.8a3.2 3.2 0 0 0 3.1 3.2"/>',
  focus:
    '<circle cx="12" cy="12" r="9.5"/><path d="m7 4 5 4h8M3 10l5-2m4 0-5 8m-3 0h12l2-5m-2 5 1 4m-9-4v4"/>',
  hidden:
    '<path d="M2 12Q11-2 22 12 12 26 2 12Z"/><circle cx="12" cy="12" r="3.3"/><path d="M4 3l16 18"/>',
  show: '<path d="M2 12Q11-2 22 12 12 26 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  spark: '<path d="M11 3.5q1.2 7.3 8.5 8.5-7.3 1.2-8.5 8.5-1.2-7.3-8.5-8.5Q9.8 10.8 11 3.5Z"/><path d="M19.5 2.5v4m-2-2h4"/>',
  // The choices of the View menu
  sliders: '<path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
  print: '<path d="M7 9V4h10v5M7 17H4v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6h-3M7 14h10v6H7z"/>',
  pencil: '<path d="m4 20 1-5L16.5 3.5l4 4L9 19zM14 6l4 4"/>',
  reset: '<path d="M4 10a8 8 0 1 1 .8 6M4 4v6h6"/>',
  steam:
    '<path d="M4 16h15l2 2M5 15V7h7v8M4 7h9m-1 4h7v5m-2-5V7m-1 0h2m-2-3c-3-2-4 1-8-1M2 21h20"/><circle cx="7" cy="18.2" r="2.2"/><circle cx="15" cy="18.2" r="2.2"/>',
};
export type Icon = keyof typeof drawing;
export const viewIcon = (view: string) => icon(view in drawing ? (view as Icon) : 'spot');
export function icon(name: Icon) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
    drawing[name] +
    '</svg>'
  );
}
