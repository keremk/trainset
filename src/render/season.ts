// Draws the season of the table. three.js puts the code below into every finish, where it stays
// empty until a table needs it: a dry table compiles and draws exactly what it always did.
import * as T from 'three';
import type { Season } from '../railway/season.ts';
import body from '../shaders/season.glsl?raw';
import { photograph } from './lens.ts';
import { leafKinds, whenIndoors, type SeasonKind } from './season-kinds.ts';

const chunks = T.ShaderChunk as unknown as Record<string, string>;
const only = (code: string) => '\n#ifdef SEASON\n' + code + '\n#endif\n';
// These two pairs are in every lit finish, and the app doesn't use what they are meant for.
chunks.logdepthbuf_pars_vertex += only('varying vec3 vSea;');
chunks.logdepthbuf_vertex += only(`vSea=position*length(modelMatrix[0].xyz);
#ifdef USE_INSTANCING
  vSea*=length(instanceMatrix[0].xyz);
#endif`);
chunks.logdepthbuf_pars_fragment += only(`
varying vec3 vSea;
uniform vec4 sea;
// Half the width and depth of the table, and how high the map from above begins and how far it reaches
uniform vec4 seaTable;
uniform highp sampler2D seaSky;
uniform mediump sampler3D seaGrain;
float seaHash(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
// A value between 0 and 1 in every corner of a grid, and soft steps between them. Working the
// corners out here instead took a third of the time of a picture.
float seaNoise(vec3 p){
  vec3 i=floor(p), f=p-i;
  return textureLod(seaGrain,(i+f*f*(3.-2.*f)+.5)/32.,0.).r;
}
// Whether the sky reaches this point: not below a bridge, under a roof or inside a house.
// A wire is too thin to count.
float seaOpen(vec3 p, vec3 n, float blur){
  float far=.16+.34*blur, least=p.y+.22+far*min(3.,length(n.xz)/max(n.y,.2)), open=0.;
  for(int i=0;i<4;i++){
    vec2 at=p.xz+far*(i==0?vec2(1.,.3):i==1?vec2(-.3,1.):i==2?vec2(-1.,-.3):vec2(.3,-1.));
    float d=texture2D(seaSky,vec2(at.x,-at.y)/seaTable.xy*.5+.5).r;
    open+=step(seaTable.z-d*seaTable.w,least);
  }
  return smoothstep(.1,.7,open*.25);
}`);
chunks.lights_lambert_fragment = only(body) + chunks.lights_lambert_fragment;
// Snow keeps its shape in the shade: less light from the room around it, and bluer. Plain finishes
// have a blue sky of their own already, in the evening a very blue one.
chunks.lights_fragment_end += only(`#ifdef STANDARD
  reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.44,.54,.66),seaLie);
#else
  vec3 seaShade=reflectedLight.indirectDiffuse;
  reflectedLight.indirectDiffuse=mix(seaShade,.70*mix(vec3(dot(seaShade,vec3(.3,.5,.2))),seaShade,.6),seaLie);
#endif`);
chunks.lights_physical_fragment =
  only(body) +
  chunks.lights_physical_fragment +
  only(`#ifdef USE_CLEARCOAT
  material.clearcoat*=1.-seaLie;
#endif`);

function grain() {
  let seed = 1;
  const data = Uint8Array.from({ length: 32 ** 3 }, () => (seed = (seed * 16807) % 2147483647) >> 23),
    map = new T.Data3DTexture(data, 32, 32, 32);
  map.format = T.RedFormat;
  map.minFilter = map.magFilter = T.LinearFilter;
  map.wrapS = map.wrapT = map.wrapR = T.RepeatWrapping;
  map.unpackAlignment = 1;
  map.needsUpdate = true;
  return map;
}
const top = 110,
  reach = 130;
const fades = 0.9;
// A layer that nothing else uses
const practice = 9;
const asBuilt = () => new T.Vector4(0, 0, 0, 0);
type Lit = (T.MeshStandardMaterial | T.MeshLambertMaterial) & { defines?: Record<string, unknown> };
const lit = (m: T.Material): m is Lit => (m instanceof T.MeshStandardMaterial || m instanceof T.MeshLambertMaterial) && !m.transparent;
// Snow and petals in the air, by color. Dust and leaves are neither.
const snowy = ({ r, g, b }: T.Color) => Math.min(r, g, b) > 0.6 && b >= r * 0.97;
const pink = ({ r, g, b }: T.Color) => r > 0.5 && r > g && b > g;

interface Coat {
  bare: Lit['defines'];
  dressed: Lit['defines'];
}
export class SeasonView {
  // The season that the landscape was built in
  readonly built: Season;
  private readonly sea = { value: asBuilt() };
  private readonly table = { value: asBuilt() };
  private readonly sky: T.IUniform<T.Texture | null> = { value: null };
  private readonly grain = { value: grain() };
  private readonly now = asBuilt();
  private readonly from = asBuilt();
  private readonly goal = asBuilt();
  // Finishes that know the seasons
  private readonly known = new WeakMap<T.Material, Coat>();
  private active = false;
  private way = 1;
  private outdated = true;
  private map?: T.WebGLRenderTarget;
  private scene: T.Scene;
  private renderer: T.WebGLRenderer;
  // Finishes get ready for their first season while the last picture stays on the screen.
  busy = false;

  constructor(
    scene: T.Scene,
    renderer: T.WebGLRenderer,
    half: { x: number; z: number },
  ) {
    whenIndoors(() => this.wear(false));
    this.scene = scene;
    this.renderer = renderer;
    this.table.value.set(half.x + 1, half.z + 1, top, reach);
    const deep = scene.getObjectsByProperty('name', 'Sculpted terrain').some((o) => ((o as T.Mesh).material as T.Material).userData.snow > 0.3);
    this.built = deep ? 'snow' : 'dry';
  }
  // Returns whether anything changes. With a camera the change takes a moment, and "done" follows.
  show(season: Season = this.built, camera?: T.Camera, done?: () => void) {
    const { goal, built } = this,
      as = season === built;
    const next = new T.Vector4(+(season === 'autumn'), +(season === 'snow' && !as), +(season === 'wet'), +(built === 'snow' && !as));
    if (next.equals(goal)) return false;
    goal.copy(next);
    this.from.copy(this.now);
    this.way = 0;
    this.outdated = true;
    if (!camera) {
      this.active = true;
      this.now.copy(goal);
      this.way = 1;
      this.dress();
    } else {
      this.settle();
      void this.prepare(camera).then(done);
    }
    return true;
  }
  // The finishes learn about seasons, a few at a time. The graphics card needs seconds for all of
  // them, so the page begins with it as soon as somebody opens the menu.
  prepare(camera: T.Camera) {
    if (!this.active) this.ready = this.practise(camera).catch(console.warn);
    return this.ready;
  }
  private ready: Promise<void> = Promise.resolve();
  private async practise(camera: T.Camera) {
    const { renderer, scene } = this;
    this.active = this.busy = true;
    // A finish belongs to the kind of picture that it is drawn into.
    const target = photograph(renderer),
      into = <R>(draw: () => R) => {
        const before = renderer.getRenderTarget();
        renderer.setRenderTarget(target);
        try {
          return draw();
        } finally {
          renderer.setRenderTarget(before);
        }
      };
    try {
      this.dress();
      await into(() => {
        this.wear(true);
        return renderer.compileAsync(scene, camera);
      });
      const eye = camera.clone(),
        lights: T.Object3D[] = [],
        first = new Map<T.Material, T.Mesh>();
      eye.userData = { everything: true };
      eye.layers.set(practice);
      scene.traverseVisible((o) => {
        if (o instanceof T.Light) lights.push(o);
        else if (o instanceof T.Mesh) for (const m of [o.material].flat() as T.Material[]) if (this.known.has(m) && !first.has(m)) first.set(m, o);
      });
      const meshes = [...new Set(first.values())];
      while (meshes.length) {
        const some = meshes.splice(0, 2),
          culled = some.map((o) => o.frustumCulled),
          { autoUpdate, needsUpdate } = renderer.shadowMap;
        for (const o of [...lights, ...some]) o.layers.enable(practice);
        for (const o of some) o.frustumCulled = false;
        Object.assign(renderer.shadowMap, { autoUpdate: false, needsUpdate: false });
        this.wear(true);
        into(() => renderer.render(scene, eye));
        Object.assign(renderer.shadowMap, { autoUpdate, needsUpdate });
        for (const o of [...lights, ...some]) o.layers.disable(practice);
        some.forEach((o, i) => (o.frustumCulled = culled[i]));
        await breath();
      }
    } finally {
      target.dispose();
      this.busy = false;
    }
  }
  // The next moment of a change. Returns whether there was one, and whether it was the last.
  step(dt: number): false | 'going' | 'done' {
    if (this.way >= 1 || this.busy) return false;
    this.way = Math.min(1, this.way + dt / fades);
    this.now.lerpVectors(this.from, this.goal, this.way * this.way * (3 - 2 * this.way));
    if (this.way < 1) return 'going';
    this.now.copy(this.goal);
    this.settle();
    return 'done';
  }
  // Something on the table has moved.
  touch() {
    this.outdated = true;
  }
  // The season holds for this picture only. The workshop, the catalog and the paint bench are indoors.
  during<R>(draw: () => R): R {
    if (!this.active) return draw();
    this.wear(true);
    const { x, y, z } = this.now;
    if (this.outdated && x + y + z) this.survey();
    this.sea.value.copy(this.now);
    try {
      return draw();
    } finally {
      this.sea.value.set(0, 0, 0, 0);
    }
  }
  // New finishes come with new models.
  dress() {
    if (!this.active) return;
    this.wear(false);
    this.coats.clear();
    this.scene.traverse((o) => {
      if (!(o instanceof T.Mesh) || !o.material) return;
      for (const m of [o.material].flat() as T.Material[]) {
        if (!lit(m) || this.coats.has(m) || this.furnished(m)) continue;
        if (!this.known.has(m)) this.known.set(m, this.learn(m, o));
        this.coats.set(m, this.known.get(m)!);
      }
    });
    this.settle();
  }
  // Indoors the finishes are as they were before, so none of them has to be made ready twice.
  wear(on: boolean) {
    if (on === this.worn) return;
    this.worn = on;
    for (const [m, { bare, dressed }] of this.coats) {
      m.defines = on ? dressed : bare;
      m.needsUpdate = true;
    }
  }
  private worn = false;
  // The finishes that are on the table now
  private readonly coats = new Map<Lit, Coat>();
  private learn(m: Lit, { name }: T.Mesh): Coat {
    const kind: SeasonKind | undefined = m.userData.season ?? (name === 'Sculpted terrain' ? 'land' : name === 'Water' ? 'water' : undefined);
    const before = m.onBeforeCompile,
      key = m.customProgramCacheKey,
      // By default a finish is told apart by the text of this function.
      own = key === T.Material.prototype.customProgramCacheKey ? () => before.toString() : key.bind(m);
    m.onBeforeCompile = (shader, renderer) => {
      before.call(m, shader, renderer);
      Object.assign(shader.uniforms, { sea: this.sea, seaTable: this.table, seaSky: this.sky, seaGrain: this.grain });
    };
    m.customProgramCacheKey = own;
    return { bare: m.defines, dressed: { ...m.defines, SEASON: '', ...(kind ? { ['SEASON_' + kind.toUpperCase()]: '' } : {}) } };
  }
  private room?: Set<T.Material>;
  private furnished(m: T.Material) {
    if (!this.room) {
      this.room = new Set();
      for (const part of this.scene.children)
        if (part.name === 'Workshop') part.traverse((o) => o instanceof T.Mesh && [o.material].flat().forEach((m) => this.room!.add(m)));
    }
    return this.room.has(m);
  }
  // Leaves, flowers and heaps of snow that are gone throw no shadow either, and cost nothing.
  private settle() {
    const { x: autumn, y: snow, z: rain, w: thaw } = this.way < 1 ? least(this.from, this.goal) : this.goal,
      { goal } = this;
    this.scene.traverse((o) => {
      if (!(o instanceof T.Mesh) || Array.isArray(o.material)) return;
      const { userData } = o.material as T.Material,
        air = o.userData.air as { does: string; color: T.Color } | undefined;
      let gone: boolean | undefined;
      if (userData.leaf === leafKinds.broad || userData.leaf === leafKinds.blossom) gone = snow === 1;
      else if (userData.season === 'blossom') gone = snow === 1;
      else if (userData.season === 'flowers') gone = snow === 1 || autumn === 1;
      else if (userData.season === 'melts') gone = thaw === 1;
      else if (air) {
        const { does, color } = air;
        if (does === 'snow' || ((does === 'fall' || does === 'whirl') && snowy(color))) gone = thaw === 1;
        else if (does === 'fall' || does === 'whirl') {
          gone = snow === 1 || (does === 'whirl' && rain === 1);
          (o.material as T.MeshBasicMaterial).color.copy(color);
          if (goal.x && pink(color)) (o.material as T.MeshBasicMaterial).color.set(0xb8501a);
        }
      }
      if (gone !== undefined) o.layers.mask = gone ? 0 : 1;
    });
  }
  // How high everything on the table reaches, in one picture from above
  private survey() {
    this.outdated = false;
    const { renderer, scene } = this,
      { x, y: z } = this.table.value,
      wide = Math.min(3072, Math.ceil(x * 24)),
      high = Math.ceil((wide * z) / x);
    if (!this.map) {
      const depthTexture = new T.DepthTexture(wide, high, T.UnsignedIntType);
      depthTexture.minFilter = depthTexture.magFilter = T.NearestFilter;
      this.map = new T.WebGLRenderTarget(wide, high, { depthTexture, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
      this.sky.value = depthTexture;
    }
    const camera = new T.OrthographicCamera(-x, x, z, -z, 0, reach);
    camera.position.y = top;
    camera.up.set(0, 0, -1);
    camera.lookAt(0, 0, 0);
    camera.userData.everything = true;
    const hidden: T.Object3D[] = [];
    const hide = (o: T.Object3D) => {
      if (!o.visible) return;
      o.visible = false;
      hidden.push(o);
    };
    // Trains come and go, so they don't keep the snow from the ground.
    for (const o of scene.children) if (o.userData.train || o.name === 'Workshop' || o.name === 'Static shadow depths') hide(o);
    scene.traverseVisible((o) => {
      if (!(o instanceof T.Mesh)) return void (o instanceof T.Sprite || o instanceof T.Line ? hidden.push(o) : 0);
      const m = o.material as T.Material | T.Material[];
      if (o.userData.air || (!Array.isArray(m) && (m.userData.leaf !== undefined || !lit(m) || m.userData.season === 'melts'))) hidden.push(o);
    });
    for (const o of hidden) o.visible = false;
    const material = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false }),
      before = renderer.getRenderTarget(),
      { autoUpdate, needsUpdate } = renderer.shadowMap,
      { overrideMaterial, background } = scene;
    try {
      Object.assign(renderer.shadowMap, { autoUpdate: false, needsUpdate: false });
      Object.assign(scene, { overrideMaterial: material, background: null });
      renderer.setRenderTarget(this.map);
      renderer.clear();
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(before);
      Object.assign(renderer.shadowMap, { autoUpdate, needsUpdate });
      Object.assign(scene, { overrideMaterial, background });
      for (const o of hidden) o.visible = true;
      material.dispose();
    }
  }
}
// Lets the page draw and react. A page in the background gets no animation frames.
const breath = () =>
  new Promise<void>((go) => {
    const late = setTimeout(go, 200);
    requestAnimationFrame(() => (clearTimeout(late), go()));
  });
// While one season gives way to another, only what is missing in both stays away.
const least = (a: T.Vector4, b: T.Vector4) => a.clone().min(b);
