// Draws everything that stands on the table and looks alike in one go, wherever it stands, however it
// is painted and wherever it walks. A street of houses or a square full of people costs no more than
// one of each. Every piece keeps its own group for the pointer, the outline and the motion: the meshes
// in there only have a finish that isn't drawn.
import * as T from 'three';
import type { Part } from '../railway/finish.ts';
import { swept, type Rig } from '../motion/rig.ts';
import type { Motion } from '../motion/motions.ts';
import { mask, paintRow, weathering, type WearValues } from '../vehicles/appearance.ts';

const solid = new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide }),
  // The pointer looks through glass and through the letters on a sign.
  clear = new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide, transparent: true });
export const drawnElsewhere = (mesh: T.Mesh) => mesh.material === solid || mesh.material === clear;

// Which row of paint a copy has, and where its moving parts begin in the rig
const declared = 'attribute vec2 copyAt;\n';

interface Member {
  piece: Piece;
  local: T.Matrix4;
}
// The copies of one mesh of a model
class Kind {
  readonly mesh: T.InstancedMesh;
  readonly source: T.Mesh['geometry'];
  readonly finish: T.Material;
  readonly origin: T.Vector3;
  painted = false;
  private members: Member[] = [];
  private drawn: Member[] = [];
  private versions: number[] = [];
  constructor({ geometry, material, name, castShadow, receiveShadow, renderOrder, customDepthMaterial }: T.Mesh, origin: T.Vector3) {
    this.source = geometry;
    this.finish = material as T.Material;
    this.origin = origin;
    const shape = new T.BufferGeometry();
    shape.index = geometry.index;
    Object.assign(shape.attributes, geometry.attributes);
    shape.boundingSphere = new T.Sphere(new T.Vector3(), Infinity);
    this.mesh = new T.InstancedMesh(shape, this.finish, 0);
    // In the order that they had as meshes of their own: by finish. It decides what shows where two
    // surfaces are only millimetres apart.
    Object.assign(this.mesh, { name, castShadow, receiveShadow, frustumCulled: false, renderOrder: renderOrder + (this.finish as T.Material & { id: number }).id * 1e-6 });
    if (customDepthMaterial) this.mesh.customDepthMaterial = customDepthMaterial;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.raycast = () => {};
    this.room(4);
  }
  private room(most: number) {
    const places = new T.InstancedBufferAttribute(new Float32Array(most * 16), 16).setUsage(T.DynamicDrawUsage),
      at = new T.InstancedBufferAttribute(new Float32Array(most * 2), 2).setUsage(T.DynamicDrawUsage);
    this.mesh.instanceMatrix = places as T.InstancedBufferAttribute;
    this.mesh.geometry.setAttribute('copyAt', at);
    this.drawn.length = 0;
  }
  add(member: Member) {
    this.members.push(member);
    const most = this.mesh.instanceMatrix.count;
    if (this.members.length > most) this.room(most * 2);
  }
  remove(piece: Piece) {
    this.members = this.members.filter((m) => m.piece !== piece);
  }
  // The places of those in view. Most of the time they are the same as in the last picture.
  fill() {
    const { mesh, drawn, versions } = this,
      { instanceMatrix } = mesh,
      at = mesh.geometry.getAttribute('copyAt') as T.InstancedBufferAttribute;
    let n = 0,
      changed = false;
    for (const m of this.members) {
      const { piece } = m;
      if (!piece.shown) continue;
      if (drawn[n] !== m || versions[n] !== piece.version) {
        drawn[n] = m;
        versions[n] = piece.version;
        place.multiplyMatrices(piece.group.matrixWorld, m.local).toArray(instanceMatrix.array, n * 16);
        at.setXY(n, piece.row, piece.at);
        changed = true;
      }
      n++;
    }
    mesh.count = n;
    mesh.visible = n > 0;
    if (changed) instanceMatrix.needsUpdate = at.needsUpdate = true;
  }
}
const place = new T.Matrix4();

// One model on the table
export class Piece {
  readonly group: T.Group;
  readonly row: number;
  // The first place of its moving parts in the rig. The parts at the start of the rig rest.
  at = 0;
  // Someone who walks has a soft spot below the feet instead of a shadow.
  casts = true;
  shown = false;
  version = 0;
  readonly kinds: Kind[] = [];
  // All of it in every pose, seen from where it stands
  readonly bounds = new T.Sphere();
  private home: Copies;
  private last = new Float32Array(16);
  constructor(home: Copies, group: T.Group, row: number) {
    this.home = home;
    this.group = group;
    this.row = row;
  }
  // Where its parts are now. Returns whether the camera can see it.
  look(frustum: T.Frustum, everything: boolean) {
    const { group, last } = this,
      { elements } = group.matrixWorld;
    if (elements.some((v, i) => Math.fround(v) !== last[i])) {
      last.set(elements);
      this.version++;
    }
    this.shown =
      group.visible &&
      !!group.parent &&
      (everything ? this.casts : frustum.intersectsSphere(ball.copy(this.bounds).applyMatrix4(group.matrixWorld)));
  }
  move(at: number) {
    this.at = at;
    this.version++;
  }
  // Its own colors, sheen and weather. "active" has a bit for every part with another color or sheen.
  paint(palette: readonly T.Vector4[], wear: WearValues, active: number, parts: Part[], person: boolean) {
    this.home.write(this.row, palette, wear);
    const worn = wear.kind.x > 0;
    if (active || worn)
      for (const kind of this.kinds) if (!kind.painted) this.home.prime(kind, active, worn, parts, person);
  }
}
const ball = new T.Sphere(),
  box = new T.Box3();
// The piece that a group on the table stands for, if it's drawn here
export const pieces = new WeakMap<T.Object3D, Piece>();

export class Copies {
  readonly root = new T.Group();
  private rig: Rig;
  private all = new Set<Piece>();
  private kinds = new Map<string, Kind>();
  private skins = new Map<string, { finish: T.MeshStandardMaterial; skin: T.MeshStandardMaterial }>();
  private free: number[] = [];
  private rows = 0;
  private data = new Float32Array(0);
  private paints: T.IUniform<T.DataTexture | null> = { value: null };
  private frustum = new T.Frustum();

  constructor(scene: T.Scene, rig: Rig) {
    this.rig = rig;
    this.root.name = 'Copies';
    scene.add(this.root);
    scene.onBeforeRender = (_, __, camera) => this.update(camera);
  }
  // A group that was just put on the table, before anything has changed its finish
  add(group: T.Group) {
    group.updateMatrixWorld(true);
    const piece = new Piece(this, group, this.free.pop() ?? this.rows++),
      back = group.matrixWorld.clone().invert(),
      all = new T.Box3();
    group.traverse((mesh) => {
      if (!(mesh instanceof T.Mesh) || mesh instanceof T.InstancedMesh || !(mesh.material instanceof T.Material)) return;
      const { geometry, material } = mesh,
        local = back.clone().multiply(mesh.matrixWorld);
      // A mirrored mesh would show its inside.
      if (local.determinant() < 0 || material.userData.numberPlate) return;
      const motions = geometry.userData.motions as Motion[] | undefined;
      if (motions && geometry.getAttribute('mover')) box.copy((geometry.userData.swept ??= swept(geometry, motions)) as T.Box3);
      else {
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        box.copy(geometry.boundingBox!);
      }
      all.union(box.applyMatrix4(local));
      const key = [geometry.uuid, material.uuid, mesh.renderOrder].join();
      let kind = this.kinds.get(key);
      if (!kind) {
        this.kinds.set(key, (kind = new Kind(mesh, new T.Vector3().setFromMatrixPosition(local))));
        kind.mesh.material = this.skin(kind);
        this.root.add(kind.mesh);
      }
      kind.add({ piece, local });
      piece.kinds.push(kind);
      mesh.material = material.transparent ? clear : solid;
    });
    all.getBoundingSphere(piece.bounds);
    this.reserve();
    this.write(piece.row);
    this.all.add(piece);
    pieces.set(group, piece);
    return piece;
  }
  remove(group: T.Object3D) {
    const piece = pieces.get(group);
    if (!piece || !this.all.delete(piece)) return;
    for (const kind of piece.kinds) kind.remove(piece);
    this.free.push(piece.row);
    pieces.delete(group);
  }

  // The finish of a kind, with what the copies need
  private skin(kind: Kind, paint?: { slots: boolean; person: boolean }) {
    const finish = kind.finish as T.MeshStandardMaterial,
      moves = !!kind.source.userData.motions && !!kind.source.getAttribute('mover'),
      { x, y, z } = kind.origin,
      key = [finish.uuid, moves, paint ? [paint.slots, paint.person, x, y, z] : ''].join();
    let known = this.skins.get(key);
    if (!known) {
      const skin = finish.clone();
      // Cloning copies neither of these.
      skin.onBeforeCompile = (shader, renderer) => {
        finish.onBeforeCompile.call(skin, shader, renderer);
        if (moves) this.rig.shade(shader, 'int(copyAt.y+.5)');
        if (paint) weathering(shader, paint.slots, paint.person, { value: kind.origin }, this.paints);
        if (moves || paint) shader.vertexShader = declared + shader.vertexShader;
      };
      const own = finish.customProgramCacheKey.bind(finish);
      skin.customProgramCacheKey = () => own() + '-copies' + (moves ? '-moving' : '') + (paint ? '-painted-' + paint.slots + paint.person : '');
      this.skins.set(key, (known = { finish, skin }));
    }
    return known.skin;
  }
  // The first copy of this kind that is painted or worn
  prime(kind: Kind, active: number, worn: boolean, parts: Part[], person: boolean) {
    const { finish, source, mesh } = kind;
    if (!(finish instanceof T.MeshStandardMaterial) || !finish.vertexColors || finish.transparent) return;
    const slots = mask(source, parts);
    if (!(slots & active) && !worn) return;
    if (slots) mesh.geometry.setAttribute('paintSlot', source.getAttribute('paintSlot'));
    mesh.material = this.skin(kind, { slots: !!slots, person });
    kind.painted = true;
  }
  write(row: number, palette?: readonly T.Vector4[], wear?: WearValues) {
    const at = row * paintRow * 4;
    this.data.fill(-1, at, at + 16);
    this.data.fill(0, at + 16, at + paintRow * 4);
    palette?.forEach((v, i) => v.toArray(this.data, at + i * 4));
    if (wear) [wear.kind, ...wear.layers].forEach((v, i) => v.toArray(this.data, at + 16 + i * 4));
    this.paints.value!.needsUpdate = true;
  }
  private reserve() {
    if (this.data.length >= this.rows * paintRow * 4) return;
    const high = Math.max(64, this.rows * 2),
      data = new Float32Array(high * paintRow * 4);
    data.set(this.data);
    this.data = data;
    this.paints.value?.dispose();
    this.paints.value = new T.DataTexture(data, paintRow, high, T.RGBAFormat, T.FloatType);
    this.paints.value.needsUpdate = true;
  }
  // Before every picture. For the fixed shadows of the scenery all of it counts, except who walks.
  private update(camera: T.Camera) {
    const everything = !!camera.userData.everything;
    this.frustum.setFromProjectionMatrix(place.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    for (const piece of this.all) piece.look(this.frustum, everything);
    for (const kind of this.kinds.values()) kind.fill();
    // Windows and lamps light up with those of the model itself.
    for (const { finish, skin } of this.skins.values()) {
      if (finish.emissive) skin.emissiveIntensity = finish.emissiveIntensity;
      skin.opacity = finish.opacity;
    }
  }
}
