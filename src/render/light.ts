import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {glow,warm} from './kit.ts';

export function lighting(scene:T.Scene,renderer:T.WebGLRenderer){
  const sun=new T.DirectionalLight();
  sun.position.set(-104,86,-58);
  const fill=new T.HemisphereLight(0xfff6e1,0xc3a080);
  const side=new T.DirectionalLight(0xffebce,.55);
  side.position.set(-10,6,6);
  sun.castShadow=true;
  const max=renderer.capabilities.maxTextureSize;
  const n=Math.min(max,3072);
  sun.shadow.mapSize.set(n,n);
  Object.assign(sun.shadow.camera,{left:-96,right:96,bottom:-78,top:78,near:1,far:282});
  sun.shadow.bias=-.00015;sun.shadow.normalBias=.043;sun.shadow.radius=1.6;
  scene.add(sun,fill,side);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const pm=new T.PMREMGenerator(renderer);
  const room=new RoomEnvironment();
  scene.environment=pm.fromScene(room,.02).texture;
  pm.dispose();room.dispose();
  const fog=new T.FogExp2(0xe6bf91);
  scene.fog=fog;
  scene.background=fog.color;
  function set(dusk:boolean){
    sun.color.set(dusk?0xffab7b:0xffdfae);sun.intensity=dusk?.95:4.7;
    fill.color.set(dusk?0x9cadfc:0xe5edff);fill.intensity=dusk?.61:1.12;
    fill.groundColor.set(dusk?0x776278:0xcf986c);
    side.intensity=dusk?.13:.5;
    scene.environmentIntensity=dusk?.13:.513;
    warm.emissiveIntensity=dusk?6:1.8;
    glow.opacity=dusk?1:.54;
    fog.color.set(dusk?0x3c4658:0xe6bf91);fog.density=.00126;
  }
  set(false);
  return set;
}
