// Moves parts on the graphics card. The page works out where each part is, and puts it in a
// small picture that the shaders read. So hundreds of parts share a few draw calls, and
// their light is right however they turn.
import * as T from 'three';
import { advance, body, poses, rows, type Around, type Body, type Motion } from './motions.ts';

const wide = 128,
  // The first places belong to parts that rest
  resting = 64,
  capacity = 4096;
// "first" is where the parts of this copy begin.
const declared = (first: string) => `
#define K_MOVING 1
attribute vec4 mover;
uniform sampler2D kRig;
vec4 kRow(int i){
  int k=0;
  if(mover.x>-.5) k=int(mover.x+.5)+${first};
  return texelFetch(kRig,ivec2((k%${wide})*4+i,k/${wide}),0);
}
vec3 kMoved(vec3 p){
  float s=length(mover.yzw);
  if(s>0.){ vec4 w=kRow(3); p+=w.xyz*s*sin(s-mod(w.w,8.)); }
  vec4 q=vec4(p,1.);
  return vec3(dot(kRow(0),q),dot(kRow(1),q),dot(kRow(2),q));
}
vec3 kFacing(vec3 n){
  float s=length(mover.yzw);
  if(s>0.){
    vec4 w=kRow(3);
    float a=s-mod(w.w,8.), k=floor(w.w/8.)/16.;
    n-=mover.yzw/s*dot(n,w.xyz)*k*(sin(a)+s*cos(a));
  }
  return vec3(dot(kRow(0).xyz,n),dot(kRow(1).xyz,n),dot(kRow(2).xyz,n));
}
`;

export interface Block {
  bodies: Body[];
  // Places of its bodies in the scene. A figure's own place changes as it walks.
  places: T.Matrix4[];
  at: T.Vector2;
  center: T.Vector3;
  radius: number;
  // Something that stands about until it walks
  walker?: { walked: number; pace: number };
  asleep: boolean;
}
export class Rig {
  private data = new Float32Array(wide * 4 * 4 * 1);
  readonly texture: T.IUniform<T.DataTexture> = { value: null as unknown as T.DataTexture };
  private used = resting;
  readonly blocks: Block[] = [];
  private skins = new Map<string, T.Material>();
  private plain = new WeakMap<T.Material, T.Material>();

  constructor() {
    this.grow(resting);
    for (let i = 0; i < resting; i++) this.data[i * rows] = this.data[i * rows + 5] = this.data[i * rows + 10] = 1;
  }
  private grow(parts: number) {
    const high = Math.max(1, Math.ceil(parts / wide));
    if (this.texture.value && this.texture.value.image.height >= high) return;
    const data = new Float32Array(wide * 4 * 4 * high);
    data.set(this.data.subarray(0, Math.min(data.length, this.data.length)));
    this.data = data;
    this.texture.value?.dispose();
    const t = new T.DataTexture(data, wide * 4, high, T.RGBAFormat, T.FloatType);
    t.needsUpdate = true;
    this.texture.value = t;
    // Bodies write straight into the picture.
    for (const block of this.blocks)
      block.bodies.forEach((b, i) => (b.out = data.subarray((block.at.x + i * block.at.y) * rows, (block.at.x + (i + 1) * block.at.y) * rows)));
  }
  get room() {
    return capacity - this.used;
  }
  // Give the parts of some bodies their places in the picture. Without room they rest.
  block(motions: readonly Motion[], places: T.Matrix4[], lucky = places.length > 1): Block | undefined {
    const n = motions.length;
    if (!n || n * places.length > this.room) return;
    const at = new T.Vector2(this.used, n);
    this.used += n * places.length;
    this.grow(this.used);
    const bodies = places.map((_, i) =>
      // Copies are out of step, but the same on every visit.
      body(motions, lucky ? (i * 0.6180339887 + at.x * 0.137) % 1 : 0, this.data.subarray((at.x + i * n) * rows, (at.x + (i + 1) * n) * rows)),
    );
    const block: Block = { bodies, places, at, center: new T.Vector3(), radius: 1e6, asleep: false };
    this.blocks.push(block);
    for (const b of bodies) advance(b, { dt: 0, rest: true, trains: [] });
    this.texture.value.needsUpdate = true;
    return block;
  }
  // Lets the parts of a shader's shape move. "first" says in GLSL where they begin in the picture.
  shade(shader: Parameters<T.Material['onBeforeCompile']>[0], first: string) {
    shader.uniforms.kRig = this.texture;
    shader.vertexShader =
      declared(first) +
      shader.vertexShader
        .replace('#include <uv_vertex>', `#include <uv_vertex>
          #ifdef USE_MAP
            if(kRow(3).w<0.) vMapUv.x+=kRow(3).x;
          #endif`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=kFacing(objectNormal);')
        // After the author's own lines, so that a pattern stays on the part that moves
        .replace('#include <project_vertex>', 'transformed=kMoved(transformed);\n#include <project_vertex>');
  }
  // The same finish for parts that move
  skin(dressed: T.Material, block?: Block): T.Material {
    const material = this.plain.get(dressed) ?? dressed,
      at = block?.at ?? new T.Vector2(0, 0),
      key = material.uuid + '|' + at.x;
    const known = this.skins.get(key);
    if (known) return known;
    const moved = material.clone(),
      own = material.customProgramCacheKey.bind(material);
    // Cloning copies neither of these.
    moved.onBeforeCompile = (shader, renderer) => {
      material.onBeforeCompile.call(moved, shader, renderer);
      shader.uniforms.kRigAt = { value: at };
      this.shade(shader, 'kRigStart()');
      shader.vertexShader =
        `uniform vec2 kRigAt;
int kRigStart(){
  #ifdef USE_INSTANCING
    return int(kRigAt.x+.5)+gl_InstanceID*int(kRigAt.y+.5);
  #else
    return int(kRigAt.x+.5);
  #endif
}
` + shader.vertexShader;
    };
    moved.customProgramCacheKey = () => own() + '-moving';
    this.skins.set(key, moved);
    this.plain.set(moved, material);
    return moved;
  }
  dispose() {
    for (const skin of this.skins.values()) skin.dispose();
    this.texture.value.dispose();
  }
  source(material: T.Material) {
    return this.plain.get(material) ?? material;
  }
  // A mesh whose parts move: give it the finish, and bounds that hold all its poses
  dress(mesh: T.Mesh, block?: Block) {
    const skin = (m: T.Material) => this.skin(m, block);
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(skin) : skin(mesh.material);
    return mesh;
  }
  // Move everything. Far away and behind the camera nobody sees a horse nod.
  update(around: Around, eye?: T.Vector3, reach = Infinity) {
    for (const block of this.blocks) {
      if (eye && !around.settle && eye.distanceTo(block.center) - block.radius > reach) continue;
      block.bodies.forEach((b, i) =>
        advance(b, {
          ...around,
          world: block.places[i].elements,
          ...(block.walker ?? {}),
        }),
      );
    }
    if (this.blocks.length) this.texture.value.needsUpdate = true;
  }
}

// Bounds of a mesh in all its poses, in the mesh's own space
export function swept(geometry: T.BufferGeometry, motions: readonly Motion[]) {
  const at = geometry.getAttribute('position'),
    mover = geometry.getAttribute('mover');
  const boxes = new Map<number, T.Box3>(),
    p = new T.Vector3();
  for (let i = 0; i < at.count; i++) {
    const k = Math.round(mover.getX(i));
    let box = boxes.get(k);
    if (!box) boxes.set(k, (box = new T.Box3()));
    box.expandByPoint(p.fromBufferAttribute(at, i));
  }
  const all = new T.Box3(),
    m = new T.Matrix4(),
    part = new T.Box3();
  // Corners without a motion stay where they are.
  const still = boxes.get(-1);
  if (still) all.union(still);
  boxes.delete(-1);
  poses(motions, (out) => {
    for (const [k, box] of boxes) {
      const o = k * rows;
      m.set(out[o], out[o + 1], out[o + 2], out[o + 3], out[o + 4], out[o + 5], out[o + 6], out[o + 7], out[o + 8], out[o + 9], out[o + 10], out[o + 11], 0, 0, 0, 1);
      all.union(part.copy(box).applyMatrix4(m));
    }
  }, boxes.keys());
  // Cloth blows out a little.
  return all.expandByScalar(motions.some((o) => o.does === 'wave') ? 0.4 : 0.02);
}
