import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { clamp, PI, smooth } from './kit.ts';
import { track, railTop, type Frame } from '../railway/line.ts';
import type { Train } from '../vehicles/train.ts';
import type { Cameras } from '../project/format.ts';

// Every layout has these four. Its own shots have names from the project.
export type View = 'free' | 'follow' | 'cab' | 'layout' | (string & {});
export function viewsFor({ shots }: Cameras): readonly View[] {
  const own = shots.map((shot) => shot.id);
  return ['free', 'follow', 'cab', ...own.slice(0, 2), 'layout', ...own.slice(2)];
}
const up = new T.Vector3(0, 1, 0);
const center = new T.Vector3(),
  v = new T.Vector3(),
  delta = new T.Vector3();

export interface Aim {
  center: T.Vector3;
  offset: T.Vector3;
  fov: number;
}
type FollowShot = {
  heading: number;
  bearing: number;
  tilt: number;
  range: number;
  trail: number;
};

function aim(shot: FollowShot, range = shot.range) {
  const horizontal = range * Math.cos(shot.tilt);
  const angle = shot.bearing - shot.heading;
  return v.set(horizontal * Math.cos(angle), range * Math.sin(shot.tilt), horizontal * Math.sin(angle));
}

// Smooth the curvature discontinuity at the join between a straight and a circular arc.
// Averaging a few nearby tangents still gives an exact heading on the central part of each arc.
function heading(distance: number) {
  let x = 0,
    z = 0;
  for (let i = -6; i <= 6; i++) {
    const p = track(distance + i);
    x += p.dx;
    z += p.dz;
  }
  return -Math.atan2(z, x);
}

// The lowest that the camera goes around its target
const level = PI * 0.505;
export class Navigation {
  camera = new T.PerspectiveCamera(38, 1, 0.09, 870);
  controls: OrbitControls;
  view: View = 'free';
  private previous = 0;
  private panKeys = new Set<string>();
  private cabPan = 0;
  private cabTilt = 0;
  private cabZoom = 0;
  private drag?: { x: number; y: number };
  private pointer = new T.Vector2();
  private picker = new T.Raycaster();
  private touched = false;
  get cameraAdjusted() {
    return this.touched;
  }
  private positioned = false;
  private frames: Frame[] = [track(0)];
  private train: Train;
  private constructing = false;
  readonly bounds: { x: number; z: number };
  readonly cameras: Cameras;
  // Ground that can hide the train from a low camera
  readonly relief: boolean;
  private angle?: (x: number, y: number, z: number, u: number, v: number, range: number) => number;
  // A named scenery subject returns its current heading and world position.
  travel?: (tag: string, origin: T.Vector3) => number | undefined;
  private follow?: (s: number, lead: boolean, portrait: boolean) => FollowShot | undefined;
  private followAxis?: T.Vector3;
  private trail?: number;
  private reach?: number;
  private terrain: (x: number, z: number) => number;
  private routeDistance = 0;
  subject = 0;
  private get position() {
    return this.frames[this.subject];
  }
  private get distance() {
    return this.routeDistance - this.train.offsets[this.subject];
  }
  private canvas: HTMLCanvasElement;
  private scene: T.Scene;
  private onChange: (v: View, car: number) => void;
  // A tap on a train that the camera doesn't follow yet: its number and the car
  onRide?: (train: Train, car: number, twice: boolean) => void;
  private pinned?: T.Vector3;
  private lastTap = 0;
  private tapPoint = new T.Vector2();

  constructor(
    canvas: HTMLCanvasElement,
    scene: T.Scene,
    onChange: (v: View, car: number) => void,
    train: Train,
    cameras: Cameras,
    region: {
      bounds: { x: number; z: number };
      height: (x: number, z: number) => number;
      angle?: Navigation['angle'];
    },
  ) {
    this.cameras = cameras;
    this.bounds = region.bounds;
    this.camera.far = Math.max(870, 4.4 * Math.hypot(region.bounds.x, region.bounds.z));
    this.relief = !!region.angle;
    this.angle = region.angle;
    this.terrain = region.height;
    this.train = train;
    this.canvas = canvas;
    this.scene = scene;
    this.onChange = onChange;
    const c = (this.controls = new OrbitControls(this.camera, canvas));
    c.enableDamping = true;
    c.dampingFactor = 0.14;
    c.maxPolarAngle = level;
    c.minPolarAngle = 0.009;
    c.minDistance = 2.45;
    c.maxDistance = 340;
    c.rotateSpeed = 0.55;
    c.zoomSpeed = 1.05;
    c.panSpeed = 0.89;
    c.screenSpacePanning = false;
    // While building, a click is about a model. Only a drag that turns or moves the table, or the
    // wheel, gives the camera to the user.
    let grasp: { x: number; y: number } | undefined,
      steering = false;
    c.addEventListener('start', () => (this.building ? (steering = true) : this.own()));
    c.addEventListener('end', () => (steering = false));
    canvas.addEventListener('pointerdown', ({ clientX: x, clientY: y }) => (grasp = { x, y }));
    canvas.addEventListener('pointermove', (e) => {
      if (this.building && steering && grasp && Math.hypot(e.clientX - grasp.x, e.clientY - grasp.y) > 5) this.own();
    });
    for (const end of ['pointerup', 'pointercancel']) window.addEventListener(end, () => (grasp = undefined));
    canvas.addEventListener('wheel', () => this.building && this.own(), { passive: true });
    canvas.addEventListener('dblclick', (e) => this.inspect(e.clientX, e.clientY));
    canvas.addEventListener('pointerdown', (e) => {
      if (this.view === 'cab') {
        this.drag = { x: e.clientX, y: e.clientY };
        canvas.setPointerCapture(e.pointerId);
      } else if ((this.view === 'follow' || this.shot?.follow) && (e.button === 2 || e.shiftKey || e.ctrlKey || e.metaKey))
        this.mode('free');
      if (e.pointerType === 'touch') {
        if (
          this.lastTap > 0 &&
          e.timeStamp - this.lastTap < 290 &&
          e.isPrimary &&
          Math.hypot(e.clientX - this.tapPoint.x, e.clientY - this.tapPoint.y) < 28
        )
          this.inspect(e.clientX, e.clientY);
        this.tapPoint.set(e.clientX, e.clientY);
        this.lastTap = e.isPrimary ? e.timeStamp : 0;
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.drag || this.view !== 'cab') return;
      this.cabPan = clamp(this.cabPan + (e.clientX - this.drag.x) * 0.006, -PI, PI);
      this.cabTilt = clamp(this.cabTilt + (e.clientY - this.drag.y) * 0.005, -1.23, 0.84);
      this.drag = { x: e.clientX, y: e.clientY };
    });
    const drop = () => (this.drag = undefined);
    canvas.addEventListener('pointerup', drop);
    canvas.addEventListener('pointercancel', drop);
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.view !== 'cab') return;
        e.preventDefault();
        this.cabZoom = clamp(this.cabZoom + e.deltaY * 0.034, -28, 20);
      },
      { passive: false },
    );
    window.addEventListener('blur', () => this.panKeys.clear());
  }

  // From now on the camera is where the user puts it.
  private own() {
    this.touched = true;
    this.flight = undefined;
  }
  get building() {
    return this.constructing;
  }
  set building(on: boolean) {
    this.constructing = on;
    // The wheel leads to what is under the pointer, so that it also gets to another part of the table.
    this.controls.zoomToCursor = on;
    this.panKeys.clear();
  }
  resize(w: number, h: number) {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (
      !this.touched &&
      (this.view === 'layout' ||
        this.view === 'follow' ||
        this.shot?.follow ||
        this.shot?.portrait ||
        this.shot?.offset) &&
      this.positioned
    )
      this.mode(this.view, this.subject);
  }
  private get shot() {
    return this.cameras.shots.find((shot) => shot.id === this.view);
  }
  // Follow another train from now on, with camera work that knows its way.
  board(train: Train, follow?: Navigation['follow']) {
    this.train = train;
    this.follow = follow;
    this.subject = Math.min(this.subject, train.stock.length - 1);
  }
  // The same train goes on in other hands, and counts its way from another place. The camera stays
  // where it is and then turns gently to where the new camera work wants it.
  keep(train: Train, s: number, follow?: Navigation['follow']) {
    this.board(train, follow);
    this.frames = train.frames;
    this.routeDistance = s;
    if (this.view !== 'follow') return;
    const shot = this.follow?.(this.distance, this.subject === 0, this.camera.aspect < 1);
    this.previous = shot?.heading ?? heading(this.distance);
    this.reach = shot?.range;
    if (!shot || !this.followAxis) return;
    this.drift = { gone: 0, turn: this.followAxis.clone().sub(aim(shot).normalize()) };
  }
  private drift?: { gone: number; turn: T.Vector3 };
  // Look at an event. The next touch gives the camera back.
  film(target: T.Vector3, eye: T.Vector3, fov: number) {
    if (this.view !== 'free') this.mode('free');
    const { camera: cam, controls: c } = this;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    c.target.copy(target);
    cam.position.copy(eye);
    cam.lookAt(target);
  }
  private rideOf(hit: T.Object3D | null) {
    while (hit && hit.userData.vehicle === undefined) hit = hit.parent;
    if (!hit) return;
    return { part: hit, train: hit.userData.train as Train, car: hit.userData.vehicle as number };
  }
  // The train at a point of the canvas, unless something stands in front of it
  pick(x: number, y: number, trains: readonly Train[]) {
    const r = this.canvas.getBoundingClientRect();
    this.pointer.set((2 * (x - r.left)) / r.width - 1, 1 - (2 * (y - r.top)) / r.height);
    this.picker.setFromCamera(this.pointer, this.camera);
    const [hit] = this.picker.intersectObjects(
      trains.flatMap((train) => train.cars.filter((car) => car.visible)),
      true,
    );
    return this.rideOf(hit?.object ?? null);
  }
  // Where a tap meets a level plane
  point(x: number, y: number, height: number) {
    const r = this.canvas.getBoundingClientRect();
    this.pointer.set((2 * (x - r.left)) / r.width - 1, 1 - (2 * (y - r.top)) / r.height);
    this.picker.setFromCamera(this.pointer, this.camera);
    return this.picker.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -height), new T.Vector3()) ?? undefined;
  }
  private inspect(x: number, y: number) {
    if (this.building) return;
    if (this.view === 'cab') {
      this.cabPan = this.cabTilt = this.cabZoom = 0;
      return;
    }
    const r = this.canvas.getBoundingClientRect();
    this.pointer.set((2 * (x - r.left)) / r.width - 1, 1 - (2 * (y - r.top)) / r.height);
    this.picker.setFromCamera(this.pointer, this.camera);
    const targets = this.scene.children.filter(
      (c) => c.name !== 'Tufts' && c.name !== 'Meadow flowers' && c.name !== 'Understory',
    );
    const hit = this.picker
      .intersectObjects(targets, true)
      .find(
        (h) =>
          !(h.object instanceof T.Sprite) &&
          Math.abs(h.point.x) < this.bounds.x + 1 &&
          Math.abs(h.point.z) < this.bounds.z + 1 &&
          h.point.y >= -5.3,
      );
    if (!hit) return;
    // Ascend from the clicked rivet, wheel or pane to the travelling car.
    const ride = this.rideOf(hit.object),
      part = ride?.part;
    if (ride && ride.train !== this.train) {
      this.onRide?.(ride.train, ride.car, true);
      return;
    }
    if (ride && (this.view !== 'follow' || ride.car !== this.subject)) {
      this.mode('follow', ride.car);
      return;
    }
    const span = clamp(this.controls.getDistance() * 0.49, part ? 2.75 : 4, 27);
    if (part) {
      // Store a point in the chassis frame. It stays at the wheel or cab as the
      // car moves through a bend, independent of the current wheel phase.
      this.pinned = part.worldToLocal(hit.point.clone());
    } else if (this.view !== 'free') this.mode('free');
    v.subVectors(this.camera.position, this.controls.target).setLength(span);
    this.controls.target.copy(hit.point);
    this.camera.position.copy(hit.point).add(v);
    this.controls.update();
    this.touched = true;
  }

  clearView(center: T.Vector3, offset: T.Vector3) {
    if (!this.angle) return;
    const distance = offset.length(),
      radius = Math.hypot(offset.x, offset.z);
    if (radius < 1e-4) return;
    const elevation = this.angle(
      center.x,
      center.y,
      center.z,
      offset.x / radius,
      offset.z / radius,
      radius,
    );
    if (elevation <= Math.atan2(offset.y, radius)) return;
    offset.y = 0;
    offset.setLength(distance * Math.cos(elevation));
    offset.y = distance * Math.sin(elevation);
  }

  frameModel(center: T.Vector3, offset: T.Vector3, fov = 29) {
    this.mode('free');
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.controls.target.copy(center);
    this.camera.position.copy(center).add(offset);
    this.controls.update();
  }

  // Move there without a cut
  private flight?: { gone: number; from: Aim; to: Aim };
  glide(center: T.Vector3, offset: T.Vector3, fov: number, quick = false) {
    const { camera: cam, controls: c } = this,
      from = { center: c.target.clone(), offset: cam.position.clone().sub(c.target), fov: cam.fov };
    this.frameModel(center, offset, fov);
    c.maxDistance = Math.max(c.maxDistance, offset.length() * 1.2);
    cam.position.copy(center).add(offset);
    c.update();
    this.flight = undefined;
    if (quick || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.flight = { gone: 0, from, to: { center: center.clone(), offset: offset.clone(), fov } };
    this.fly(0);
  }
  private fly(dt: number) {
    const { flight, camera: cam, controls: c } = this;
    if (!flight) return;
    flight.gone = Math.min(1, flight.gone + dt / 0.6);
    const { from, to, gone } = flight,
      t = 1 - (1 - gone) ** 3;
    const range = from.offset.length() ** (1 - t) * to.offset.length() ** t;
    c.target.lerpVectors(from.center, to.center, t);
    v.copy(from.offset).normalize().lerp(delta.copy(to.offset).normalize(), t).setLength(range);
    cam.position.copy(c.target).add(v);
    cam.fov = from.fov + (to.fov - from.fov) * t;
    cam.updateProjectionMatrix();
    if (gone === 1) this.flight = undefined;
  }
  // Where the camera is or will be, to come back to it later
  get aim(): Aim {
    const { camera: cam, controls: c, flight } = this;
    return flight?.to ?? { center: c.target.clone(), offset: cam.position.clone().sub(c.target), fov: cam.fov };
  }

  key(code: string, down: boolean) {
    if (down) {
      if (this.view !== 'free' && this.view !== 'cab') this.mode('free');
      if (this.building) this.own();
      this.panKeys.add(code);
      // On a Mac a key that is let go while Command is down never says so.
    } else if (code.startsWith('Meta')) this.panKeys.clear();
    else this.panKeys.delete(code);
  }

  mode(view: View, subject = 0) {
    const c = this.controls,
      cam = this.camera,
      was = this.view;
    this.flight = this.drift = undefined;
    // Flush damping when a user picks a fixed camera.
    c.enableDamping = false;
    c.update();
    c.enableDamping = true;
    this.pinned = undefined;
    this.subject = view === 'follow' ? (subject + this.train.stock.length) % this.train.stock.length : 0;
    this.view = view;
    this.touched = false;
    this.drag = undefined;
    this.cabPan = this.cabTilt = this.cabZoom = 0;
    this.panKeys.clear();
    c.enabled = view !== 'cab';
    c.maxDistance = Math.max(315, Math.min(600, 214 / cam.aspect));
    c.maxPolarAngle = level;
    const portrait = cam.aspect < 0.95;
    const ar = clamp(1.33 / cam.aspect, 1, 1.73);
    const shot =
      view === 'follow' || (was === 'cab' && view === 'free')
        ? this.follow?.(this.distance, this.subject === 0, cam.aspect < 1)
        : undefined;
    this.previous = shot?.heading ?? heading(this.distance);
    this.trail = shot?.trail;
    this.reach = shot?.range;
    this.followAxis = undefined;
    if (view !== 'free' || was === 'free' || was === 'cab')
      cam.fov = portrait ? 46 : view === 'follow' ? (this.subject === 0 ? 24.72 : 26.4) : 38;
    cam.updateProjectionMatrix();
    if (view === 'follow' || (view === 'free' && was === 'cab')) {
      this.anchor(c.target);
      if (shot) {
        aim(shot);
        if (view === 'follow') this.followAxis = v.clone().normalize();
      } else if (this.train.stock[this.subject].length > 14) v.set(20.64, 6.6, -25.5);
      else if (this.subject === 0) v.set(18.96, 4.21, -14.568);
      else
        v.set(11.45, 4.12, -19.44).multiplyScalar(
          this.train.stock[this.subject].length > 11 ? 1.123 : 1,
        );
      const widen = portrait ? clamp(0.596 / cam.aspect, 0.82, 1.56) : clamp(1.38 / cam.aspect, 1, 1.4);
      v.multiplyScalar(widen);
      if (!shot) v.applyAxisAngle(up, this.previous);
      cam.position.copy(c.target).add(v);
    } else if (this.shot) {
      const { target, from, offset, portrait: aside, fov, follow } = this.shot;
      c.target.set(...target);
      if (offset)
        cam.position.set(
          target[0] + offset[0] * ar,
          target[1] + offset[1] * ar,
          target[2] + offset[2] * ar,
        );
      else cam.position.set(...from!);
      if (aside && portrait) cam.position.add(v.set(...aside));
      if (follow) {
        const yaw = this.travel?.(follow, center);
        // A copy may have lost its subject (a removed model or path).
        if (yaw === undefined) {
          this.mode('layout');
          return;
        }
        this.previous = yaw;
        cam.position.applyAxisAngle(up, yaw).add(center);
        c.target.applyAxisAngle(up, yaw).add(center);
      }
      // A view may look up at a tower. Turning the camera by hand can go as far as that.
      const polar = v.subVectors(cam.position, c.target).angleTo(up);
      if (polar > level) c.maxPolarAngle = Math.min(PI * 0.75, polar + 0.01);
      if (fov) {
        cam.fov = fov[portrait ? 1 : 0];
        cam.updateProjectionMatrix();
      }
    } else if (view === 'layout') {
      const { table } = this.cameras,
        { target, limit } = table,
        { fit, from } = (portrait && table.upright) || table;
      const d = Math.max(fit[0], fit[1] / cam.aspect) / Math.tan((cam.fov * PI) / 360);
      if (limit) c.maxDistance = Math.max(limit, d + 8);
      c.target.set(...target);
      cam.position.set(d * from[0], d * from[1], d * from[2]);
    } else if (view === 'free' && was === 'free') {
      c.target.set(0, 2, 1);
      cam.position.set(-47 * ar, 56 * ar, 95 * ar);
    }
    this.onChange(view, this.subject);
    c.update();
  }

  // Use the camera for a picture from somewhere else, then give the owner their view back.
  borrow<R>(aspect: number, work: () => R): R {
    const { camera: cam, controls: c, view, subject, touched, previous, trail, reach, pinned, constructing } = this,
      { cabPan, cabTilt, cabZoom, onChange } = this,
      axis = this.followAxis?.clone();
    const { fov, aspect: shape } = cam,
      { maxDistance, maxPolarAngle, enabled } = c,
      eye = cam.position.clone(),
      turn = cam.quaternion.clone(),
      target = c.target.clone();
    this.onChange = () => {};
    this.constructing = false;
    cam.aspect = aspect;
    try {
      return work();
    } finally {
      Object.assign(this, { view, subject, touched, previous, trail, reach, pinned, constructing });
      Object.assign(this, { cabPan, cabTilt, cabZoom });
      Object.assign(this, { onChange, followAxis: axis });
      Object.assign(cam, { fov, aspect: shape });
      cam.updateProjectionMatrix();
      cam.position.copy(eye);
      cam.quaternion.copy(turn);
      cam.updateMatrixWorld();
      c.target.copy(target);
      Object.assign(c, { maxDistance, maxPolarAngle, enabled });
    }
  }
  frameTable(frame: number[]) {
    if (frame.length !== 6 || !frame.every(Number.isFinite)) return;
    const [dx, dy, dz, x, z, zoom] = frame;
    const c = this.controls,
      cam = this.camera;
    const range = clamp((c.getDistance() * (dy > 0.9 ? 1.107 : 1)) / clamp(zoom, 0.65, 15), 8, 668);
    c.maxDistance = Math.max(340, range + 2);
    c.target.set(
      clamp(x, -this.bounds.x, this.bounds.x),
      this.cameras.table.target[1],
      clamp(z, -this.bounds.z, this.bounds.z),
    );
    v.set(clamp(dx, -1, 1), clamp(dy, 0.144, 1), clamp(dz, -1, 1)).setLength(range);
    cam.position.copy(c.target).add(v);
    c.update();
  }

  private anchor(target: T.Vector3) {
    const p = this.position;
    if (this.pinned) {
      const { x, y, z } = this.pinned;
      target
        .set(x, y, z)
        .applyQuaternion(this.train.cars[this.subject].quaternion)
        .add(this.train.cars[this.subject].position);
      return;
    }
    const offset = this.trail ?? (this.subject !== 0 ? 0.481 : this.camera.aspect < 1 ? 0.39 : 0.743);
    target.set(p.x - offset * p.dx, (p.y ?? railTop) + 2.192, p.z - offset * p.dz);
  }

  move(dt: number, frames: Frame[], s: number) {
    const c = this.controls,
      cam = this.camera;
    this.positioned = true;
    this.frames = frames;
    this.routeDistance = s;
    if (this.subject >= frames.length) this.subject = 0;
    const { distance } = this;
    const pressed = (code: string) => (this.panKeys.has(code) ? 1 : 0);
    const horiz = pressed('KeyD') - pressed('KeyA');
    const ahead = pressed('KeyW') - pressed('KeyS');
    const around = pressed('KeyE') - pressed('KeyQ');
    if (this.view === 'cab') {
      // Each engine has a seat position and a clear sight line through its own window.
      const { seat, frame, offset, way } = this.train.cab,
        [forward, y, across, yaw] = seat,
        { x, z, dx, dz } = frame;
      cam.fov = (cam.aspect < 1 ? 79 : 68) + this.cabZoom;
      cam.updateProjectionMatrix();
      this.cabPan = clamp(this.cabPan - horiz * dt, -PI, PI);
      this.cabTilt = clamp(this.cabTilt + ahead * dt, -1.23, 0.84);
      cam.position.set(
        x + forward * dx + dz * across,
        y + (frame.y ?? railTop) - railTop + forward * Math.sin(frame.pitch ?? 0),
        z + forward * dz - dx * across,
      );
      const look = (this.train.path ?? track)(s - offset + way * Math.max(12, forward + 8));
      v.set(look.x - cam.position.x, 0, look.z - cam.position.z)
        .normalize()
        .applyAxisAngle(up, this.cabPan + yaw);
      v.y = Math.tan(-0.169 + this.cabTilt + (frame.pitch ?? 0));
      c.target.copy(cam.position).addScaledVector(v, 15);
      cam.lookAt(c.target);
      return;
    }
    if (this.view === 'follow') {
      const shot = this.follow?.(distance, this.subject === 0, cam.aspect < 1);
      const current = shot?.heading ?? heading(distance);
      v.subVectors(cam.position, c.target);
      // Step back and come closer with the shot, from whatever distance the user has zoomed to.
      if (shot && this.reach && !this.building && !this.pinned) v.multiplyScalar(shot.range / this.reach);
      this.reach = shot?.range;
      // OrbitControls starts a gesture even on a tap or wheel zoom.
      // Only a change of viewing direction hands the orbit to the user.
      if (this.touched && this.followAxis && this.followAxis.dot(v) < v.length() * (1 - 1e-8))
        this.followAxis = undefined;
      if (shot && this.followAxis && !this.building && !this.pinned) {
        const range = v.length();
        aim(shot, range);
        if (this.drift && (this.drift.gone += dt / 1.6) < 1)
          v.addScaledVector(this.drift.turn, range * (1 - smooth(0, 1, this.drift.gone))).setLength(range);
        else this.drift = undefined;
        this.trail = shot.trail;
      } else {
        v.applyAxisAngle(up, current - this.previous);
      }
      this.anchor(center);
      cam.position.copy(center).add(v);
      c.target.copy(center);
      this.previous = current;
    }
    const shot = this.shot;
    let tracking = false;
    if (shot?.follow && !this.building) {
      const current = this.travel?.(shot.follow, center);
      if (current !== undefined) {
        tracking = true;
        // Carry the current orbit and zoom with the subject. Only turn the
        // horizontal bearing, even when an aircraft pitches or banks.
        v.subVectors(cam.position, c.target).applyAxisAngle(up, current - this.previous);
        c.target.set(...shot.target).applyAxisAngle(up, current).add(center);
        cam.position.copy(c.target).add(v);
        this.previous = current;
      }
    }
    this.fly(dt);
    c.update();
    if (horiz || ahead) {
      cam.getWorldDirection(delta);
      delta.y = 0;
      delta.normalize();
      v.crossVectors(delta, up);
      delta
        .multiplyScalar(ahead)
        .addScaledVector(v, horiz)
        .multiplyScalar(dt * (c.getDistance() * 0.517 + 2));
      c.target.add(delta);
      cam.position.add(delta);
    }
    if (around) {
      v.subVectors(cam.position, c.target).applyAxisAngle(up, -1.3 * dt * around);
      cam.position.copy(c.target).add(v);
    }
    const board = this.bounds;
    // A plane can fly higher than the orbit camera's target or off the table.
    if (!tracking) {
      const tx = clamp(c.target.x, -board.x, board.x),
        tz = clamp(c.target.z, -board.z, board.z),
        ty = clamp(c.target.y, -5, this.cameras.ceiling);
      v.set(tx - c.target.x, ty - c.target.y, tz - c.target.z);
      c.target.add(v);
      cam.position.add(v);
    }
    let floor = this.cameras.floor;
    if (Math.abs(cam.position.x) < board.x && Math.abs(cam.position.z) < board.z) {
      floor = Math.max(-4.83, this.terrain(cam.position.x, cam.position.z) + 0.49);
    }
    if (cam.position.y < floor) cam.position.y = floor;
    this.followAxis?.subVectors(cam.position, c.target).normalize();
    cam.lookAt(c.target);
  }
  get focus() {
    if (this.view === 'cab') return 17;
    if (this.view === 'follow' && !this.pinned)
      return Math.max(
        1.1,
        this.controls.getDistance() -
          Math.min(this.subject === 0 ? 2.16 : 1.067, this.controls.getDistance() * 0.24),
      );
    return this.controls.getDistance();
  }
  get blur() {
    if (this.view === 'cab') return 0.08;
    if (this.view === 'layout' && !this.touched) return 0;
    return (this.view === 'follow' ? 0.91 : 0.67 * (this.shot?.blur ?? 1)) * (1 - smooth(31, 117, this.focus));
  }
}
