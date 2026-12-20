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
  let dusk=false,focus=true;
  const applyLight=(evening:boolean)=>{
    dusk=evening;light(dusk);room(dusk);interior(dusk);
  };
  const nav=new Navigation(canvas,scene,v=>ui.view(v));
  const camera=nav.camera;
  const render=lens(renderer,camera);
  const ui=desk(motion,{
    change:(v)=>nav.mode(v), light:applyLight, lens:on=>focus=on, key:(code,down)=>nav.key(code,down),
    seek:s=>{
      motion.distance=s;train.steam.reset();train.update(s,time.value,0);
      nav.move(0,train.frames[0],s);
    }
  });
  const resize=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.8,Math.sqrt(2190000/(w*h))));
    renderer.setSize(w,h,false);nav.resize(w,h);
  };
  resize();window.addEventListener('resize',resize);
  // Deterministic linkable views also make it possible to review the same frame repeatedly.
  if(query.has('s')&&Number.isFinite(Number(query.get('s'))))motion.distance=Number(query.get('s'));
  motion.paused=query.has('still');
  if(motion.paused)document.getElementById('play')!.click(),document.getElementById('play')!.click();
  if(query.has('dusk'))document.getElementById('daylight')!.click();
  if(query.has('clean'))document.getElementById('hide')!.click();
  const requested=query.get('view') as View;
  train.update(motion.distance,0,0);
  nav.move(0,train.frames[0],motion.distance);
  nav.mode(views.includes(requested)?requested:'follow');
  if(query.has('cam')){
    const ar=query.get('cam')!.split(',').map(Number);
    if(ar.length===6&&ar.every(Number.isFinite)){
      nav.mode('free');
      camera.position.fromArray(ar);nav.controls.target.fromArray(ar,3);
    }
  }
  let last=0;
  let frames=0;
  const frame=(now:number)=>{
    const dt=last===0?0:Math.min(.1,(now-last)/1000);
    last=now;motion.advance(dt);
    if(!motion.paused)time.value+=dt;
    train.update(motion.distance,time.value,motion.paused?0:dt);
    nav.move(dt,train.frames[0],motion.distance);
    ui.update(train.frames);
    renderer.info.reset();
    render(scene,nav.focus,focus?nav.blur:0,dusk);
    if(frames===0){
      boot.classList.add('ready');
      if(!motion.paused&&!query.has('clean'))ui.welcome();
      performance.mark('railway-ready');
      if(import.meta.env.DEV) console.info('Railway ready',renderer.info.render.calls,renderer.info.render.triangles);
    }
    frames++;
    requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange',()=>last=0);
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

