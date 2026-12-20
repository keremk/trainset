import * as T from 'three';
import { Batch,PI,blackIron,enamel,halo,lettering,matte,metal,random,satin,shadow,warm,type V } from '../render/kit.ts';
import { logs } from '../vehicles/wagons.ts';
import { height } from './fields.ts';
import { track,offset,length,railTop } from '../railway/line.ts';

const iron=0x242a28,bronze=0x906532,timber=0x855634,ivory=0xe6d6ad,red=0xb1241b;
const platform=1.026;

function lantern(b:Batch,scene:T.Scene,x:number,y:number,z:number){
  b.cyl(iron,[x,y+.357,z],.141,.713,'y',blackIron,14,.079);
  b.cyl(iron,[x,y+2.005,z],.066,3.407,'y',blackIron,10);
  b.cyl(iron,[x,y+3.664,z],.089,.134,'y',blackIron,10);
  for(const yy of [.17,.62,3.56])b.cyl(bronze,[x,y+yy,z],yy<.2?.152:.108,.063,'y',metal);
  b.pipe(iron,[[x,y+3.63,z],[x,y+3.968,z+.222],[x,y+4.105,z+.653],[x,y+3.987,z+1.013],[x,y+3.719,z+1.192]],.046,blackIron);
  b.cyl(iron,[x,y+3.74,z+1.193],.113,.159,'y',blackIron);
  b.cyl(iron,[x,y+3.593,z+1.193],.389,.185,'y',blackIron,22,.114);
  b.cyl(ivory,[x,y+3.494,z+1.193],.366,.031,'y',satin,22);
  b.ball(0xffffff,[x,y+3.443,z+1.193],[.131,.18,.131],warm);
  halo(scene,[x,y+3.419,z+1.193],2.42);
  b.plane(0x000000,[x,y+.008,z],.85,.85,shadow,[-PI/2,0,0]);
}
function bench(b:Batch,x:number,z:number){
  for(const s of [-1,1]){
    for(const f of [-1,1])b.box(iron,[x+s*.886,platform+.246,z+f*.184],[.064,.492,.1],blackIron);
    b.box(iron,[x+s*.9,platform+.695,z-.244],[.073,.668,.086],blackIron,[.12,0,0]);
    b.box(iron,[x+s*.9,platform+.43,z],[.091,.084,.625],blackIron);
  }
  for(let i=0;i<4;i++){
    b.box(timber,[x,platform+.484,z+i*.158-.22],[2.312,.067,.145]);
    if(i<3)b.box(timber,[x,platform+.682+i*.132,z-.202-i*.014],[2.312,.119,.052]);
  }
  b.plane(0x000000,[x,platform+.01,z],3.7,1.43,shadow,[-PI/2,0,0]);
}

function luggage(b:Batch,x:number,y:number,z:number,tone:number){
  b.round(tone,[x,y+.184,z],[.556,.369,.239],.034,satin);
  for(const s of [-1,1])b.box(0x3f261b,[x+s*.181,y+.187,z],[.036,.374,.249]);
  b.box(0xc49346,[x,y+.319,z+.124],[.073,.06,.021],metal);
  b.box(0x41291f,[x,y+.39,z],[.196,.059,.054]);
}

function person(scene:T.Scene,x:number,z:number,yaw:number,shirt:number,pants:number,style:number,y=platform){
  const b=new Batch(),coat=style%3===2,heightScale=1+(style-2)*.025;
  const skin=style===4?0xb87953:0xe6ae83;
  b.plane(0x000000,[0,.012,0],.861,.676,shadow,[-PI/2,0,0]);
  for(const s of [-1,1]){
    const f=s*(style%2?.128:.049);
    b.rod(pants,[s*.1,.9,0],[s*.121,.489,f*.443],.103,satin);
    b.rod(pants,[s*.121,.489,f*.443],[s*.138,.091,f],.087,satin);
    b.ball(0x35231d,[s*.138,.075,f+.052],[.089,.076,.156],satin);
    const handZ=s===1&&style===0?.296:.108;
    const handY=s===1&&style===0?1.54:.882;
    b.rod(shirt,[s*.177,1.323,0],[s*.274,1.058,.064],.086,satin);
    b.rod(shirt,[s*.274,1.058,.064],[s*.274,handY+.065,handZ],.067,satin);
    b.ball(shirt,[s*.274,1.058,.064],[.078,.081,.075],satin);
    b.ball(skin,[s*.274,handY,handZ],[.057,.071,.055]);
  }
  if(coat)b.cyl(shirt,[0,.834,0],.289,.496,'y',satin,12,.172);
  b.ball(shirt,[0,1.107,0],[.243,.353,.172],satin);
  b.cyl(shirt,[0,1.117,0],.176,.427,'y',satin,12,.194);
  b.cyl(0x58402b,[0,.949,0],.202,.059,'y',satin,12);
  b.cyl(skin,[0,1.447,0],.071,.16);
  b.ball(skin,[0,1.577,.021],[.129,.158,.136]);
  b.ball(skin,[0,1.56,.151],[.029,.03,.021]);
  b.ball(style===2?0xa35d24:0x432d24,[0,1.644,-.009],[.143,.127,.144]);
  b.cyl(0xeee7c6,[0,1.392,0],.113,.065);
  if(style===0||style===3){
    b.cyl(iron,[0,1.694,.052],.165,.043,'y',blackIron,12);
    b.cyl(style===0?red:shirt,[0,1.744,0],.145,.092,'y',satin,14,.171);
    b.cyl(bronze,[0,1.717,.152],.03,.026,'z',metal);
    for(let i=0;i<4;i++)b.ball(0xdaad4f,[0,1.09+i*.067,.193],[.013,.013,.012],metal);
  }else if(style===2||style===4){
    b.cyl(0xd0a664,[0,1.687,0],.231,.043,'y',satin,16);
    b.cyl(0xb79254,[0,1.747,0],.143,.119,'y',satin,16,.129);
  }
  if(style===1||style===4)luggage(b,-.311,.474,.155,0x793f26);
  const a=b.build(scene,'Painted figure');
  a.position.set(x,y,z);a.rotation.y=yaw;a.scale.setScalar(heightScale);
}

function crates(b:Batch,x:number,y:number,z:number,n:number){
  const rng=random(n*503);
  for(let i=0;i<n;i++){
    const cx=x+(i%3)*1.17,cy=y+.38+.767*Math.floor(i/3),cz=z+rng()*.16;
    b.box(timber,[cx,cy,cz],[1.045,.745,.886]);
    for(const s of [-1,1]){
      b.box(0xa77547,[cx+s*.437,cy,cz],[.103,.76,.949]);
      b.box(0xcc9356,[cx,cy+s*.297,cz],[1.063,.079,.935]);
      b.box(0xbe844c,[cx,cy,cz+s*.456],[1.098,.089,.053],matte,[0,0,.52]);
    }
  }
}

function semaphore(b:Batch,x:number,z:number,turn:number,scene:T.Scene){
  const y=height(x,z);
  b.box(0x746e61,[x,y+.215,z],[.735,.56,.68]);
  b.cyl(iron,[x,y+3.039,z],.102,5.808,'y',blackIron,10);
  for(let i=0;i<9;i++)b.box(i%2?ivory:red,[x,y+.674+i*.552,z+.119],[.143,.551,.039],satin);
  b.cyl(iron,[x,y+5.734,z],.313,.455,'z',blackIron,24);
  b.ball(0x303024,[x,y+6.006,z],[.169,.197,.167]);
  b.cyl(0x398f54,[x,y+5.734,z+.24],.189,.07,'z',enamel);
  b.cyl(0x75ee6d,[x,y+5.734,z+.276],.081,.018,'z',satin);
  for(const f of [-1,1]){
    b.box(iron,[x+.331,y+2.695,z+f*.121],[.037,4.64,.038],blackIron);
  }
  for(let i=0;i<14;i++)b.box(iron,[x+.331,y+.51+i*.337,z],[.04,.034,.25],blackIron);
  const arm=new Batch();
  arm.round(red,[1.014,0,0],[2.286,.331,.13],.05,satin);
  arm.box(ivory,[1.041,0,0],[1.758,.123,.151]);
  arm.cyl(red,[2.1,0,0],.238,.154,'z',satin,20);
  arm.cyl(ivory,[2.1,0,0],.134,.164,'z',satin,20);
  const o=arm.build(scene,'Semaphore arm');
  o.position.set(x,y+5.742,z-.32);o.rotation.z=turn;
}

export function platformProps(scene:T.Scene){
  const b=new Batch();
  const freight=new T.Group();scene.add(freight);freight.position.set(17,railTop,-27.2);logs(freight);
  crates(b,7,1.187,-23,5);crates(b,19,1.187,-23,4);
  crates(b,-12.1,platform,23.591,4);
  for(const x of [-14.632,-4.73,3.715,13.436,20.07])lantern(b,scene,x,platform,27.176);
  for(const x of [-7.88,1.183,10.049,16.895])bench(b,x,25.25);
  for(const x of [-13.48,17.509]){
    for(const s of [-1,1])b.cyl(iron,[x+s*1.548,platform+1.438,28.314],.059,2.911,'y',blackIron,8);
    b.box(iron,[x,platform+2.611,28.314],[3.971,.774,.125],satin);
    for(const s of [-1,1])b.plane(0xffffff,[x,platform+2.61,28.39-(s<0?.153:0)],3.884,.727,lettering('FALKENRIED','#fff9da','#193931'),[0,s<0?PI:0,0]);
  }
  luggage(b,2.421,platform,25.578,0x793924);
  luggage(b,3.041,platform,25.602,0x624a1f);
  luggage(b,2.646,platform+.394,25.58,0x825c40);
  // Fences on both sides of the station yard.
  for(const side of [-1,1]){
    for(let i=0;i<22;i++){
      const x=6+side*(2.84+i*.547);
      b.box(timber,[x,1.522,16.503],[.215,1.021,.116]);
      b.cyl(0x96623e,[x,2.083,16.503],.121,.16,'y',matte,4,.013);
    }
    for(const y of [1.32,1.818])b.box(0x67452f,[6+side*8.637,y,16.56],[11.838,.118,.074]);
  }
  semaphore(b,-14.53,36.168,.565,scene);semaphore(b,39,-29.4,-.062,scene);
  // Kilometer posts and a line of porcelain insulators.
  for(let i=0;i<32;i++){
    const p=track(length*i/32), {x,z}=offset(p,-2.841),y=height(x,z);
    if(y<-.3)continue;
    b.box(ivory,[x,y+.471,z],[.181,1.076,.204]);
    b.box(iron,[x,y+.78,z],[.188,.192,.215]);
  }
  for(let i=0;i<19;i++){
    const p=track(90+i*13),{x,z}=offset(p,4.3);
    if((p.z<-24&&x>-40&&x<36)||height(x,z)<-.2)continue;
    const y=height(x,z);
    b.cyl(0x633f25,[x,y+3.546,z],.122,7.2,'y',matte,9,.087);
    const yaw=-Math.atan2(p.dz,p.dx);
    for(const yy of [6.069,6.771]){
      b.box(0x614024,[x,y+yy,z],[.139,.148,1.981],matte,[0,yaw,0]);
      for(const f of [-.868,-.512,.512,.868])b.cyl(0xbec5ba,[x-p.dz*f,y+yy+.161,z+p.dx*f],.079,.211,'y',enamel,8);
    }
  }
  b.build(scene,'Platform furniture');
  person(scene,4.928,29.133,1.035,0x233d57,0x1d2c3b,0);
  person(scene,9.33,27.296,-.743,0xb06831,0x39362b,1);
  person(scene,8.641,27.764,2.09,0xb4321d,0x6a2f1e,2);
  person(scene,-1.558,28.878,.42,0x426058,0x30373f,4);
  person(scene,-8.066,26.511,-.43,0x29466a,0x262933,3);
  person(scene,15.284,28.931,-.9,0xc3aa73,0x534539,1);
  person(scene,19.614,-23.829,-2.548,0x424e60,0x472d23,3,1.192);
}

