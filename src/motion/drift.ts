// Small things in the air: snow, petals, smoke, sparks, and what a train whirls up. Each kind
// is one draw call. The graphics card works out where every piece is from the clock alone.
import * as T from 'three';
import { most, night, time, trains, wind } from './air.ts';

export const drifts = ['snow', 'fall', 'whirl', 'smoke', 'sparks'] as const;
export interface Drift {
  does: (typeof drifts)[number];
  name: string;
  color: number;
  // Metres across
  size: number;
  // x, y, z and one more: how far it falls, or how big the puff is
  points: Float32Array;
  // From the start to the end of a piece
  seconds: number;
  // Metres that the wind carries it, and that smoke rises
  drift: number;
  height: number;
  // Metres at which a train whirls things up
  reach: number;
  // From 0, all the time, to 1, only in strong gusts
  gusts: number;
}
export interface SmokeWish {
  // Metres across, and how high and how far it goes before it fades
  size?: number;
  height?: number;
  drift?: number;
  // From the chimney until it is gone
  seconds?: number;
  puffs?: number;
  // From 0, all the time, to 1, only in strong gusts
  gusts?: number;
}
export interface FallWish {
  name?: string;
  size?: number;
  seconds?: number;
  // Metres that the wind carries a piece on its way down
  drift?: number;
  gusts?: number;
}
// One puff follows the other.
export function smoke(at: readonly number[], wish: SmokeWish & { color?: number } = {}): Drift {
  const { size = 0.7, height = 5, drift = 2.6, seconds = 7, puffs = 26, gusts = 0, color = 0xd9d6d0 } = wish,
    n = Math.min(60, Math.max(1, Math.round(puffs)));
  return {
    does: 'smoke', name: 'Smoke', color, size, seconds, drift, height, reach: 0, gusts,
    points: Float32Array.from({ length: n * 4 }, (_, i) => (i % 4 < 3 ? at[i % 4] : 1)),
  };
}
// Down from these points: [x, y, z, how far]
export function falling(from: readonly (readonly number[])[], wish: FallWish & { color?: number } = {}): Drift {
  const { size = 0.24, seconds = 18, drift = 4.5, gusts = 0, color = 0xf9c3d3 } = wish,
    points = new Float32Array(from.length * 4);
  from.forEach((p, i) => points.set([p[0], p[1], p[2], p[3] ?? Math.max(0.5, p[1])], i * 4));
  return { does: 'fall', name: wish.name ?? 'Falling pieces', color, size, seconds, drift, height: 0, reach: 0, gusts, points };
}
// What comes out of a model, kept in the user data of its group
export type Vent = ({ smoke: number[] } & SmokeWish & { color?: number }) | ({ falling: number[][] } & FallWish & { color?: number });
export const vent = (v: Vent) => ('smoke' in v ? smoke(v.smoke, v) : falling(v.falling, v));

// Pieces that a scenery can have in all, and of each kind
export const pieces = { all: 26_000, snow: 10_000 };

const common = `
uniform float kTime; uniform float kNight; uniform float kWind; uniform vec4 kTrain[${most}];
uniform float uSize; uniform float uSeconds; uniform float uDrift; uniform float uHeight; uniform float uReach; uniform float uGusts; uniform float uFew;
attribute vec4 seat;
varying vec2 vC; varying float vA; varying float vN;
float dHash(float n){ return fract(sin(n*12.9898+4.1414)*43758.5453); }
`;
// Each leaves the piece's place in "p", its size in "s", and how solid it is in vA.
const places: Record<Drift['does'], string> = {
  // Round the camera, so that every view has enough of it
  snow: `
    vec3 box=vec3(56.,34.,56.)*max(1.,(cameraPosition.y+5.4)/22.);
    vec3 fall=vec3(.35*kTime+.02*sin(kTime+r*40.),-1.5*kTime*(.75+.5*r),.15*kTime)/box;
    vec3 q=(fract(seat.xyz+fall-cameraPosition/box)-.5)*box;
    q.xz+=.35*vec2(sin(kTime*1.1+r*70.),cos(kTime*.9+r*50.));
    s*=(.7+r*1.)*box.x/56.*smoothstep(2.,6.,length(q));
    p=cameraPosition+q;`,
  fall: `
    float f=fract(r*13.7+kTime/uSeconds*(.7+.6*fract(r*37.)));
    float loose=min(1.,seat.w*.2);
    p.y-=f*seat.w;
    p.xz+=f*uDrift*vec2(.93,.36)+loose*.5*vec2(sin(f*22.+r*50.),cos(f*17.+r*80.));
    float gust=.5+.32*sin(kTime*.43+seat.x*.05+seat.z*.03)+.18*sin(kTime*1.1+seat.x*.11);
    s*=smoothstep(0.,.05,f)*(1.-smoothstep(.95,1.,f))*mix(1.,smoothstep(.55,.85,gust),uGusts);
    spin=f*34.+r*99.;`,
  whirl: `
    float k=0.; vec2 push=vec2(0.);
    for(int i=0;i<${most};i++){
      vec2 v=p.xz-kTrain[i].xy; float d=length(v);
      float w=kTrain[i].z*smoothstep(uReach,uReach*.2,d)*step(abs(kTrain[i].w-p.y),5.);
      if(w>k){ k=w; push=v/max(d,.1); }
    }
    k*=kWind;
    float q=fract(r*57.);
    spin=k*(kTime*9.+q*9.)+r*99.;
    p.y+=k*(.4+uHeight*q)*(.62+.38*sin(kTime*3.1+r*60.));
    p.xz+=k*(push*1.6*q+.7*vec2(sin(kTime*4.+r*90.),cos(kTime*3.4+r*70.)));`,
  smoke: `
    float f=fract(r+kTime/uSeconds);
    p.y+=uHeight*(1.-pow(1.-f,1.5));
    p.xz+=vec2(.91,.41)*uDrift*f*sqrt(f)+(.12+.5*f)*seat.w*uSize*vec2(sin(kTime*.7+r*61.+f*5.),cos(kTime*.6+r*83.+f*4.));
    float gust=.5+.32*sin(kTime*.43+seat.x*.05+seat.z*.03)+.18*sin(kTime*1.1+seat.x*.11);
    vA=smoothstep(0.,.1,f)*pow(1.-f,1.4)*mix(1.,smoothstep(.5,.85,gust),uGusts);
    s*=seat.w*(.6+2.1*sqrt(f)*f+.5*f)*uFew;`,
  sparks: `
    float f=fract(r*7.3+kTime/uSeconds*(.7+.6*fract(r*37.)));
    p.y+=uHeight*f;
    p.xz+=(.1+.4*f)*uHeight*.35*vec2(sin(kTime*2.1+r*61.+f*7.),cos(kTime*1.7+r*83.+f*6.))+uDrift*f*f*vec2(.91,.41);
    s*=(1.-f)*(.6+.8*fract(r*91.));
    vA=1.-f;`,
};
const facing = `
    vec3 across=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    transformed=p+(across*vC.x+up*vC.y)*s;`;
const tumbling = `
    transformed=p+s*(vec3(cos(spin),.35*sin(spin*1.3),sin(spin))*vC.x+vec3(-sin(spin)*.5,cos(spin*.7),cos(spin)*.6)*vC.y);
    vA=.82+.3*abs(cos(spin*.7));`;
const quad = (() => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0], 3));
  g.setIndex([0, 1, 2, 1, 3, 2]);
  return g;
})();

export interface Air {
  mesh: T.Mesh<T.InstancedBufferGeometry>;
  all: number;
  does: Drift['does'];
  // Fewer pieces of smoke are larger, so that a plume stays a plume
  few: T.IUniform<number>;
}
export function drift(o: Drift): Air {
  const soft = o.does === 'smoke',
    n = o.points.length / 4;
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', quad.getAttribute('position'));
  geometry.setIndex(quad.index);
  geometry.setAttribute('seat', new T.InstancedBufferAttribute(o.points, 4));
  geometry.instanceCount = n;
  const few = { value: 1 };
  const material = new T.MeshBasicMaterial({
    color: o.color,
    side: T.DoubleSide,
    ...(soft
      ? {
          transparent: true,
          depthWrite: false,
          // The alpha of the picture belongs to the engines' steam.
          blending: T.CustomBlending,
          blendSrc: T.SrcAlphaFactor,
          blendDst: T.OneMinusSrcAlphaFactor,
          blendSrcAlpha: T.ZeroFactor,
          blendDstAlpha: T.OneFactor,
        }
      : {}),
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      kTime: time,
      kNight: night,
      kWind: wind,
      kTrain: trains,
      uSize: { value: o.size },
      uSeconds: { value: o.seconds },
      uDrift: { value: o.drift },
      uHeight: { value: o.height },
      uReach: { value: o.reach },
      uGusts: { value: o.gusts },
      uFew: few,
    });
    shader.vertexShader =
      common +
      shader.vertexShader
        .replace(
          '#include <begin_vertex>',
          `vC=position.xy; vA=1.; vN=dHash(float(gl_InstanceID)+.5);
          float r=${soft ? 'fract(float(gl_InstanceID)*.61803399)' : 'vN'}, s=uSize, spin=0.;
          vec3 p=(modelMatrix*vec4(seat.xyz,1.)).xyz, transformed;
          ${places[o.does]}
          ${o.does === 'fall' || o.does === 'whirl' ? tumbling : facing}`,
        )
        // The piece is already in the scene.
        .replace('#include <project_vertex>', 'vec4 mvPosition=viewMatrix*vec4(transformed,1.); gl_Position=projectionMatrix*mvPosition;');
    shader.fragmentShader =
      `uniform float kNight; varying vec2 vC; varying float vA; varying float vN;
      float dNoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        #define dH(q) fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453)
        return mix(mix(dH(i),dH(i+vec2(1.,0.)),f.x),mix(dH(i+vec2(0.,1.)),dH(i+1.),f.x),f.y); }
      ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        soft
          ? `float d=length(vC)*2.;
            float puff=.62*dNoise(vC*3.2+vN*41.)+.38*dNoise(vC*7.5-vN*23.);
            diffuseColor.a=.62*vA*smoothstep(1.,.15,d+.55*(puff-.5));
            diffuseColor.rgb*=(.78+.34*(vC.y+.5))*(.86+.28*puff)*(1.-.8*kNight);`
          : o.does === 'sparks'
            ? 'if(dot(vC,vC)>.25) discard; diffuseColor.rgb*=2.4*vA+.4;'
            : `if(dot(vC,vC)>.25${o.does === 'snow' ? '' : '-.1*abs(vC.x+vC.y)'}) discard; diffuseColor.rgb*=vA*(1.-${o.does === 'snow' ? '.62' : '.8'}*kNight);`,
      );
  };
  material.customProgramCacheKey = () => 'drift-' + o.does;
  const mesh = new T.Mesh(geometry, material);
  mesh.name = o.name;
  // The seasons sort them by color: snow, petals or something else.
  mesh.userData.air = { does: o.does, color: new T.Color(o.color) };
  mesh.raycast = () => {};
  if (o.does === 'snow') mesh.frustumCulled = false;
  else {
    const box = new T.Box3(),
      p = new T.Vector3();
    for (let i = 0; i < n; i++) {
      box.expandByPoint(p.set(o.points[i * 4], o.points[i * 4 + 1], o.points[i * 4 + 2]));
      if (o.does === 'fall') box.expandByPoint(p.setY(p.y - o.points[i * 4 + 3]));
    }
    box.expandByScalar(Math.abs(o.drift) + o.height + o.size * 4 + 1);
    geometry.boundingSphere = box.getBoundingSphere(new T.Sphere());
  }
  return { mesh, all: n, does: o.does, few };
}
// Flakes fill a box round the camera, wherever it goes.
export function flakes(amount = 1): Float32Array {
  const n = Math.round(pieces.snow * 0.9 * Math.min(1.1, Math.max(0, amount))),
    out = new Float32Array(n * 4);
  // Even in three directions, without a pattern
  for (let i = 0; i < n; i++) out.set([(i * 0.8191725) % 1, (i * 0.6710436) % 1, (i * 0.5497005) % 1, 1], i * 4);
  return out;
}
