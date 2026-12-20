import * as T from 'three';
import {Movement} from './railway/line.ts';
import {Train} from './vehicles/train.ts';
import {land} from './world/land.ts';
import {rails} from './world/track.ts';
import {lighting} from './render/light.ts';
import {buildings,interior} from './world/buildings.ts';
import {foliage} from './world/foliage.ts';
import {platformProps} from './world/platform.ts';
import {workshop} from './world/workshop.ts';
import {lens} from './render/lens.ts';
import {Navigation,views,type View} from './render/navigation.ts';
import {desk} from './interface/desk.ts';

const canvas=document.querySelector<HTMLCanvasElement>('#railway')!;
const boot=document.getElementById('boot')!;
const query=new URLSearchParams(location.search);
const motion=new Movement();
motion.paused=query.has('still');

function start(){
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance'});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.info.autoReset=false;
  const scene=new T.Scene();
  const light=lighting(scene,renderer),room=workshop(scene);
  const time=land(scene);
  rails(scene);
  buildings(scene);platformProps(scene);foliage(scene);
  const train=new Train(scene);
  let dusk=false,focus=true,dirty=true;
  const applyLight=(evening:boolean)=>{
    dirty=true;dusk=evening;light(dusk);room(dusk);interior(dusk);
  };
  const nav=new Navigation(canvas,scene,(v,i)=>{dirty=true;ui.view(v,i)});
  const camera=nav.camera;
  const render=lens(renderer,camera);
  const ui=desk(motion,{
    change:(v,i)=>nav.mode(v,i), light:applyLight, lens:on=>{focus=on;dirty=true}, key:(code,down)=>nav.key(code,down),
    seek:s=>{
      dirty=true;motion.distance=s;train.steam.reset();train.update(s,time.value,0);
      nav.move(0,train.frames,s);
    }
  },{dusk:query.has('dusk'),clean:query.has('clean')});
  const resize=()=>{
    dirty=true;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.8,Math.sqrt(2190000/(w*h))));
    renderer.setSize(w,h,false);nav.resize(w,h);
  };
  resize();window.addEventListener('resize',resize);
  // Deterministic linkable views also make it possible to review the same frame repeatedly.
  if(query.has('s')&&Number.isFinite(Number(query.get('s'))))motion.distance=Number(query.get('s'));
  const requested=query.get('view') as View;
  train.update(motion.distance,0,0);
  nav.move(0,train.frames,motion.distance);
  const subject=Number(query.get('car'));
  nav.mode(views.includes(requested)?requested:'follow',Number.isInteger(subject)&&subject>=0&&subject<train.frames.length?subject:0);
  if(query.has('cam')){
    const ar=query.get('cam')!.split(',').map(Number);
    if(ar.length===6&&ar.every(Number.isFinite)){
      nav.mode('free');
      camera.position.fromArray(ar);nav.controls.target.fromArray(ar,3);
    }
  }
  const lastView=new T.Matrix4();
  let lastFocus=-1,lastFov=-1;
  let last=0;
  let frames=0;
  const frame=(now:number)=>{
    const dt=last===0?0:Math.min(.1,(now-last)/1000);
    last=now;motion.advance(dt);
    if(!motion.paused){
      time.value+=dt;
      train.update(motion.distance,time.value,dt);
      dirty=true;
    }
    nav.move(dt,train.frames,motion.distance);
    camera.updateMatrix();
    // Orbit damping, zoom and keyboard travel must still work while the clock is stopped.
    // Avoid rendering and updating the DOM when the paused scene has settled.
    const changed=dirty||camera.fov!==lastFov||Math.abs(lastFocus-nav.focus)>1e-6||
      camera.matrix.elements.some((value,i)=>Math.abs(value-lastView.elements[i])>1e-7);
    if(changed){
      if(dirty)ui.update(train.frames);
      renderer.info.reset();
      render(scene,nav.focus,focus?nav.blur:0,dusk);
      lastView.copy(camera.matrix);lastFocus=nav.focus;lastFov=camera.fov;
      dirty=false;
    }
    if(frames===0){
      boot.classList.add('ready');
      if(!motion.paused&&!query.has('clean'))ui.welcome();
      performance.mark('railway-ready');
      if(import.meta.env.DEV) console.info('Railway ready',renderer.info.render.calls,renderer.info.render.triangles);
    }
    frames++;
    requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange',()=>{last=0;dirty=true});
  canvas.addEventListener('webglcontextlost',()=>{boot.classList.remove('ready');boot.textContent='Restoring the railway…'});
  canvas.addEventListener('webglcontextrestored',()=>location.reload());
  frame(performance.now());
}

function load(){
  try{start()}catch(e){
    console.error(e);
    boot.innerHTML='Unable to start the railway<small>This scene needs WebGL 2. Try a current browser with hardware acceleration enabled, then reload.</small>';
  }
}
requestAnimationFrame(()=>requestAnimationFrame(load));
