// Add detail to a standard finish with a few lines of GLSL. The app's lights, shadows,
// fog and evening keep working, because only these places in the shader change.
import * as T from 'three';
import { most, night, time, trains, wind } from '../motion/air.ts';

export { night, time, trains, wind };

const shared = `
uniform float kTime;
uniform float kNight;
varying vec3 kPos;
varying vec3 kUp;
varying float kLens;
float kHash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float kNoise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(kHash(i),kHash(i+vec2(1.,0.)),f.x),mix(kHash(i+vec2(0.,1.)),kHash(i+1.),f.x),f.y);
}
float kFbm(vec2 p){
  float s=0., a=.5;
  for(int i=0;i<4;i++){ s+=a*kNoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; }
  return s/.9375;
}
`;
// How much of a pattern of this size, in metres, the picture can show. Fades fine detail
// out before it starts to flicker. It goes by distance and angle, because a derivative
// jumps between triangles, and kBump would draw those jumps as lines.
const seen = `
float kSeen(float size){
  float facing=max(.12,abs(dot(normalize(cameraPosition-kPos+vec3(0.,5.4,0.)),normalize(kUp))));
  return 1.-smoothstep(.22,.62,length(vViewPosition)*kLens*sqrt(1.+1./(facing*facing))/size);
}
`;
// For the author's own motion. kWind is 0 when the scenery stands still. kNear is the distance
// from a point of the table to the closest car of a train.
const about = `
uniform float kWind;
uniform vec4 kTrain[${most}];
float kNear(vec2 p){ float d=1e5; for(int i=0;i<${most};i++) d=min(d,distance(p,kTrain[i].xy)); return d; }
`;
// Your functions are declared in both shaders. Corners of a mesh show all detail.
const near = 'float kSeen(float size){ return 1.; }\n';
export interface Dress {
  // Your own values: a number, a T.Color, a T.Vector2/3/4 or a texture
  uniforms?: Record<string, unknown>;
  // GLSL functions
  common?: string;
  // Change "transformed", the corner's position in the model
  vertex?: string;
  // Change "diffuseColor.rgb", the paint (linear)
  color?: string;
  // Change "roughnessFactor", from 0 (mirror) to 1 (chalk)
  rough?: string;
  // Change "normal". kBump(normal, height, strength) tilts it along a height pattern.
  normal?: string;
  // Change "reflectedLight": directDiffuse from lamps and sun, indirectDiffuse from the sky
  light?: string;
  // Add to "totalEmissiveRadiance"
  glow?: string;
}
const bump = `
vec3 kBump(vec3 n, float h, float strength){
  vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition);
  vec3 r1=cross(py,n), r2=cross(n,px);
  float det=dot(px,r1);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
  return normalize(abs(det)*n-strength*g);
}
`;
let count = 0;
export function dress<M extends T.Material>(material: M, parts: Dress): M {
  const before = material.onBeforeCompile.bind(material),
    key = 'dress-' + ++count;
  const uniforms = Object.fromEntries(
    Object.entries(parts.uniforms ?? {}).map(([name, v]) => [
      name,
      v && typeof v === 'object' && 'value' in v ? (v as T.IUniform) : { value: v },
    ]),
  );
  const declared = Object.entries(uniforms)
    .map(([name, { value }]) => {
      const type =
        value instanceof T.Color || value instanceof T.Vector3
          ? 'vec3'
          : value instanceof T.Vector2
            ? 'vec2'
            : value instanceof T.Vector4
              ? 'vec4'
              : value instanceof T.Texture
                ? 'sampler2D'
                : typeof value === 'boolean'
                  ? 'bool'
                  : 'float';
      return 'uniform ' + type + ' ' + name + ';\n';
    })
    .join('');
  const code = Object.entries(parts).map(([name, text]) => (name === 'uniforms' ? '' : text)).join('\n'),
    aware = /\b(kNear|kTrain|kWind)\b/.test(code) && !material.userData.aware;
  if (aware) material.userData.aware = true;
  const again = !!material.userData.dressed;
  material.userData.dressed = true;
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, uniforms, { kTime: time, kNight: night }, aware ? { kWind: wind, kTrain: trains } : {});
    // Everything the standard shader declares comes before this point.
    const declare = (source: string, code: string) => source.replace(/void main\(\)\s*\{/, (main) => code + '\n' + main);
    const insert = (source: string, after: string, code?: string) =>
      code ? source.replace('#include <' + after + '>', '#include <' + after + '>\n{\n' + code + '\n}\n') : source;
    const own = (aware ? about : '') + declared + (parts.common ?? '');
    let { vertexShader: v, fragmentShader: f } = shader;
    if (!again)
      v = v.replace(
        '#include <project_vertex>',
        `vec4 kWorld=vec4(transformed,1.); vec3 kTurned=vec3(normal);
        #ifdef USE_INSTANCING
          kWorld=instanceMatrix*kWorld; kTurned=mat3(instanceMatrix)*kTurned;
        #endif
        kWorld=modelMatrix*kWorld; kPos=kWorld.xyz+vec3(0.,5.4,0.); kUp=normalize(mat3(modelMatrix)*kTurned);
        // The size of a pixel at a distance of one metre, in a picture 1000 pixels high
        kLens=.002/projectionMatrix[1][1];
        #include <project_vertex>`,
      );
    v = declare(insert(v, 'begin_vertex', parts.vertex), (again ? '' : shared + near) + own);
    f = insert(f, 'color_fragment', parts.color);
    f = insert(f, 'roughnessmap_fragment', parts.rough);
    f = insert(f, 'normal_fragment_maps', parts.normal);
    f = insert(f, 'emissivemap_fragment', parts.glow);
    f = insert(f, 'lights_fragment_end', parts.light);
    shader.vertexShader = v;
    shader.fragmentShader = declare(f, (again ? '' : shared + seen + bump) + own);
  };
  material.customProgramCacheKey = () => key;
  return material;
}
