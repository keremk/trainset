import * as T from 'three';
import {Batch,PI,blackIron,enamel,glass,halo,lettering,metal,random,satin,warm} from '../render/kit.ts';
import {gauge} from '../railway/line.ts';

export const iron=0x202323, soot=0x11161a, steel=0x9b9790, red=0x99231b, brass=0xd99c46, gold=0xf5c367, pine=0x103e36, trim=0xe7d498;
export const sides=[-1,1];
const copper=0xad5424;

export function buffers(b:Batch,end:number,y:number,paint:number) {
  for(const s of sides){
    b.box(paint,[end*s,y,0],[.22,.35,2.77],satin);
    b.box(iron,[end*s,y+.178,0],[.26,.045,2.84],metal);
    b.cyl(iron,[(end+.34)*s,y,0],.082,.77,'x',blackIron,10);
    b.box(iron,[(end+.68)*s,y,0],[.18,.15,.25],blackIron);
    for(const z of [-.87,.87]){
      b.box(iron,[(end+.12)*s,y,z],[.05,.29,.29],metal);
      b.cyl(iron,[(end+.24)*s,y,z],.119,.26,'x',blackIron);
      b.cyl(steel,[(end+.36)*s,y,z],.08,.18,'x',metal);
      b.cyl(iron,[(end+.43)*s,y,z],.202,.075,'x',blackIron,24);
      b.cyl(0x57534c,[(end+.47)*s,y,z],.172,.017,'x',metal);
    }
    for(const z of [-1.22,-.54,.54,1.22]) b.cyl(steel,[(end+.12)*s,y,z],.026,.03,'x',metal,6);
  }
}

// A rigid driving axle, flanges inward. Both wheels turn around local Z.
export function wheels(root:T.Group,x:number,r:number,drive=false){
  const b=new Batch();
  b.cyl(soot,[0,0,0],.088,gauge,'z',blackIron);
  for(const s of sides){
    const z=gauge/2*s;
    b.ring(steel,[0,0,z],r-.059,.059,'z',metal,36);
    b.ring(0x494647,[0,0,z-s*.068],r-.01,.052,'z',blackIron,32);
    b.ring(drive?red:iron,[0,0,z],r-.121,.057,'z',satin,32);
    const k=drive?8:5;
    for(let i=0;i<k;i++)b.box(drive?red:iron,[0,0,z],[r*1.72,.05,.074],satin,[0,0,i*PI/k]);
    b.cyl(drive?red:iron,[0,0,z],.148,.22,'z',satin);
    b.cyl(steel,[0,0,z+s*.13],.083,.062,'z',metal,10);
    if(drive){
      b.round(red,[0,-.268,z+s*.058],[.23,.54,.097],.044,satin);
      b.cyl(steel,[0,-.34,z+s*.136],.075,.23,'z',metal);
      b.round(red,[0,.47,z+s*.03],[.60,.19,.075],.037,satin);
    }
  }
  const g=b.build(root,'Wheelset');g.position.set(x,r,0);return g;
}

export function locomotive(root:T.Group){
  const b=new Batch();
  const r=.76;
  buffers(b,4.52,1.12,0xb12619);
  b.box(red,[0,1.33,0],[8.95,.36,1.29],satin);
  b.round(iron,[0,1.602,0],[9.22,.18,2.88],.04,blackIron);
  for(const s of sides){
    b.box(red,[.05,1.563,s*1.445],[8.98,.058,.032],enamel);
    // Valve chests, cylinders and fixed piston guides.
    b.cyl(iron,[3.19,.92,s*1.067],.399,1.31,'x',satin,32);
    b.box(iron,[3.11,1.25,s*1.067],[1.08,.35,.65],blackIron);
    for(const u of sides){
      b.cyl(0x353639,[3.19+u*.635,.92,s*1.067],.434,.089,'x',blackIron,28);
      b.ring(steel,[3.19+u*.69,.92,s*1.067],.376,.019,'x',metal,24);
    }
    b.box(red,[1.84,.85,s*1.118],[1.48,.094,.1],satin);
    b.rod(steel,[.96,.6,s*1.1],[2.65,.6,s*1.1],.035,metal);
    for(let j=0;j<3;j++){
      b.box(iron,[-2.68,.521+j*.34,s*1.37],[.8,.075,.38],blackIron);
      b.box(brass,[-2.68,.547+j*.34,s*1.557],[.8,.025,.02],metal);
    }
    for(const x of [-3.02,-2.36])b.box(iron,[x,.97,s*1.38],[.055,1.08,.076],blackIron);
    for(let j=0;j<26;j++)b.cyl(0x363434,[-4.17+j*.334,1.62,s*1.45],.026,.033,'z',metal,6);
  }
  // Firebox, saddle tanks and smokebox.
  b.round(soot,[.83,1.98,0],[5.87,.65,1.6],.11,satin);
  b.cyl(pine,[.69,2.66,0],.924,5.45,'x',enamel,64);
  b.cyl(iron,[3.24,2.66,0],.942,1.43,'x',satin,64);
  for(const x of [-1.4,-.14,1.26,2.53,3.8]){
    b.cyl(soot,[x,2.66,0],.96,.091,'x',blackIron,48);
    b.cyl(x<3?brass:steel,[x+.01,2.66,0],.966,.044,'x',metal,48);
  }
  for(const s of sides){
    b.round(pine,[-.39,2.24,1.035*s],[3.92,1.085,.66],.095,enamel);
    b.box(0x122522,[-.39,2.796,1.045*s],[3.96,.081,.695],satin);
    b.cyl(pine,[1,2.87,s*1.08],.23,.102,'y',satin);
    b.cyl(brass,[1,2.924,s*1.08],.247,.039,'y',metal);
    for(const y of [1.836,2.66])b.box(brass,[-.38,y,s*1.368],[3.63,.023,.013],metal);
    for(const x of [-2.197,1.436])b.box(brass,[x,2.25,s*1.369],[.025,.84,.013],metal);
    for(let j=0;j<17;j++)for(const y of [1.9,2.6])b.cyl(0x375142,[-2.11+j*.211,y,s*1.376],.018,.027,'z',metal,6);
    b.plane(0xffffff,[-.33,2.265,s*1.391],1.53,.421,lettering('B E R G T A L','#ffe097','#172c28', 'bold',true),[0,s<0?PI:0,0]);
    b.rod(brass,[-1.88,3.16,s*.831],[3.69,3.16,s*.831],.036,metal);
    for(let j=0;j<7;j++)b.cyl(iron,[-1.68+j*.85,3.16,s*.785],.059,.21,'z',blackIron,10);
    b.pipe(copper,[[.68,3.69,s*.32],[.78,3.16,s*.86],[1.76,2.94,s*.96],[2.11,1.87,s*1.21],[3.54,1.76,s*1.21]],.051,metal);
    b.pipe(0x272428,[[2.91,2.74,s*.82],[2.86,2.66,s*1.16],[2.87,1.75,s*1.16]],.12,blackIron);
    b.cyl(brass,[2.87,2.27,s*1.16],.136,.122,'y',metal);
    b.cyl(iron,[2.28,1.996,s*1.121],.198,.49,'x',metal);
  }
  // Circular smokebox door with hinge dogs and a central handwheel.
  const y=2.66;
  b.cyl(soot,[3.98,y,0],.921,.15,'x',blackIron,56);
  b.ring(0x726857,[4.073,y,0],.838,.037,'x',metal,48);
  b.ball(0x202327,[4.021,y,0],[.19,.795,.795],satin);
  for(let i=0;i<16;i++){
    const a=PI*i/8;
    b.cyl(steel,[4.089,y+.793*Math.sin(a),.793*Math.cos(a)],.033,.061,'x',metal,6);
  }
  for(const dy of [-.285,.285])b.box(iron,[4.182,y+dy,-.459],[.072,.078,.571],blackIron);
  b.cyl(brass,[4.237,y,0],.072,.16,'x',metal);
  b.ring(brass,[4.303,y,0],.194,.024,'x',metal,24);
  for(let k=0;k<3;k++)b.box(brass,[4.303,y,0],[.044,.039,.398],metal,[PI*k/3,0,0]);
  b.plane(0xffffff,[4.218,2.224,0],.755,.236,lettering('98 307','#fff5dc','#121719'),[0,PI/2,0]);
  // Flared chimney, brass safety valves, sand and steam domes.
  b.cyl(iron,[3.18,3.592,0],.516,.262,'y',blackIron,32,.321);
  b.cyl(soot,[3.18,4.003,0],.305,.85,'y',satin,36,.377);
  b.cyl(0x090d11,[3.18,4.433,0],.419,.121,'y',blackIron,36);
  b.ring(0x64513c,[3.18,4.492,0],.39,.031,'y',metal);
  b.cyl(0x070709,[3.18,4.498,0],.343,.012,'y',blackIron);
  for(const x of [-.98,.731,1.89]){
    const radius=x>1?.28:.4;
    b.cyl(x>1?brass:pine,[x,3.623,0],radius,.51,'y',x>1?metal:enamel,32);
    b.ball(x>1?brass:pine,[x,3.873,0],[radius,.202,radius],x>1?metal:enamel);
    b.ring(brass,[x,3.63,0],radius+.02,.036,'y',metal);
  }
  for(const s of sides)b.cyl(brass,[1.89,4.071,s*.125],.084,.34,'y',metal);
  // Cab with inset glazing, vents, coal bunker and curled roof.
  b.round(pine,[-3.13,2.283,0],[2.77,1.197,2.792],.066,enamel);
  b.box(soot,[-4.142,2.896,0],[.759,.089,2.88],blackIron);
  const rnd=random(291);
  for(let i=0;i<92;i++)b.stone(0x1e1e21,[-4.45+rnd()*.643,2.95+rnd()*.101,(rnd()-.5)*2.65],[.145,.136,.182],blackIron,[rnd(),rnd(),rnd()]);
  for(const s of sides){
    b.box(pine,[-2.847,3.38,s*1.361],[2.108,1.2,.105],enamel);
    for(const x of [-3.36,-2.336]){
      b.round(brass,[x,3.403,s*1.423],[.809,1.03,.066],.031,metal);
      b.round(0x162329,[x,3.403,s*1.467],[.711,.924,.054],.025,glass);
      b.box(0x3f4540,[x,3.728,s*1.501],[.705,.045,.02],metal);
    }
    b.box(brass,[-3.118,2.806,s*1.427],[2.621,.042,.042],metal);
    b.plane(0xffffff,[-2.98,2.355,s*1.417],1.27,.352,lettering('98 307','#ffe5a0','#1b1916'),[0,s<0?PI:0,0]);
    b.plane(0xffffff,[-2.98,2.01,s*1.419],.801,.2,lettering('FALKENRIED'),[0,s<0?PI:0,0]);
    for(const x of [-3.85,-1.89])b.cyl(brass,[x,2.29,s*1.446],.032,1.353,'y',metal,8);
  }
  for(const x of [-3.86,-1.86]){
    b.box(pine,[x,3.379,0],[.135,1.22,2.81],enamel);
    for(const s of sides){
      b.cyl(brass,[x+(x<-3?-.082:.082),3.49,s*.885],.382,.046,'x',metal,28);
      b.cyl(0x182628,[x+(x<-3?-.115:.115),3.49,s*.885],.321,.037,'x',glass,28);
    }
  }
  b.round(soot,[-2.861,4.034,0],[2.74,.184,3.25],.087,blackIron);
  b.round(iron,[-2.861,4.159,0],[2.735,.21,2.626],.094,satin);
  b.round(soot,[-2.892,4.298,0],[1.051,.14,1.519],.05,blackIron);
  b.cyl(brass,[-2.097,4.379,.878],.057,.463,'y',metal);
  b.cyl(brass,[-2.097,4.619,.878],.098,.159,'y',metal);
  for(const [x,yy,z] of [[4.321,1.946,-.982],[4.321,1.946,.982],[4.07,3.639,0]]){
    b.cyl(iron,[x-.052,yy,z],.228,.325,'x',satin,24);
    b.cyl(brass,[x+.108,yy,z],.197,.079,'x',metal,24);
    b.cyl(0xffffff,[x+.157,yy,z],.16,.045,'x',warm,24);
    b.box(iron,[x-.05,yy-.199,z],[.124,.225,.142],blackIron);
    halo(root,[x+.22,yy,z],1.38);
  }
  b.build(root,'Bergtal tank engine');
  const axles=[-1.66,0,1.66].map(x=>wheels(root,x,r,true));
  const link=new Batch();
  for(const s of sides){
    link.round(steel,[0,0,s*.967],[3.52,.146,.1],.046,metal);
    link.box(red,[0,0,s*1.019],[3.344,.068,.018],enamel);
    for(const x of [-1.66,0,1.66]){
      link.cyl(steel,[x,0,s*.969],.126,.19,'z',metal,16);
      link.cyl(iron,[x,0,s*1.069],.073,.062,'z',blackIron,6);
    }
  }
  const rods=link.build(root,'Coupling rods');
  const piston=new Batch();
  for(const s of sides){
    piston.round(steel,[1.063,0,s*1.123],[2.24,.104,.124],.046,metal);
    piston.cyl(brass,[0,0,s*1.124],.089,.162,'z',metal);
  }
  const slider=piston.build(root,'Piston links');
  return (distance:number)=>{
    const a=-distance/r;
    for(const wheel of axles)wheel.rotation.z=a;
    rods.position.set(.34*Math.sin(a),r-.34*Math.cos(a),0);
    slider.position.copy(rods.position);
    slider.rotation.z=Math.asin((.85-rods.position.y)/2.13);
  };
}

