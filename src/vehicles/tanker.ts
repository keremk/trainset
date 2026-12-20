import {Batch,PI,TAU,lettering,type V} from '../render/kit.ts';
import {brass,black,blued,bright,casting,copper,iron,lining,nickel,paint,sides,soot,steel} from './finishes.ts';
import {turned,rivets} from './parts.ts';

const vermilion=0xa23d21, straps=0x43332a, cap=0x8c321f, axis=2.649, R=1.264;

// Model the dished ends and straight shell as one turned piece for an unbroken highlight.
function shell(b:Batch){
  const end:number[][]=[];
  for(let i=0;i<14;i++){
    const a=PI*.5*i/13;
    end.push([3.418+.52*Math.sin(a),R*Math.cos(a)]);
  }
  turned(b,vermilion,[0,axis,0],[...end.map(([x,r])=>[-x,r]).reverse(),...end],'x',paint,72);
  for(const s of sides){
    const seam=s*3.426;
    b.ring(cap,[seam,axis,0],R,.019,'x',lining,64);
    b.ring(0xb5522d,[seam-.071*s,axis,0],R,.008,'x',paint,64);
    b.cyl(cap,[s*1.287,axis,0],R+.008,.051,'x',paint,72);
    b.ring(0x753120,[s*1.287,axis,0],R+.007,.011,'x',casting,72);
    for(let i=0;i<52;i++){
      const a=i*TAU/52;
      b.stone(0x99381f,[s*3.385,axis+Math.sin(a)*R,Math.cos(a)*R],[.016,.016,.016],lining);
    }
    // Cradles, tension straps, tensioning nuts and clamps.
    const x=s*2.451;
    b.round(iron,[x,1.426,0],[.672,.276,2.127],.047,casting);
    b.cyl(straps,[x,axis,0],R+.021,.072,'x',blued,72);
    for(const f of sides){
      b.ring(0x886553,[x+.033*f,axis,0],R+.019,.006,'x',bright,60);
      b.box(soot,[x,1.636,f*.787],[.615,.229,.77],casting,[-.62*f,0,0]);
      b.box(iron,[x,1.439,f*1.166],[.37,.158,.281],casting);
      b.cyl(steel,[x,1.828,f*1.207],.026,.939,'y',bright,10);
      b.cyl(iron,[x,2.211,f*1.207],.066,.111,'y',blued,8);
      for(const h of [1.525,1.593])b.cyl(0x887d63,[x,h,f*1.207],.057,.069,'y',bright,6);
      b.cyl(0x685748,[x,1.454,f*1.312],.047,.042,'z',bright,6);
    }
  }
}

function catwalk(b:Batch){
  for(const s of sides) {
    for(let i=-2;i<=2;i++){
      const x=.841*i;
      b.box(iron,[x,3.966,s*.597],[.067,.064,.827],blued);
      b.rod(iron,[x,3.999,s*.914],[x,3.664,s*.58],.031,blued,8);
      b.cyl(iron,[x,4.307,s*.923],.022,.706,'y',blued,10);
      b.cyl(0x746352,[x,4.061,s*.923],.038,.106,'y',bright,8);
      b.cyl(iron,[x,4.648,s*.923],.034,.046,'y',blued,10);
    }
    for(let j=0;j<4;j++)b.round(j%2?0x5c4c3b:0x705644,[0,4.025,s*(.528+j*.103)],[3.607,.039,.096],.007,casting);
    for(const h of [4.354,4.65]){
      b.cyl(0x382f28,[0,h,s*.923],h>4.5?.025:.017,3.442,'x',blued,10);
      b.cyl(iron,[s*1.684,h,0],.021,1.858,'z',blued,10);
    }
    const ladderX=1.126;
    for(const t of sides){
      const x=ladderX+t*.255;
      const path:V[]=[[x,.856,s*1.388],[x,1.268,s*1.435],[x,2.747,s*1.443],[x,3.284,s*1.364],
        [x,3.698,s*1.155],[x,4.011,s*.974],[x,4.36,s*.924]];
      b.pipe(0x332a24,path,.027,blued);
      for(const y of [1.182,2.384,2.937]){
        b.cyl(iron,[x,y,s*1.346],.023,.196,'z',blued,8);
        b.cyl(0x877466,[x,y,s*1.452],.027,.049,'z',bright,6);
      }
    }
    for(let j=0;j<13;j++){
      const y=1.018+j*.257;
      const z=1.437-.456*Math.min(1,Math.max(0,(y-2.798)/1.175)**1.72);
      b.cyl(0x564f45,[ladderX,y,s*z],.021,.535,'x',bright,8);
    }
  }
  turned(b,cap,[0,3.859,0],[[0,.61],[.076,.563],[.123,.443],[.423,.443],[.442,.52],[.487,.524],[.516,.466],[.534,0]],'y',paint,44);
  b.ring(iron,[0,4.297,0],.49,.029,'y',blued,40);
  b.cyl(0xa84626,[0,4.38,0],.462,.063,'y',paint,36);
  b.cyl(0x732f1e,[0,4.426,0],.121,.048,'y',casting);
  b.pipe(iron,[[-.161,4.412,0],[-.141,4.514,0],[.141,4.514,0],[.161,4.412,0]],.023,blued);
  for(let i=0;i<12;i++){
    const x=.478*Math.cos(i*PI/6),z=.478*Math.sin(i*PI/6);
    b.cyl(steel,[x,4.351,z],.031,.066,'y',bright,6);
  }
  b.cyl(soot,[-.818,4.068,0],.091,.393,'y',blued);
  b.cyl(brass,[-.818,4.283,0],.146,.092,'y',bright);
}

function discharge(b:Batch){
  for(const s of sides){
    const z=1.371*s;
    b.cyl(0x3e322c,[-.291,.772,.675*s],.074,1.398,'z',blued,16);
    for(const f of [1.083,1.297]){
      b.cyl(iron,[-.291,.772,f*s],.135,.069,'z',casting,16);
      for(let j=0;j<6;j++){
        const a=TAU*j/6;
        b.cyl(steel,[-.291+Math.sin(a)*.108,.772+Math.cos(a)*.108,(f+.04)*s],.014,.042,'z',bright,6);
      }
    }
    b.cyl(0x74604b,[-.291,.772,z],.089,.061,'z',bright,12);
    b.cyl(iron,[-.291,.882,1.14*s],.039,.241,'y',blued,8);
    b.box(cap,[-.173,1.008,1.14*s],[.307,.043,.037],paint);
    b.box(soot,[-3.453,1.797,z],[1.113,.705,.067],casting);
    b.box(0x312c29,[-3.457,1.797,1.413*s],[1.047,.68,.027],blued);
    const turn:V=[0,s<0?PI:0,0];
    b.plane(0xffffff,[-3.453,1.797,1.432*s],1.006,.637,lettering('24 136','#efddba','#211f1a'),turn);
    b.plane(0xffffff,[-3.445,1.547,1.441*s],.75,.095,lettering('18,6 t     22 000 l','#eadbbd'),turn);
    b.plane(0xffffff,[-2.971,2.488,1.266*s],.718,.114,lettering('K.Bay.Sts.B.','#f2d9a1','', 'bold',true),turn);
    b.plane(0xffffff,[-2.971,2.359,1.241*s],.611,.094,lettering('NÜRNBERG','#f2d9a1'),turn);
    rivets(b,[-3.959,1.468,s*1.407],[.168,0,0],7,'z',s,nickel,.013);
    b.cyl(iron,[3.931,1.721,s*1.083],.029,.882,'y',blued);
    b.cyl(iron,[4.098,1.778,s*1.086],.026,1.061,'y',blued);
    if(s>0)b.cyl(iron,[4.1,2.308,0],.026,2.232,'z',blued);
    if(s>0)b.cyl(iron,[4.1,1.951,0],.019,2.232,'z',blued);
    b.rod(black,[3.925,2.179,s*1.083],[4.098,2.295,s*1.083],.028,blued);
    b.cyl(copper,[3.892,2.65,s*.174],.026,.134,'x',bright,8);
  }
}

export function tanker(b:Batch){
  shell(b);catwalk(b);discharge(b);
}
