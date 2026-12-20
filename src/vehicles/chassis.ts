import * as T from 'three';
import {Batch,PI} from '../render/kit.ts';
import {drivingAxles,pilot,pilotPose,stock,type Frame} from '../railway/line.ts';
import {crank,pistonY,rodLength} from '../railway/gear.ts';
import {iron,steel,soot,casting,blued,bright,paint,sides,red,black,brass,oxblood,nickel,copper} from './finishes.ts';
import {buffers,rivets} from './parts.ts';
import {wheels} from './wheels.ts';

function cylinder(b:Batch,s:number){
  const z=s*1.117, x=2.966;
  // Cylinder casing, end covers and the smaller steam valve above it.
  b.cyl(iron,[x,pistonY,z],.373,1.005,'x',blued,44);
  b.round(iron,[x,1.184,z],[1.013,.405,.661],.09,casting);
  b.cyl(0x282620,[x,1.264,z],.198,1.178,'x',blued,28);
  b.cyl(0x373432,[x,1.267,z+s*.181],.034,.895,'x',bright,12);
  for(const d of sides){
    const end=x+d*.497;
    b.cyl(soot,[end,pistonY,z],.408,.076,'x',casting,40);
    b.cyl(0x383531,[end+d*.043,pistonY,z],.335,.033,'x',blued,40);
    b.ring(0x82755e,[end+d*.032,pistonY,z],.395,.013,'x',bright,40);
    b.cyl(iron,[end+d*.07,pistonY,z],.19,.041,'x',casting,24);
    b.cyl(steel,[end+d*.116,pistonY,z],.097,.064,'x',bright,8);
    b.cyl(iron,[end+d*.077,1.268,z],.151,.092,'x',blued,20);
    b.cyl(brass,[end+d*.13,1.268,z],.055,.046,'x',bright,6);
    for(let i=0;i<14;i++){
      const a=i*PI/7;
      b.cyl(0x9b8c76,[end+d*.051,pistonY+.366*Math.sin(a),z+.366*Math.cos(a)],.023,.04,'x',bright,6);
    }
    b.cyl(brass,[x+d*.354,.444,z],.039,.094,'y',bright,8);
    b.cyl(copper,[x+d*.354,.402,z+s*.049],.031,.137,'z',bright,8);
  }
  for(const f of [-1,1]){
    b.box(steel,[1.912,pistonY+f*.132,z],[1.072,.048,.095],bright);
    b.box(iron,[1.916,pistonY+f*.169,z],[1.083,.031,.114],blued);
  }
  b.cyl(0x887967,[2.424,1.265,z],.057,.51,'x',bright,16);
  b.box(red,[1.427,1.256,z],[.089,.507,.178],casting,[0,0,-.18]);
  b.cyl(steel,[1.393,1.041,z],.058,.214,'z',bright,6);
  b.rod(iron,[2.977,1.38,s*.759],[2.977,1.368,z],.123,blued);
  b.pipe(copper,[[2.91,1.388,s*1.337],[3.263,1.35,s*1.359],[3.34,1.151,s*1.423],[3.354,1.05,s*1.423]],.015,bright);
}

function frame(b:Batch) {
  buffers(b,4.52,1.111,red);
  b.box(black,[.06,1.371,0],[8.93,.36,1.086],blued);
  b.round(iron,[0,1.572,0],[9.246,.112,2.911],.019,casting);
  b.box(soot,[0,1.632,0],[9.133,.031,2.823],casting);
  for(const s of sides) {
    // Deep frame plates behind the spokes, air tanks and the trailing toolbox.
    b.box(oxblood,[0,.991,s*.513],[8.748,.895,.138],casting);
    b.box(red,[0,1.424,s*1.383],[9.022,.18,.073],paint);
    b.box(nickel,[0,1.579,s*1.459],[9.043,.014,.013],bright);
    b.box(red,[0,1.519,s*1.45],[9.073,.04,.034],paint);
    b.box(iron,[.389,1.286,s*.811],[7.513,.261,.23],blued);
    for(const x of drivingAxles) {
      b.cyl(0x291e17,[x,.772,s*.588],.315,.096,'z',casting,16);
      b.box(iron,[x-.397,.388,s*.584],[.633,.107,.081],blued);
      b.cyl(0x46413a,[x-.702,.478,s*.725],.071,.149,'z',blued,8);
      b.rod(oxblood,[x-.622,1.408,s*.816],[x-.825,.721,s*.817],.049,casting);
      b.round(iron,[x-.787,.738,s*.722],[.104,.319,.121],.029,blued);
      b.cyl(steel,[x-.798,.746,s*.819],.044,.054,'z',bright,6);
    }
    rivets(b,[-4.34,1.436,s*1.427],[.174,0,0],51,'z',s,oxblood,.023);
    for(const x of [-4.02,-2.116,-.413,1.22,2.723,4.212]){
      b.box(red,[x,1.425,s*1.423],[.147,.151,.02],casting);
      b.cyl(steel,[x,1.425,s*1.438],.036,.025,'z',bright,6);
    }
    b.cyl(iron,[-3.724,.894,s*.854],.342,1.231,'x',casting,32);
    for(const x of [-4.149,-3.374])b.cyl(oxblood,[x,.894,s*.854],.351,.084,'x',casting,28);
    b.round(red,[-3.992,.921,s*1.171],[.741,.706,.227],.035,paint);
    b.box(oxblood,[-3.992,1.103,s*1.291],[.679,.038,.023],casting);
    b.box(iron,[-3.992,.932,s*1.293],[.102,.202,.036],blued);
    rivets(b,[-4.257,.628,s*1.288],[.178,0,0],4,'z',s,red,.029);
    // Steps and handholds are clear of the coupling rod's swept area.
    for(let j=0;j<4;j++){
      const y=.381+j*.298;
      b.round(iron,[-3.057,y,s*1.332],[.772,.05,.323],.017,casting);
      b.box(0x907453,[-3.057,y+.013,s*1.494],[.741,.022,.021],bright);
      for(let k=0;k<8;k++)b.box(0x594a35,[-3.352+k*.084,y+.034,s*1.338],[.028,.012,.297],blued);
    }
    for(const x of [-3.43,-2.683]) {
      b.box(red,[x,.906,s*1.312],[.034,1.167,.316],paint);
      rivets(b,[x,.398,s*1.475],[0,.297,0],4,'z',s,0x927c5d,.022,bright);
    }
    b.rod(red,[3.747,.168,s*.778],[4.231,1.074,s*.778],.057,casting);
    b.box(red,[3.748,.157,s*.778],[.133,.082,.236],casting);
    b.pipe(iron,[[4.09,.947,s*1.103],[4.155,1.106,s*1.273],[4.275,1.312,s*1.293],[4.389,1.47,s*1.323]],.045,blued);
    cylinder(b,s);
  }
}

// A frame of the motion is defined by a crank and the crosshead constrained to the slide.
function valveGear(root:T.Group,s:number){
  const rod=new Batch();
  const z=.941*s;
  rod.round(nickel,[drivingAxles[1],0,z],[3.526,.117,.086],.024,bright);
  for(const x of [-1.355,.375]){
    rod.box(oxblood,[x,0,z+s*.044],[1.448,.049,.008],paint);
    rod.box(steel,[x,.038,z+s*.049],[1.442,.009,.012],bright);
  }
  for(const x of drivingAxles){
    rod.round(steel,[x,0,z],[.234,.242,.117],.039,bright);
    rod.cyl(0x796246,[x,0,z+s*.048],.093,.103,'z',bright,16);
    rod.cyl(0x383735,[x,0,z+s*.117],.058,.046,'z',blued,6);
    rod.cyl(brass,[x,.141,z],.029,.048,'y',bright,8);
    rod.cyl(iron,[x-.144,0,z+.043*s],.023,.03,'z',blued,6);
  }
  const coupling=rod.build(root,'Coupling rod');
  const main=new Batch(),mainZ=s*1.113;
  main.round(nickel,[rodLength*.5,0,mainZ],[rodLength,.128,.081],.028,bright);
  main.box(0x655b4e,[rodLength*.51,0,mainZ+s*.043],[1.98,.058,.012],blued);
  main.box(nickel,[rodLength*.51,.046,mainZ+s*.046],[1.991,.011,.022],bright);
  main.round(steel,[0,0,mainZ],[.308,.284,.141],.04,bright);
  for(const x of [0,rodLength]){
    main.cyl(0x4b4339,[x,0,mainZ],.093,.21,'z',blued,16);
    main.cyl(steel,[x,0,mainZ+s*.111],.061,.051,'z',bright,6);
  }
  const link=main.build(root,'Main rod');
  const slide=new Batch();
  slide.round(steel,[0,0,mainZ],[.338,.208,.172],.029,bright);
  slide.box(iron,[0,0,mainZ+s*.087],[.233,.134,.037],blued);
  slide.cyl(nickel,[.497,0,mainZ],.05,.994,'x',bright);
  for(const t of sides)slide.cyl(brass,[t*.132,0,mainZ+s*.103],.026,.03,'z',bright,6);
  slide.box(steel,[0,-.124,mainZ+s*.112],[.058,.234,.056],bright);
  const crosshead=slide.build(root,'Crosshead');
  // Return crank, eccentric rod and rocking link on the outside of the main rod.
  function linkage(width:number,depth:number,name:string){
    const b=new Batch();
    b.box(steel,[.5,0,depth*s],[1,width,.057],bright);
    b.box(0x544d42,[.5,0,(depth+.029)*s],[.81,width*.38,.009],blued);
    return b.build(root,name);
  }
  const returnCrank=linkage(.092,1.221,'Return crank');
  const eccentric=linkage(.061,1.284,'Eccentric rod');
  const lever=linkage(.094,1.278,'Expansion link');
  const radiusBar=linkage(.054,1.285,'Radius rod');
  const union=linkage(.057,1.294,'Union link');
  const rocker=linkage(.057,1.322,'Combination lever');
  function joint(){
    const b=new Batch();
    b.cyl(0x756448,[0,0,s*1.277],.065,.149,'z',bright,10);
    b.cyl(nickel,[0,0,s*1.368],.039,.048,'z',bright,6);
    return b.build(root,'Knuckle pin');
  }
  const a=joint(),b=joint(),c=joint(),d=joint();
  const connect=(o:T.Group,x1:number,y1:number,x2:number,y2:number)=>{
    o.position.set(x1,y1,0);o.scale.x=Math.hypot(x2-x1,y2-y1);
    o.rotation.z=Math.atan2(y2-y1,x2-x1);
  };
  return (distance:number)=>{
    const g=crank(distance,s);
    coupling.position.set(g.x,g.y,0);
    link.position.set(g.bigEnd,g.y,0);link.rotation.z=g.angle;
    crosshead.position.set(g.crosshead,pistonY,0);
    const reach=1.774;
    const toe=g.returnX+Math.sqrt(reach*reach-(g.returnY-.979)**2);
    const arm=2.255+(g.crosshead-1.92)*.26;
    connect(returnCrank,g.bigEnd,g.y,g.returnX,g.returnY);
    connect(eccentric,g.returnX,g.returnY,toe,.979);
    connect(lever,toe,.979,1.552,1.391);
    connect(radiusBar,1.552,1.32,arm,1.264);
    connect(union,g.crosshead,.624,arm+.072,.592);
    connect(rocker,arm+.072,.592,arm,1.264);
    a.position.set(g.returnX,g.returnY,0);b.position.set(toe,.979,0);
    c.position.set(arm,1.264,0);d.position.set(arm+.072,.592,0);
  };
}

export function runningGear(root:T.Group,body:Batch){
  frame(body);
  const r=stock[0].wheelRadius;
  const axles=drivingAxles.map(x=>wheels(root,x,r,true));
  const truck=new T.Group();root.add(truck);
  truck.position.x=pilot.x;
  const pony=wheels(truck,0,pilot.radius,false,true);
  const pilotFrame=new Batch();
  pilotFrame.box(oxblood,[0,.586,0],[.573,.281,1.124],casting);
  pilotFrame.cyl(black,[0,.722,0],.137,.451,'y',blued);
  pilotFrame.build(truck,'Swivelling pilot frame');
  const gear=sides.map(s=>valveGear(root,s));
  return (s:number,p:Frame)=>{
    for(const wheel of axles)wheel.rotation.z=-s/r;
    const bogie=pilotPose(s,p);
    truck.rotation.y=bogie.yaw;truck.position.z=bogie.offset;
    pony.rotation.z=-s/pilot.radius;
    for(const update of gear)update(s);
  };
}
