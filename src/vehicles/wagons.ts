import * as T from 'three';
import {Batch,PI,blackIron,enamel,glass,lettering,matte,metal,random,satin} from '../render/kit.ts';
import {brass,buffers,iron,pine,sides,soot,steel,trim,wheels} from './locomotive.ts';
import type {Car} from '../railway/line.ts';

function base(b:Batch,l:number,span:number){
  buffers(b,l/2-.48,1.072,iron);
  b.box(iron,[0,1.237,0],[l-.76,.147,2.733],blackIron);
  b.box(soot,[0,.981,0],[l-1.11,.233,1.214],blackIron);
  b.cyl(iron,[0,.829,0],.208,1.426,'x',satin);
  for(const s of sides){
    b.box(iron,[0,1.092,s*1.257],[l-.83,.26,.106],blackIron);
    b.box(0x474440,[0,1.21,s*1.337],[l-.92,.043,.117],metal);
    for(let i=0;i<23;i++)b.cyl(0x70685d,[(l-1.32)*(i/22-.5),1.094,s*1.323],.031,.033,'z',metal,6);
    for(const x of [-span/2,span/2]){
      for(let j=0;j<4;j++)b.box(iron,[x,.865-j*.041,s*.986],[1.776-.274*j,.035,.192],blackIron);
      for(const end of sides){
        b.rod(iron,[x+end*.815,1.09,s*.945],[x+end*.133,.5,s*.966],.061,blackIron);
        b.box(iron,[x+end*.814,.936,s*.997],[.128,.261,.172],blackIron);
      }
      b.round(iron,[x,.49,s*.952],[.387,.376,.286],.045,blackIron);
      b.cyl(0x726658,[x,.49,s*1.118],.133,.075,'z',metal,10);
      b.cyl(soot,[x,.49,s*1.165],.067,.056,'z',satin,6);
    }
    b.plane(0xffffff,[.42,1.079,s*1.337],1.45,.177,lettering('G 15   12 590 kg'),[0,s<0?PI:0,0]);
  }
}

function tanker(b:Batch){
  const vermilion=0xa8331c, straps=0x332e27,axis=2.673;
  b.cyl(vermilion,[0,axis,0],1.292,6.949,'x',enamel,48);
  for(const s of sides){
    b.ball(vermilion,[s*3.47,axis,0],[.572,1.283,1.283],enamel);
    b.ring(vermilion,[s*3.469,axis,0],1.288,.029,'x',satin,40);
    b.ring(0x842817,[s*1.414,axis,0],1.295,.017,'x',satin);
    b.box(iron,[s*2.48,1.454,0],[.53,.278,2.135],blackIron);
    b.cyl(straps,[s*2.48,axis,0],1.313,.137,'x',blackIron,52);
    for(const z of sides){
      b.rod(straps,[s*2.48,1.397,z*1.12],[s*2.48,2.09,z*1.181],.07,metal);
      b.cyl(steel,[s*2.48,1.553,z*1.194],.042,.059,'z',metal,6);
    }
    b.plane(0xffffff,[.53,2.689,s*1.302],1.998,.532,lettering('N O R D'),[0,s<0?PI:0,0]);
    b.plane(0xffffff,[.53,2.32,s*1.261],1.346,.21,lettering('ÖL  27 083 4'),[0,s<0?PI:0,0]);
    b.box(iron,[0,4.01,s*.68],[3.707,.059,.404],blackIron);
    b.cyl(iron,[0,4.61,s*.862],.033,3.684,'x',blackIron,8);
    for(let i=-2;i<=2;i++)b.cyl(iron,[i*.91,4.312,s*.862],.031,.638,'y',blackIron,8);
    for(let i=0;i<2;i++){
      const x=-1.674+i*.53;
      b.cyl(iron,[x,2.593,s*1.43],.04,3.092,'y',blackIron,8);
      b.rod(iron,[x,4.115,s*1.43],[x,4.115,s*.724],.04,blackIron);
    }
    for(let i=0;i<10;i++)b.cyl(iron,[-1.408,1.203+i*.319,s*1.43],.032,.531,'x',blackIron,8);
    b.box(iron,[3.427,1.763,1.105*s],[1.061,.603,.077],blackIron);
    b.plane(0xffffff,[3.427,1.763,1.152*s],1.029,.59,lettering('20  t','#efe8d9','#262523'),[0,s<0?PI:0,0]);
  }
  b.cyl(vermilion,[0,4.039,0],.485,.411,'y',satin,32);
  b.cyl(iron,[0,4.259,0],.549,.081,'y',blackIron,32);
  b.cyl(vermilion,[0,4.319,0],.427,.069,'y',enamel,32);
  b.cyl(brass,[0,4.411,0],.102,.15,'y',metal);
  for(let i=0;i<10;i++)b.cyl(steel,[.49*Math.cos(i*PI/5),4.336,.49*Math.sin(i*PI/5)],.033,.074,'y',metal,6);
}

function roof(b:Batch,l:number,col:number){
  // A solid arched roof with contrasting rolled edges.
  const shape=new T.Shape();
  shape.moveTo(-1.543,0);shape.lineTo(-1.543,.087);
  shape.quadraticCurveTo(0,.943,1.543,.087);shape.lineTo(1.543,0);
  shape.closePath();
  const cover=new T.ExtrudeGeometry(shape,{depth:l,bevelEnabled:false});
  b.add(cover,col,[-l/2,3.973,0],[1,1,1],satin,[0,PI/2,0]);
  for(const s of sides)b.box(iron,[0,3.996,s*1.533],[l,.119,.074],blackIron);
}

function boxcar(b:Batch){
  const boards=[0x713625,0x793c27,0x663121,0x85402b,0x723425],rib=0x3e3029;
  b.box(rib,[0,2.635,0],[8.216,2.68,2.614]);
  const rng=random(803);
  for(const s of sides){
    for(let i=0;i<14;i++){
      b.box(boards[Math.floor(rng()*5)],[0,1.407+i*.19,s*1.32],[8.235,.183,.072]);
      b.box(boards[Math.floor(rng()*5)],[s*4.12,1.407+i*.19,0],[.073,.183,2.626]);
      b.box(boards[Math.floor(rng()*5)],[0,1.407+i*.19,s*1.394],[2.708,.183,.138]);
    }
    for(const x of [-4.071,-2.678,-1.333,1.333,2.678,4.071]){
      b.box(rib,[x,2.644,s*1.434],[.112,2.689,.106],blackIron);
      for(let i=0;i<4;i++)b.cyl(0x7d6859,[x,1.441+i*.781,s*1.497],.024,.02,'z',metal,6);
    }
    for(const f of sides){
      b.box(rib,[f*3.382,2.656,s*1.381],[.091,2.875,.069],blackIron,[0,0,f*-.48]);
      b.box(rib,[s*4.187,2.642,f*1.253],[.084,2.675,.097],blackIron);
      b.box(rib,[0,f>0?3.899:1.415,s*1.479],[5.876,.091,.072],blackIron);
    }
    b.box(iron,[.938,2.333,s*1.496],[.065,.461,.057],metal);
    b.box(steel,[1.12,2.098,s*1.524],[.516,.056,.046],metal);
    b.plane(0xffffff,[-1.992,2.933,s*1.38],1.15,.502,lettering('G  4021'),[0,s<0?PI:0,0]);
    b.plane(0xffffff,[-1.992,2.556,s*1.38],1.083,.209,lettering('BRAUEREI'),[0,s<0?PI:0,0]);
  }
  roof(b,8.666,0x695e50);
}

function carriage(b:Batch){
  const green=0x27463b;
  b.round(green,[0,2.653,0],[9.717,2.699,2.821],.076,satin);
  for(const s of sides){
    for(const y of [1.459,2.484,3.834])b.box(trim,[0,y,s*1.421],[9.634,.028,.027],satin);
    for(let i=0;i<8;i++){
      const x=(i-3.5)*1.177;
      b.round(0x8e7443,[x,3.156,s*1.42],[1.023,1.147,.068],.031,metal);
      b.round(0x22302e,[x,3.163,s*1.459],[.927,1.041,.046],.02,glass);
      b.box(0xbab292,[x,3.465,s*1.491],[.949,.046,.017],metal);
      b.box(trim,[x,2.608,s*1.491],[1.023,.047,.061],satin);
      if(i%3===1)b.box(0x836142,[x-.309,3.087,s*1.486],[.174,.843,.021],satin);
    }
    b.plane(0xffffff,[0,1.986,s*1.433],2.42,.508,lettering('BERGTALBAHN','#f4dd93','', 'bold',true),[0,s<0?PI:0,0]);
    b.box(iron,[s*5.396,2.033,0],[.041,1.45,2.63],blackIron);
    b.box(pine,[s*4.895,2.608,0],[.067,2.493,1.037],satin);
    b.box(0x0d1e23,[s*4.933,3.013,0],[.027,1.19,.826],glass);
    for(const f of sides){
      b.plane(0xffffff,[f*4.124,2,s*1.429],.738,.588,lettering('2'),[0,s<0?PI:0,0]);
      b.cyl(brass,[s*5.416,3.311,f*1.274],.045,1.525,'y',metal);
      b.cyl(brass,[s*5.178,2.795,f*1.268],.038,.552,'x',metal);
      for(let j=0;j<3;j++)b.box(iron,[s*5.126,.676+j*.256,f*1.425],[.746,.053,.29],blackIron);
    }
  }
  roof(b,11.317,0xb5b3a5);
  for(let i=0;i<7;i++)b.cyl(iron,[(i-3)*1.455,4.489,0],.187,.147,'y',blackIron);
  for(const s of sides)b.cyl(0xbd2512,[-5.601,1.667,s*1.011],.1,.147,'x',enamel);
}

export function wagon(root:T.Group,car:Car,index:number){
  const b=new Batch();base(b,car.length,car.wheelbase);
  [tanker,boxcar,carriage][index-1](b);
  b.build(root,car.id);
  const axles=sides.map(s=>wheels(root,s*car.wheelbase/2,car.wheelRadius));
  return (distance:number)=>{for(const g of axles)g.rotation.z=-distance/car.wheelRadius};
}

export function logs(parent:T.Group){
  const b=new Batch();base(b,9.5,5.2);
  for(const s of sides){
    wheels(parent,s*2.6,.49);
    for(const x of [-3.6,-1.22,1.22,3.6])b.box(iron,[x,2.11,s*1.334],[.099,1.616,.121],blackIron);
  }
  for(let i=0;i<14;i++){
    const y=1.556+Math.floor(i/5)*.443,z=(i%5-2)*.503+(i>9?.231:0);
    const l=7.607+.394*Math.sin(i*5);
    b.cyl(0x523522,[0,y,z],.245,l,'x',matte,10);
    for(const s of sides)b.cyl(0xd0a76e,[s*l/2,y,z],.214,.018,'x',matte,10);
  }
  b.build(parent,'Timber on the siding');
}

