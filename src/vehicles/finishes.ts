import * as T from 'three';
import { catalog } from '../railway/catalog.ts';
import { random } from '../render/kit.ts';
import finishShader from '../shaders/lacquer.glsl?raw';

function microtexture() {
  const n = 128,
    r = random(611);
  const bytes = new Uint8Array(n * n * 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(256 * r());
  const tex = new T.DataTexture(bytes, n, n, T.RGFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export const grain = microtexture();
function coating(roughness: number, metalness: number) {
  const mat = new T.MeshStandardMaterial({ roughness, metalness, vertexColors: true });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.finishGrain = { value: grain };
    shader.vertexShader =
      'varying vec3 vPart;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvPart = position;',
      );
    shader.fragmentShader =
      'varying vec3 vPart;\nuniform sampler2D finishGrain;\n' +
      shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + finishShader)
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\nnormal=normalize(normal+.026*normalJitter);',
        );
  };
  return mat;
}

export const paint = coating(0.244, 0.242);
// The deck and logs use the same fine grain, with a non-metallic binder.
export const timberGrain = coating(0.69, 0);
export const casting = coating(0.354, 0.47);
export const blued = coating(0.289, 0.695);
export const bright = coating(0.207, 0.837);
export const lining = coating(0.255, 0.492);
export const glazing = new T.MeshStandardMaterial({
  transparent: true,
  opacity: 0.407,
  depthWrite: false,
  roughness: 0.083,
  metalness: 0.38,
  color: 0x3e4f47,
  side: T.DoubleSide,
  envMapIntensity: 1.55,
});

export const iron = 0x292928,
  soot = 0x171719,
  black = 0x0d0e0e,
  steel = 0xaea798,
  nickel = 0xccc6b5,
  red = 0xa9321a,
  oxblood = 0x6a140c,
  brass = 0xd09c4d,
  pine = catalog.engine.color,
  trim = 0xe7d498,
  copper = 0xbf6d36;
export const sides = [-1, 1];
