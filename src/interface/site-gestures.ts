import type { Copy, Pose } from '../railway/layout.ts';
import type { PlacementView } from '../render/placement.ts';
import { $ } from './workspace.ts';

interface Hooks {
  active: () => boolean;
  draft: () => Copy | undefined;
  selected: () => Copy | undefined;
  move: (x: number, z: number, yaw: number) => void;
  pick: (id?: string) => void;
  begin: (id: string) => void;
  rotate: (backwards: boolean) => void;
}
interface Gesture {
  pointer: number;
  x: number;
  y: number;
  id?: string;
  start?: Pose;
  dx: number;
  dy: number;
  dragging: boolean;
}

// Reserve drags that start on the model for moving. OrbitControls keeps the
// empty canvas, secondary drag, scroll and pinch. A short ground tap moves
// a preview, but never applies a change without confirmation.
export function siteGestures(canvas: HTMLCanvasElement, view: PlacementView, hooks: Hooks) {
  let pending: Gesture | undefined;
  const stop = (e: PointerEvent) => {
    e.stopImmediatePropagation();
    e.preventDefault();
  };
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!hooks.active() || e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey) return;
      if (!e.isPrimary) {
        pending = undefined;
        return;
      }
      const draft = hooks.draft();
      const id = view.hit(e.clientX, e.clientY);
      const draggable = id && (!draft || id === draft.id);
      pending = { pointer: e.pointerId, x: e.clientX, y: e.clientY, id, dx: 0, dy: 0, dragging: false };
      if (draggable) {
        stop(e);
        canvas.setPointerCapture(e.pointerId);
        canvas.focus({ preventScroll: true });
      } else pending.id = undefined;
    },
    true,
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      const cur = pending;
      if (!cur || cur.pointer !== e.pointerId || !hooks.active()) return;
      if (Math.hypot(e.clientX - cur.x, e.clientY - cur.y) < 4 && !cur.dragging) return;
      if (!cur.id) {
        pending = undefined;
        return;
      }
      stop(e);
      if (!cur.dragging) {
        hooks.begin(cur.id);
        const item = hooks.draft();
        if (!item?.pose) {
          pending = undefined;
          return;
        }
        cur.start = item.pose;
        const foot = view.screen(cur.start);
        cur.dx = cur.x - foot.x;
        cur.dy = cur.y - foot.y;
        cur.dragging = true;
        canvas.classList.add('carrying');
      }
      // Intersect the original grab plane, so moving over a raised foundation
      // doesn't push the model away from the pointer on every frame.
      const p = view.point(e.clientX - cur.dx, e.clientY - cur.dy, cur.start!.y);
      if (p) hooks.move(p.x, p.z, cur.start!.yaw);
    },
    true,
  );
  canvas.addEventListener(
    'pointerup',
    (e) => {
      const cur = pending;
      if (!cur || cur.pointer !== e.pointerId) return;
      pending = undefined;
      canvas.classList.remove('carrying');
      if (!hooks.active()) return;
      if (cur.id) stop(e);
      if (cur.dragging || Math.hypot(e.clientX - cur.x, e.clientY - cur.y) > 6) return;
      const draft = hooks.draft();
      if (!draft) hooks.pick(cur.id);
      else if (!cur.id) {
        const p = view.point(e.clientX, e.clientY);
        if (p) hooks.move(p.x, p.z, draft.pose!.yaw);
      }
    },
    true,
  );
  const release = () => {
    pending = undefined;
    canvas.classList.remove('carrying');
  };
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);

  const handle = $('rotation-handle');
  let rotate:
    { pointer: number; start: Pose; angle: number; x: number; y: number; turned: boolean } | undefined;
  let suppressClick = false;
  function bearing(e: PointerEvent, pose: Pose) {
    const p = view.point(e.clientX, e.clientY, pose.y);
    return p ? Math.atan2(p.x - pose.x, p.z - pose.z) : 0;
  }
  handle.onpointerdown = (e) => {
    const current = hooks.draft() ?? hooks.selected();
    if (!current?.pose || e.button !== 0 || !e.isPrimary) return;
    suppressClick = false;
    rotate = {
      pointer: e.pointerId,
      start: current.pose,
      angle: bearing(e, current.pose),
      x: e.clientX,
      y: e.clientY,
      turned: false,
    };
    handle.setPointerCapture(e.pointerId);
  };
  handle.onpointermove = (e) => {
    const cur = rotate;
    if (!cur || cur.pointer !== e.pointerId || !hooks.active()) return;
    if (!cur.turned && Math.hypot(e.clientX - cur.x, e.clientY - cur.y) < 4) return;
    if (!cur.turned && !hooks.draft()) hooks.begin(hooks.selected()!.id);
    cur.turned = true;
    const { x, z, yaw } = cur.start;
    const unit = Math.PI / (e.shiftKey ? 180 : 36);
    hooks.move(x, z, yaw + Math.round((bearing(e, cur.start) - cur.angle) / unit) * unit);
  };
  handle.onpointerup = () => {
    suppressClick = !!rotate?.turned;
    rotate = undefined;
  };
  handle.onpointercancel = () => {
    rotate = undefined;
  };
  handle.onclick = (e) => {
    if (!suppressClick || !e.detail) hooks.rotate(e.shiftKey);
    suppressClick = false;
  };
  window.addEventListener('blur', release);
}
