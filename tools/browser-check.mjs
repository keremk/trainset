// Build first. Uses a private loopback port and the installed Chrome, without downloading a browser.
import {chromium} from 'playwright-core';
import {preview} from 'vite';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

const profile=process.argv.includes('--profile'), shots=process.argv.includes('--shots');
const dir='.local/review';
if(shots)await mkdir(dir,{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:0,open:false}});
const url=server.resolvedUrls.local[0];
let browser;
try{
  browser=await chromium.launch({channel:'chrome',headless:true});
  const p=await browser.newPage({viewport:{width:1280,height:800}});
  const failures=[];
  p.on('pageerror',err=>failures.push(err.message));
  p.on('console',msg=>{if(msg.type()==='error')failures.push(msg.text())});
  p.on('requestfailed',r=>failures.push(r.url()));
  const active=()=>p.getAttribute('[data-cam][aria-pressed=true]','data-cam');
  const pos=()=>p.getAttribute('#dot0','transform');
  const capture=async name=>{if(shots)await p.screenshot({path:dir+'/'+name+'.png'})};
  async function load(params=''){
    await p.goto(url+'?'+params);
    await p.waitForSelector('#boot.ready',{state:'attached',timeout:15000});
    await p.waitForFunction(()=>getComputedStyle(document.getElementById('boot')).opacity==='0');
  }
  async function measure(n){
    // Interval timing includes browser scheduling, compositor, CPU and GPU load.
    return p.evaluate(async n=>{
      const times=[];
      let previous=0;
      for(let f=0;f<=n+20;f++){
        const stamp=await new Promise(requestAnimationFrame);
        if(f>20)times.push(stamp-previous);
        previous=stamp;
      }
      times.sort((a,b)=>a-b);
      return {
        samples:times.length,
        medianMs:Number(times[Math.floor(.5*n)].toFixed(2)),
        p95Ms:Number(times[Math.ceil(.95*n)-1].toFixed(2)),
        meanFPS:Number((1000*n/times.reduce((a,b)=>a+b,0)).toFixed(1))
      };
    },n);
  }
  await load();
  const env=await p.evaluate(()=>{
    const gl=document.querySelector('canvas').getContext('webgl2');
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    return [ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'Unknown GPU',
      gl.drawingBufferWidth,gl.drawingBufferHeight,
      Math.round(performance.getEntriesByName('railway-ready')[0].startTime)];
  });
  console.log('Chrome',browser.version(),env,'(last number is first scene submission in ms)');
  if(profile){
    for(const preset of ['follow','cab','layout']){
      await load('view='+preset+'&s=26');
      console.log(preset,await measure(120));
    }
    await load();
  }
  assert.equal(await active(),'follow');
  for(const [key,name] of [['ArrowLeft','Coach'],['ArrowRight','Locomotive']]){
    await p.keyboard.press(key);
    assert.equal(await p.textContent('#carname'),name);
  }
  for(const name of ['Tank wagon','Goods van','Coach','Locomotive']){
    await p.click('#next');assert.equal(await p.textContent('#carname'),name);
  }
  const x0=await pos();
  await p.waitForTimeout(380);
  assert.notEqual(await pos(),x0);
  await p.keyboard.press('Space');
  await p.waitForTimeout(180);
  const x1=await pos();
  await p.waitForTimeout(250);
  assert.equal(await pos(),x1);
  await p.click('#reverse');assert.equal(await p.getAttribute('#reverse','aria-pressed'),'true');
  await p.click('#play');await p.waitForTimeout(420);
  assert.notEqual(await pos(),x1);
  await p.click('#play');
  await p.click('#slider',{position:{x:12,y:9}});
  assert.ok(Number(await p.textContent('#speed'))<20);
  await p.click('#map',{position:{x:15,y:25}});
  assert.notEqual(await pos(),x1);
  for(const view of ['bridge','layout','platform','cab','free','follow']){
    await p.click('[data-cam="'+view+'"]');
    assert.equal(await active(),view);
  }
  await p.click('#restart');
  await p.keyboard.press('2');
  await p.mouse.move(655,300);await p.mouse.down();await p.mouse.move(564,329,{steps:5});await p.mouse.up();
  await p.mouse.wheel(0,-170);
  await p.keyboard.down('w');await p.waitForTimeout(120);await p.keyboard.up('w');
  assert.equal(await active(),'free');
  await p.click('#daylight');await p.click('#aperture');
  assert.equal(await p.getAttribute('#aperture','aria-pressed'),'false');
  await p.click('#help');assert.ok(await p.isVisible('#guide'));await p.keyboard.press('Escape');
  await p.click('#hide');assert.ok(await p.isVisible('#restore'));await p.click('#restore');
  await p.click('#restart');assert.equal(await active(),'follow');
  if(shots){
    for(const [name,q] of Object.entries({start:'',oil:'car=1&s=36',van:'car=2&s=47',coach:'car=3&s=59',station:'view=platform&s=34',cab:'view=cab&s=57',bridge:'view=bridge&s=69',west:'s=112',bend:'s=154',mill:'s=210',river:'s=190',east:'s=305',plan:'view=layout',dusk:'dusk',macro:'cam=0,4.2,40,9,3,33'})){
      await load('still&'+q);
      await capture(name);
    }
    await load('s=20');await p.waitForTimeout(1300);
    await capture('run');
  }
  for(const [w,h] of [[1440,900],[1024,768],[800,600],[844,390],[390,844],[360,740]]){
    await p.setViewportSize({width:w,height:h});
    await p.waitForTimeout(240);
    const bad=await p.evaluate(()=>{
      const all=[...document.querySelectorAll('header .tools,header #brand,#subject,.panel')].map(e=>e.getBoundingClientRect()).filter(b=>b.width>0);
      return all.some((a,i)=>a.left<-.01||a.top<-.01||a.right>innerWidth+.01||a.bottom>innerHeight+.01||
        all.slice(i+1).some(b=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom));
    });
    assert.equal(bad,false,'Controls overlap at '+w+'×'+h);
    if(w===390||w===844)await capture('mobile'+w);
  }
  assert.deepEqual(failures,[]);
  console.log('Browser checks passed');
}finally{
  await browser?.close();
  await server.close();
}
