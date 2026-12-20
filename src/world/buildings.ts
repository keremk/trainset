import * as T from 'three';
import {Batch,PI,TAU,blackIron,lettering,matte,metal,random,satin,texture,warm} from '../render/kit.ts';
import {granules,masonry} from './materials.ts';
import {height} from './fields.ts';

const wood=0x613a24, oak=0x96623d, beam=0x462e21, cream=0xf5dfb2, ivory=0xf8edcc, bottle=0x254338;
const pane=new T.MeshStandardMaterial({color:0x334745,roughness:.181,metalness:.39,emissive:0xff9f40,emissiveIntensity:.065,emissiveMap:texture(128,128,c=>{
  const g=c.createLinearGradient(0,0,100,80);
  g.addColorStop(0,'#ffe9b0');g.addColorStop(1,'#755c40');c.fillStyle=g;c.fillRect(0,0,128,128);
  c.fillStyle='#604126';c.fillRect(0,99,128,29);c.fillRect(11,60,8,50);c.fillRect(79,78,26,38);
})});
const plasterTex=granules(119);
plasterTex.repeat.set(3,2);
const plaster=new T.MeshStandardMaterial({map:plasterTex,bumpMap:plasterTex,bumpScale:.018,roughness:.91,vertexColors:true});
const brick=masonry(11,7);
export function interior(dusk:boolean){pane.emissiveIntensity=dusk?2.16:.052;}

function tiles(){
  const rn=random(900);
  const map=texture(768,512,c=>{
    c.fillStyle='#504438';c.fillRect(0,0,768,512);
    for(let i=0;i<32;i++)for(let j=0;j<16;j++){
      const x=i*24,y=j*32;
      const grad=c.createLinearGradient(x,y,x+24,y);
      const tone=67+rn()*20;
      grad.addColorStop(0,'hsl(35 8% '+(tone-12)+'%)');
      grad.addColorStop(.21,'hsl(35 8% '+(tone+9)+'%)');
      grad.addColorStop(.47,'hsl(35 8% '+tone+'%)');
      grad.addColorStop(.9,'hsl(35 8% '+(tone-13)+'%)');
      grad.addColorStop(1,'hsl(35 8% '+(tone-29)+'%)');
      c.fillStyle=grad;c.fillRect(x,y,24,30);
      c.fillStyle='rgba(28,20,19,.25)';c.fillRect(x,y,24,4);
      c.fillStyle='rgba(255,235,197,.45)';c.fillRect(x,y+28,24,2);
    }
  });
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.23,roughness:.8,vertexColors:true});
}
const roofTiles=tiles();

function windowBox(b:Batch,x:number,y:number,z:number,sign:number,shutter:number,rnd:()=>number,flowers:boolean){
  b.box(beam,[x,y,z],[1.381,1.874,.17]);
  b.box(ivory,[x,y,z+sign*.095],[1.203,1.674,.115]);
  b.box(0xffffff,[x,y,z+sign*.148],[1.075,1.536,.062],pane);
  b.box(cream,[x,y,z+sign*.19],[.05,1.59,.065]);
  for(const a of [-1,1]){
    b.box(cream,[x,y+a*.293,z+sign*.184],[1.081,.047,.067]);
    b.box(shutter,[x+a*.923,y,z+sign*.095],[.442,1.783,.109],satin);
    for(const f of [-1,1])b.box(beam,[x+a*.924,y+f*.619,z+sign*.154],[.42,.061,.037]);
    for(let i=0;i<7;i++)b.box(0x111515,[x+a*.918,y-.4+.135*i,z+sign*.158],[.39,.033,.031]);
  }
  b.box(0xbda991,[x,y-.998,z+sign*.093],[1.578,.149,.395]);
  if(flowers){
    b.box(wood,[x,y-.838,z+sign*.353],[1.439,.272,.278]);
    for(let i=0;i<21;i++){
      const a=x+rnd()*1.402-.701,h=y-.74+rnd()*.242;
      b.stone(rnd()<.5?0x467226:0x32451a,[a,h,z+sign*(.54+rnd()*.106)],[.152,.142,.133]);
      b.stone(rnd()<.8?0xcd241d:0xf28b8d,[a,h+.068,z+sign*.73],[.077,.086,.084]);
    }
  }
}

function door(b:Batch,x:number,z:number,s:number){
  b.box(beam,[x,1.32,z],[1.632,2.695,.18]);
  b.box(wood,[x,1.232,z+s*.115],[1.402,2.465,.112],satin);
  b.box(0xffffff,[x,1.718,z+s*.181],[1.164,1.219,.071],pane);
  for(const f of [-1,1]){
    b.box(oak,[x+.278*f,1.718,z+s*.219],[.042,1.247,.037]);
    b.box(oak,[x,1.718+.226*f,z+s*.219],[1.19,.052,.059]);
    b.box(beam,[x+.294*f,.563,z+s*.19],[.508,.721,.067]);
  }
  b.ball(0xd19a4d,[x+.561,1.034,z+s*.266],[.061,.063,.071],metal);
  b.box(0x92755a,[x,.077,z+s*.407],[1.873,.154,.803]);
}

function roof(b:Batch,w:number,d:number,h:number,paint:number) {
  const pitch=.565,half=d/2+.781, span=half/Math.cos(pitch),crest=h+d*.5*Math.tan(pitch);
  const gable=new T.Shape();
  gable.moveTo(-d/2,0);gable.lineTo(d/2,0);gable.lineTo(0,crest-h);gable.closePath();
  const g=new T.ExtrudeGeometry(gable,{depth:w,bevelEnabled:false});
  b.add(g,cream,[-w/2,h,0],[1,1,1],matte,[0,PI/2,0]);
  for(const s of [-1,1]){
    const center=crest-half*Math.tan(pitch)*.5;
    b.box(wood,[0,center,s*half/2],[w+1.311,.242,span],matte,[s*pitch,0,0]);
    const face=new T.PlaneGeometry(w+1.37,span+.11);
    const uv=face.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(w+1.37)/8,uv.getY(i)*span/5);
    b.add(face,paint,[0,center+.159,s*half/2],[1,1,1],roofTiles,[s*pitch-PI/2,0,0]);
    for(const f of [-1,1]){
      b.box(beam,[f*(w/2+.663),center,s*half/2],[.139,.304,span+.18],matte,[s*pitch,0,0]);
      b.box(0xb99562,[f*(w/2+.744),center,s*half/2],[.031,.066,span+.178],matte,[s*pitch,0,0]);
    }
    for(let i=-Math.floor(w*.5);i<=w*.5;i++)b.box(beam,[i,center-.163,s*half/2],[.128,.162,span],matte,[s*pitch,0,0]);
    b.cyl(0x66544a,[0,crest-half*Math.tan(pitch),s*(half+.071)],.116,w+1.61,'x',blackIron,10);
    b.cyl(0x745a45,[-w*.5+.17,h*.483,s*(d/2+.184)],.081,h*.956,'y',blackIron,9);
    b.pipe(0x705541,[[-w*.5+.17,h-.542,s*(half+.071)],[-w*.5+.17,h-.81,s*(half+.017)],[-w*.5+.17,h-1.11,s*(d/2+.184)],[-w*.5+.17,h-1.34,s*(d/2+.184)]],.081,blackIron);
    // Boarded gable, attic window and barge beams.
    b.box(wood,[s*(w*.5+.051),h,0],[.147,.231,d]);
    b.box(beam,[s*(w*.5+.108),h+(crest-h)*.42,0],[.176,(crest-h)*.85,.163]);
    for(const f of [-1,1])b.box(wood,[s*(w*.5+.079),h+.416,f*.975],[.15,.85,.132]);
    b.cyl(beam,[s*(w*.5+.212),h+.836,0],.399,.121,'x',satin,24);
    b.cyl(0xffffff,[s*(w*.5+.286),h+.836,0],.288,.057,'x',pane,24);
    b.box(cream,[s*(w*.5+.326),h+.836,0],[.048,.587,.052]);
    b.box(cream,[s*(w*.5+.326),h+.836,0],[.048,.052,.579]);
  }
  for(let i=0;i<w+1.3;i+=.414)b.cyl(paint,[i-w/2-.482,crest+.124,0],.173,.396,'x',matte,10);
  b.box(0xa04d2c,[w*.294,crest-.149,-.807],[.84,2.7,.776]);
  for(let j=0;j<8;j++)b.box(0xc49276,[w*.294,crest-.412+j*.213,-.807],[.865,.031,.789]);
  b.box(0x673c2a,[w*.294,crest+1.235,-.807],[1.099,.19,.972]);
  for(const f of [-1,1])b.cyl(0x653a2d,[w*.294+f*.215,crest+1.476,-.807],.143,.316);
}

const clockMat=new T.MeshStandardMaterial({map:texture(256,256,c=>{
  c.fillStyle='#fff5cb';c.beginPath();c.arc(128,128,126,0,TAU);c.fill();
  c.fillStyle='#151716';c.translate(128,128);
  for(let i=0;i<60;i++){
    c.rotate(TAU/60);c.fillRect(-2,-112,i%5===0?7:2,i%5===0?21:8);
  }
  c.rotate(1.05);c.fillRect(-5,-87,10,101);c.rotate(-2);c.fillRect(-7,-57,14,68);
}),alphaTest:.5,roughness:.61});
function stationDetails(b:Batch,w:number,d:number){
  const z=d/2;
  for(const s of [-1,1]){
    b.plane(0xffffff,[0,3.346,s*(z+.244)],4.81,.787,lettering('FALKENRIED','#fff8de','#193932'),[0,s<0?PI:0,0]);
    b.plane(0xffffff,[s*(w/2+.168),3.29,0],4.63,.762,lettering('FALKENRIED','#fffbde','#193932'),[0,s*PI/2,0]);
    b.box(wood,[s*(w/2+.052),4.217,0],[.142,.205,d]);
    for(let i=-1;i<=1;i++){
      b.box(beam,[s*(w/2+.066),5.58,i*2.661],[.182,2.742,.138]);
    }
    for(const f of [-1,1]){
      const x=s*(w/2+.095),yy=f===1?5.491:1.591;
      for(const u of [-1,1]){
        const v=u*1.672;
        b.box(wood,[x,yy,v],[.122,1.85,1.338]);
        b.box(0xffffff,[x+s*.083,yy,v],[.079,1.61,1.127],pane);
        b.box(cream,[x+s*.139,yy,v],[.048,1.649,.062]);
        b.box(cream,[x+s*.139,yy+.192,v],[.053,.066,1.139]);
        b.box(0xb19c7e,[x+s*.094,yy-.936,v],[.33,.142,1.426]);
      }
    }
  }
  b.cyl(iron,[-2.8,3.787,z+.758],.044,1.468,'z',blackIron);
  b.cyl(iron,[-2.8,3.184,z+1.36],.512,.297,'x',blackIron,32);
  for(const s of [-1,1])b.plane(0xffffff,[-2.8+.161*s,3.184,z+1.36],.942,.942,clockMat,[0,s*PI/2,0]);
  for(let i=0;i<3;i++){
    const x=-2.21+i*.416;
    b.box(0x453526,[x,1.739,z+.176],[.39,.75,.064]);
    b.box(i===2?0xd4a43c:0xeddbab,[x,1.739,z+.221],[.343,.669,.017]);
    for(let j=0;j<6;j++)b.box(0x8d734d,[x,1.92-.068*j,z+.232],[.25,.022,.013]);
  }
}
const iron=0x262721;
function build(w:number,d:number,storeys:number,wall:number,tile:number,shutter:number,isStation=false){
  const b=new Batch(),rng=random(Math.floor(w*11131)), h=storeys===1?3.82:7.09;
  b.box(wall,[0,h/2,0],[w,h,d],plaster);
  b.box(0xb69b77,[0,-.389,0],[w+.325,1.53,d+.275],brick);
  for(const s of [-1,1]){
    b.box(beam,[0,h-.242,s*d/2],[w+.08,.24,.218]);
    for(const f of [-1,1])b.box(wood,[f*(w/2-.057),h/2,s*d/2],[.193,h,.209]);
    door(b,0,s*d/2,s);
    for(const f of [-1,1]){
      windowBox(b,f*w*.338,1.72,s*d/2,s,shutter,rng,false);
      if(storeys===2)windowBox(b,f*w*.338,5.51,s*d/2,s,shutter,rng,s>0);
    }
    if(storeys===2){
      windowBox(b,0,5.51,s*d/2,s,shutter,rng,s>0);
      b.box(beam,[0,4.217,s*d/2],[w+.174,.21,.237]);
      for(const f of [-1,1])b.box(wood,[f*w*.17,5.6,s*d/2],[.137,2.68,.243]);
    }
  }
  roof(b,w,d,h,tile);
  if(isStation)stationDetails(b,w,d);
  return b;
}

export const cottages=[
  {x:-13,z:5,w:8.7,d:5.7,yaw:.33,h:1,wall:0xe9bc83,tile:0x99502d},
  {x:12,z:4,w:8.5,d:6.4,yaw:-.31,h:2,wall:0xf0dda8,tile:0x56514c},
  {x:34,z:12,w:8.5,d:5.8,yaw:-.61,h:1,wall:0xf7d29a,tile:0x9d4621},
  {x:-48,z:13,w:8.8,d:6.1,yaw:-.61,h:2,wall:0xe6cc9d,tile:0x693625},
];
export function buildings(scene:T.Scene){
  const depot=build(12.55,7.04,2,0xffedc9,0xb74922,bottle,true).build(scene,'Falkenried station');
  depot.position.set(6,1.018,20.78);
  const b=new Batch();
  b.box(0xb0a18a,[2,.371,23.41],[39.635,1.18,14.272],brick);
  b.box(0xb3a38b,[2,.955,23.41],[39.762,.115,14.31],plaster);
  for(let i=0;i<39;i++)for(let j=0;j<4;j++)b.box(0xb7aa96,[-17+i,1.015,26.644+j*.954],[.987,.021,.943]);
  for(let i=0;i<56;i++){
    b.box(0xc7b99f,[-17.536+i*.71,.968,30.493],[.694,.154,.584]);
    b.box(0x918472,[-17.536+i*.71,.772,30.633],[.703,.236,.146]);
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      b.box(0xa59681,[2+s*(20.06+i*.36),.395-i*.097,28.6],[.37,1.047-.195*i,3.866]);
    }
    if(s>0)for(let i=0;i<4;i++)b.box(0x948872,[6,.41-i*.118,16.08-.42*i],[4.4,1.094-i*.232,.418]);
  }
  b.build(scene,'Platform');
  for(const item of cottages){
    const {x,z,w,d,yaw,h,wall,tile}=item;
    const y=height(x,z);
    const cottage=build(w,d,h,wall,tile,0x405336);
    cottage.box(0xab9987,[0,-1.513,0],[w+.211,2.932,d+.187],brick);
    const house=cottage.build(scene,'Hillside cottage');
    house.position.set(x,y+.31,z);house.rotation.y=yaw;
  }
  const store=new Batch();
  store.box(0xb6ab8e,[15,.513,-20.777],[19,1.345,8.084],brick);
  store.box(0x5c3522,[15,3.238,-19.94],[12,4.147,5.916]);
  for(const s of [-1,1]){
    for(let i=0;i<18;i++)store.box(i%2?0x74452a:0x73432a,[15,1.251+.226*i,-19.94+s*2.989],[12.046,.204,.137]);
    for(let i=0;i<5;i++)store.box(beam,[9.1+i*2.95,3.25,-19.94+s*3.085],[.137,4.162,.121]);
    store.box(wood,[15,2.911,-19.94+s*3.137],[3.58,3.421,.228]);
    for(const f of [-1,1])store.box(0xb78961,[15+f*.879,2.906,-19.94+s*3.28],[.121,3.721,.093],matte,[0,0,f*.43]);
    store.plane(0xffffff,[15,4.969,-19.94+s*3.216],3.814,.531,lettering('SÄGEWERK','#e2c482','#33231a'),[0,s<0?PI:0,0]);
  }
  const top=new Batch();roof(top,12,6,5.31,0x6d6456);
  top.build(scene,'Mill roof').position.set(15,0,-19.94);
  store.build(scene,'Timber mill');
}
