// Everything that moves on the table apart from the trains
import * as T from 'three';
import { shadow } from '../render/kit.ts';
import { drawnElsewhere, pieces } from '../render/copies.ts';
import { most, trains, wind } from './air.ts';
import { drift, vent, type Air, type Drift, type Vent } from './drift.ts';
import { along, nowhere, rows, type Motion, type Step, type Travel } from './motions.ts';
import { Rig, swept, type Block } from './rig.ts';

export interface Car {
  x: number;
  y?: number;
  z: number;
  // The wind behind it, from 0 to 1
  fast?: number;
  // Metres per second
  speed?: number;
}
// A figure or an animal that the owner can move in Build, and that walks when trains run
export interface Walker {
  group: T.Group;
  travel?: Travel;
  metres: number;
  block?: Block;
  home: { x: number; y: number; z: number; yaw: number; pitch?: number };
}
const step: Step = { ...nowhere };

export class Life {
  readonly rig = new Rig();
  private airs: Air[] = [];
  private walkers: Walker[] = [];
  private subjects = new Map<string, { block: Block; offset: number } | Walker>();
  private blobs?: T.InstancedMesh;
  private copies: { source: T.MeshStandardMaterial; copy: T.MeshStandardMaterial }[] = [];
  // 0: the scenery stands still. 1: all of it moves.
  private much = 1;
  // In Build everything stands where the owner can pick it up.
  private held = false;

  get share() {
    return this.much;
  }
  // Give moving meshes below this root their motion. "world" is where the root stands.
  adopt(root: T.Object3D, world = new T.Matrix4()) {
    root.updateMatrixWorld(true);
    const blocks = new Map<object, Block | undefined>(),
      meshes: T.Mesh[] = [];
    root.traverse((o) => {
      if (o instanceof T.Mesh && o.geometry.userData.motions && o.geometry.getAttribute('mover')) meshes.push(o);
    });
    for (const mesh of meshes) {
      const motions = mesh.geometry.userData.motions as Motion[],
        copies = mesh instanceof T.InstancedMesh ? mesh : undefined;
      // Meshes of the same copies share the parts.
      const key: object = copies?.userData.herd ?? motions;
      if (!blocks.has(key)) {
        const places = copies
          ? Array.from({ length: copies.instanceMatrix.count }, (_, i) => {
              const m = new T.Matrix4();
              copies.getMatrixAt(i, m);
              return m.premultiply(copies.matrixWorld).premultiply(world);
            })
          : [mesh.matrixWorld.clone().premultiply(world)];
        const block = this.rig.block(motions, places);
        if (block) {
          const bounds = new T.Box3();
          for (const m of places) bounds.expandByPoint(new T.Vector3().setFromMatrixPosition(m));
          block.center = copies ? bounds.getCenter(new T.Vector3()) : new T.Vector3();
          block.radius = copies ? bounds.getSize(new T.Vector3()).length() / 2 + 5 : 1e6;
          if (!copies) motions.forEach(({ travel }, index) => {
            if (travel?.tag) this.subjects.set(travel.tag, { block, offset: index * rows });
          });
        }
        blocks.set(key, block);
      }
      this.fit(mesh, motions, blocks.get(key));
    }
    return [...blocks.values()];
  }
  private fit(mesh: T.Mesh, motions: readonly Motion[], block?: Block) {
    const box = (mesh.geometry.userData.swept ??= swept(mesh.geometry, motions)) as T.Box3;
    if (mesh instanceof T.InstancedMesh) {
      // Copies share a shape, so its bounds are those of all poses.
      mesh.geometry.boundingBox = box.clone();
      mesh.geometry.boundingSphere = box.getBoundingSphere(new T.Sphere());
      mesh.computeBoundingSphere();
    } else mesh.geometry.boundingSphere = box.getBoundingSphere(new T.Sphere());
    if (drawnElsewhere(mesh)) return;
    const before = [mesh.material].flat().map((m) => this.rig.source(m)) as T.MeshStandardMaterial[];
    this.rig.dress(mesh, block);
    const after = [mesh.material].flat() as T.MeshStandardMaterial[];
    before.forEach((source, i) => {
      if (source.emissive && !this.copies.some((c) => c.copy === after[i])) this.copies.push({ source, copy: after[i] });
    });
  }
  // One placed model. It walks if it has somewhere to go, and its own parts move with it.
  figure(group: T.Group, travel?: Travel): Walker | undefined {
    const meshes: T.Mesh[] = [];
    group.traverse((o) => {
      if (o instanceof T.Mesh && o.geometry.userData.motions && o.geometry.getAttribute('mover')) meshes.push(o);
    });
    const motions = meshes[0]?.geometry.userData.motions as Motion[] | undefined;
    // Legs only move on a walk.
    const lively = motions && (travel || motions.some((m) => m.does !== 'step'));
    if (!travel && !motions) return;
    let block: Block | undefined;
    if (lively) {
      group.updateMatrixWorld(true);
      block = this.rig.block(motions, [group.matrixWorld], true);
      if (block) {
        block.center = group.position;
        block.radius = 20;
        if (travel) block.walker = { walked: 0, pace: 0 };
      }
    }
    for (const mesh of meshes) this.fit(mesh, motions!, block);
    const piece = pieces.get(group);
    if (block) piece?.move(block.at.x);
    if (travel && piece) piece.casts = false;
    const { x, y, z } = group.position,
      yaw = group.rotation.y;
    const walker: Walker = { group, travel, metres: (travel?.start ?? 0) * (travel?.length ?? 0), block, home: { x, y, z, yaw } };
    if (travel)
      group.traverse((o) => {
        if (o instanceof T.Mesh) o.castShadow = false;
      });
    this.walkers.push(walker);
    if (travel?.tag) this.subjects.set(travel.tag, walker);
    return walker;
  }
  dispose() {
    this.rig.dispose();
    for (const { mesh } of this.airs) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      (mesh.material as T.Material).dispose();
    }
    this.blobs?.removeFromParent();
    this.blobs?.geometry.dispose();
    this.blobs?.dispose();
  }
  // Called when the owner changed the scenery
  settle(group: T.Group, home: Walker['home'], travel?: Travel) {
    const walker = this.walkers.find((w) => w.group === group) ?? (travel && this.figure(group, travel));
    if (!walker) return;
    walker.home = home;
    if (walker.travel === travel) return;
    if (walker.travel?.tag) this.subjects.delete(walker.travel.tag);
    if (travel?.tag) this.subjects.set(travel.tag, walker);
    walker.travel = travel;
    walker.metres = (travel?.start ?? 0) * (travel?.length ?? 0);
    if (walker.block) walker.block.walker = travel ? { walked: 0, pace: 0 } : undefined;
    const piece = pieces.get(group);
    if (piece) piece.casts = !travel;
  }
  // Read the very pose used for drawing this frame, including pauses
  // and reversals. Follow the forward axis, keeping the horizon level.
  follow(tag: string, origin: T.Vector3) {
    const subject = this.subjects.get(tag);
    if (!subject) return;
    if ('group' in subject) {
      if (!subject.group.parent) return;
      origin.copy(subject.group.position);
      return subject.group.rotation.y;
    }
    const { block, offset: i } = subject,
      { out } = block.bodies[0],
      place = block.places[0],
      w = place.elements;
    origin.set(out[i + 3], out[i + 7], out[i + 11]).applyMatrix4(place);
    const x = out[i + 2], y = out[i + 6], z = out[i + 10];
    return Math.atan2(w[0] * x + w[4] * y + w[8] * z, w[2] * x + w[6] * y + w[10] * z);
  }
  private airy = '';
  // Smoke comes from the chimneys, wherever the buildings stand now.
  breathe<S extends { group: T.Object3D; current: { model: string; pose?: object } }>(
    parent: T.Object3D,
    sites: readonly S[],
    fixed: readonly { drift: Drift; at?: T.Matrix4 }[] = [],
    from: (site: S) => readonly Drift[] | undefined = ({ group }) => (group.userData.vents as Vent[] | undefined)?.map(vent),
  ) {
    const smoking = sites.filter((s) => s.current.pose && from(s)?.length),
      now = JSON.stringify(smoking.map((s) => [s.group.uuid, s.current.model, s.current.pose]));
    if (this.airy === now) return;
    this.airy = now;
    this.float(parent, [
      ...fixed,
      ...smoking.flatMap((s) => {
        const { x, y, z, yaw } = s.current.pose as Walker['home'],
          at = new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
        return from(s)!.map((drift) => ({ drift, at }));
      }),
    ]);
  }
  // Everything in the air. Smoke of the same kind is drawn in one go, whichever chimney it is from.
  private float(parent: T.Object3D, from: readonly { drift: Drift; at?: T.Matrix4 }[]) {
    for (const { mesh } of this.airs) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      (mesh.material as T.Material).dispose();
    }
    const like = new Map<string, Drift[]>(),
      p = new T.Vector3();
    for (const { drift: o, at } of from) {
      const { points, name: _, ...look } = o,
        key = JSON.stringify(look);
      const own = at ? points.slice() : points;
      if (at)
        for (let i = 0; i < own.length; i += 4) {
          p.fromArray(own, i).applyMatrix4(at);
          own.set([p.x, p.y, p.z], i);
        }
      like.set(key, [...(like.get(key) ?? []), { ...o, points: own }]);
    }
    this.airs = [...like.values()].map((list) => {
      const points = new Float32Array(list.reduce((n, o) => n + o.points.length, 0));
      let n = 0;
      for (const o of list) {
        points.set(o.points, n);
        n += o.points.length;
      }
      const air = drift({ ...list[0], points });
      parent.add(air.mesh);
      return air;
    });
    this.thin();
  }
  private thin() {
    for (const { mesh, all, does, few } of this.airs) {
      // Smoke has few pieces, and gaps would show.
      const much = does === 'smoke' && this.much ? 0.5 + this.much / 2 : this.much || (does === 'whirl' ? 1 : 0);
      few.value = much ? much ** -0.5 : 1;
      mesh.geometry.instanceCount = Math.round(all * much);
      mesh.visible = mesh.geometry.instanceCount > 0;
    }
  }
  // Returns whether the picture changes.
  level(share: number) {
    if (share === this.much) return false;
    this.much = share;
    wind.value = share ? 1 : 0;
    this.thin();
    if (!share) this.stand();
    return true;
  }
  hold(on: boolean) {
    if (this.held === on) return;
    this.held = on;
    if (on) this.stand();
  }
  private stand() {
    this.rig.update({ dt: 0, rest: true, trains: [] });
    for (const { group, home } of this.walkers) {
      group.position.set(home.x, home.y, home.z);
      group.rotation.set(home.pitch ?? 0, home.yaw, 0, 'YXZ');
      group.scale.setScalar(1);
      group.updateMatrixWorld(true);
    }
    this.shade();
  }
  // Lamps and windows in moving parts light up with the others.
  relight() {
    for (const { source, copy } of this.copies) {
      copy.emissiveIntensity = source.emissiveIntensity;
      copy.opacity = source.opacity;
    }
  }
  private shade() {
    const walking = this.walkers.filter((w) => w.travel && w.group.parent);
    if (!walking.length) return void (this.blobs && (this.blobs.count = 0));
    if (!this.blobs || this.blobs.instanceMatrix.count < walking.length) {
      this.blobs?.removeFromParent();
      const flat = new T.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2);
      flat.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(12), 3));
      this.blobs = new T.InstancedMesh(flat, shadow, walking.length + 8);
      this.blobs.name = 'Shadows of walkers';
      this.blobs.frustumCulled = false;
      this.blobs.raycast = () => {};
      walking[0].group.parent!.add(this.blobs);
    }
    this.blobs.count = walking.length;
    const m = new T.Matrix4();
    walking.forEach(({ group: { position: p, scale } }, i) => this.blobs!.setMatrixAt(i, m.makeScale(scale.x, 1, scale.x).setPosition(p.x, p.y + 0.03, p.z)));
    this.blobs.instanceMatrix.needsUpdate = true;
  }
  // "settle" jumps to where things will be, for a picture or after a train was moved by hand.
  update(dt: number, cars: readonly Car[], eye?: T.Vector3, settle = false) {
    const list = trains.value;
    for (let i = 0; i < most; i++) {
      const car = cars[i];
      if (car) list[i].set(car.x, car.z, car.fast ?? 0, car.y ?? 0);
      else list[i].set(1e5, 1e5, 0, 0);
    }
    if (!this.much || this.held) return;
    const around = { dt, trains: cars, settle },
      reach = this.much < 0.5 ? 90 : 260;
    for (const w of this.walkers) {
      if (!w.travel || !w.group.parent) continue;
      if (eye && this.much < 0.5 && eye.distanceTo(w.group.position) > reach) continue;
      w.metres += dt * Math.abs(w.travel.speed);
      along(w.travel, w.metres, step);
      const { group } = w;
      group.position.set(step.x, step.y, step.z);
      group.rotation.set(step.pitch, step.yaw, step.roll, 'YXZ');
      group.scale.setScalar(Math.max(1e-4, step.size));
      group.updateMatrixWorld(true);
      if (w.block?.walker) Object.assign(w.block.walker, { walked: step.walked, pace: step.pace });
    }
    this.shade();
    this.rig.update(around, eye, reach);
  }
}
