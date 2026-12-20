import {Batch,PI,lettering} from '../render/kit.ts';
import {buffers,rivets} from './parts.ts';
import {brass,black,blued,bright,casting,iron,nickel,paint,red,sides,soot,steel} from './finishes.ts';

// Common two-axle underframe with a brake cylinder and suspended leaf springs.
export function underframe(b:Batch,l:number,span:number,number:string){
  buffers(b,l/2-.48,1.072,iron);
  b.box(iron,[0,1.251,0],[l-.919,.105,2.664],casting);
  b.box(soot,[0,.991,0],[l-1.11,.212,1.214],blued);
  b.cyl(iron,[0,.765,0],.217,1.413,'x',casting,28);
  b.cyl(steel,[.827,.765,0],.078,.396,'x',bright);
  b.box(iron,[.949,.765,0],[.151,.06,1.661],blued);
  for(const s of sides){
    b.cyl(black,[0,.918,s*.922],.039,l-.598,'x',blued,10);
    b.cyl(steel,[0,.956,s*.979],.018,l-1.18,'x',bright,8);
    b.cyl(0x433e38,[s*.672,.765,0],.244,.059,'x',blued,20);
    b.box(soot,[0,1.091,s*1.257],[l-.79,.242,.112],blued);
    for(const y of [.961,1.213])b.box(0x50443a,[0,y,s*1.266],[l-.887,.035,.211],casting);
    b.box(0x625246,[0,1.289,s*1.329],[l-.824,.033,.043],bright);
    rivets(b,[-(l-1.327)/2,1.143,s*1.313],[(l-1.327)/49,0,0],50,'z',s,0x897967,.018,bright);
    for(const d of sides){
      const x=d*span/2;
      for(let j=0;j<4;j++){
        const len=.934-.127*j,y=.787-j*.038;
        for(const z of [-1.019,-.923])b.pipe(0x3c3935,[[x-len,y+.124,s*z],[x-.4*len,y+.036,s*z],[x,y,s*z],[x+.4*len,y+.036,s*z],[x+len,y+.124,s*z]],.021,blued);
      }
      for(const f of sides){
        b.box(iron,[x+f*.899,.953,s*.985],[.151,.337,.216],casting);
        b.cyl(0x9a8f7e,[x+f*.899,.891,s*1.098],.044,.045,'z',bright,6);
        b.box(iron,[x+f*.528,.784,s*.979],[.057,.203,.157],casting);
        b.box(soot,[x+f*.435,.667,s*.927],[.121,.752,.078],casting,[0,0,-.655*f]);
        b.box(iron,[x+f*.212,.599,s*.931],[.074,.796,.132],blued);
        b.box(0x544d42,[x+f*.218,.316,s*.978],[.11,.083,.061],blued);
        b.cyl(steel,[x+f*.218,.317,s*1.016],.023,.031,'z',bright,6);
        b.box(iron,[x+f*.515,.506,s*.725],[.09,.308,.15],casting);
        b.rod(iron,[x+f*.507,.421,s*.812],[x+f*.642,1,s*.812],.037,blued);
      }
      b.rod(0x4c4940,[x-d*.623,.496,s*.806],[d*.447,.571,s*.816],.03,blued);
      b.box(iron,[x,.236,s*.939],[.585,.067,.117],blued);
      b.round(iron,[x,.49,s*.965],[.388,.356,.309],.061,casting);
      b.cyl(0x625746,[x,.49,s*1.118],.131,.075,'z',bright,20);
      b.round(0x393633,[x,.49,s*1.155],[.194,.197,.057],.019,blued);
      for(const t of sides)b.cyl(0x83715f,[x+t*.126,.488,s*1.129],.029,.064,'z',bright,6);
      b.box(iron,[x,.648,s*1.141],[.277,.06,.058],blued);
      b.box(iron,[x,1.081,s*1.321],[.252,.217,.024],casting);
      for(const h of [1.046,1.124])rivets(b,[x-.08,h,s*1.335],[.08,0,0],3,'z',s,steel,.018,bright);
    }
    const turn:[number,number,number]=[0,s<0?PI:0,0];
    b.plane(0xffffff,[1.249,1.067,s*1.321],1.309,.119,lettering(number,'#efe5c8'),turn);
    b.plane(0xffffff,[-1.254,1.067,s*1.321],1.057,.114,lettering('Bremse K. P.','#e6dec3'),turn);
    for(const x of [-.889,.889]){
      b.box(iron,[x,.777,s*1.234],[.069,.34,.059],casting);
      b.rod(0x655a4f,[x,.599,s*1.214],[x*2.35,.965,s*1.214],.026,bright);
    }
    b.rod(0x655a4f,[-.89,.599,s*1.214],[.89,.599,s*1.214],.027,bright);
  }
  b.cyl(iron,[-.864,1.034,1.338],.044,.157,'z',blued);
}

export function brakeWheel(b:Batch,x:number,y:number,z:number,r=.207){
  b.cyl(brass,[x,y,z],.05,.154,'z',bright,10);
  b.ring(red,[x,y,z],r,.021,'z',paint);
  for(let i=0;i<3;i++)b.box(red,[x,y,z],[r*2,.021,.027],paint,[0,0,i*PI/3]);
  b.cyl(nickel,[x,y,z],.026,.196,'z',bright,6);
}
