import * as T from 'three';
import {random} from '../render/kit.ts';
import finishShader from '../shaders/lacquer.glsl?raw';

function microtexture(){
  const n=128,r=random(611);
  const bytes=new Uint8Array(n*n*2);
  for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(256*r());
  const tex=new T.DataTexture(bytes,n,n,T.RGFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true;
  tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.needsUpdate=true;
  return tex;
}

const grain=microtexture();
function coating(roughness:number,metalness:number) {
  const mat=new T.MeshStandardMaterial({roughness,metalness,vertexColors:true});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.finishGrain={value:grain};
    shader.vertexShader='varying vec3 vPart;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvPart = position;');
    shader.fragmentShader='varying vec3 vPart;\nuniform sampler2D finishGrain;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+finishShader)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+.026*normalJitter);');
  };
  return mat;
}

export const paint=coating(.233,.265);
export const casting=coating(.354,.47);
export const blued=coating(.289,.695);
export const bright=coating(.207,.837);
export const lining=coating(.255,.492);
export const glazing=new T.MeshStandardMaterial({
  transparent:true,opacity:.407,depthWrite:false,roughness:.083,metalness:.38,
  color:0x3e4f47,side:T.DoubleSide,envMapIntensity:1.55,
});

export const iron=0x292928, soot=0x171719, black=0x0d0e0e, steel=0xaea798, nickel=0xccc6b5,
  red=0xa92610, oxblood=0x6a140c, brass=0xd09c4d, gold=0xf5c367, pine=0x214431, trim=0xe7d498, copper=0xbf6d36;
export const sides=[-1,1];
