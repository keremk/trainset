import {Batch,PI,lettering,type V} from '../render/kit.ts';
import {roof,roofEnd,rivets,windowPanel} from './parts.ts';
import {black,blued,bright,casting,iron,lining,nickel,paint,pine,sides,soot,steel,trim,brass} from './finishes.ts';
import {brakeWheel} from './underframe.ts';

const green=0x203f30;
const windows=Array.from({length:8},(_,i)=>(i-3.5)*1.177);

function balcony(b:Batch,s:number){
  const x=s*5.313;
  b.box(iron,[x,1.653,0],[.048,.736,2.573],blued);
  b.box(iron,[x,2.312,0],[.079,.062,2.502],blued);
  b.box(iron,[x,2.012,0],[.058,.083,2.529],blued);
  b.cyl(brass,[x,2.622,0],.033,2.571,'z',bright,12);
  for(let i=0;i<11;i++)b.cyl(iron,[x,2.293,(i-5)*.236],.021,.676,'y',blued,8);
  for(const z of [-1.219,-.65,.65,1.219]){
    b.box(iron,[x+.041*s,1.992,z],[.047,1.333,.052],casting);
    b.cyl(0x926432,[x,2.654,z],.05,.08,'y',bright);
  }
  for(const f of sides){
    b.cyl(iron,[x,3.291,f*1.274],.026,1.492,'y',blued,10);
    b.cyl(brass,[s*5.128,2.624,f*1.286],.024,.461,'x',bright,10);
    b.pipe(brass,[[s*4.881,1.499,f*1.311],[s*4.93,1.53,f*1.406],[s*4.93,2.719,f*1.406],[s*4.876,2.729,f*1.317]],.025,bright);
    b.box(iron,[s*5.127,.954,f*1.218],[.683,.719,.049],blued);
    for(let j=0;j<3;j++){
      b.round(0x363028,[s*5.126,.598+j*.262,f*1.414],[.716,.049,.359],.011,blued);
      b.box(0x988772,[s*5.123,.615+j*.262,f*1.601],[.716,.018,.02],bright);
    }
    for(const a of [-1,1])b.box(iron,[s*5.12+a*.317,.907,f*1.486],[.044,.803,.062],blued);
    b.cyl(black,[s*5.442,1.707,f*1.008],.151,.197,'x',blued,24);
    b.cyl(0x9d1c0c,[s*5.561,1.707,f*1.008],.123,.067,'x',paint,24);
  }
  b.cyl(iron,[x,1.824,-1],.047,1.771,'y',blued);
  brakeWheel(b,x,2.739,-1.041,.156);
}

export function coach(b:Batch){
  b.box(0x583926,[0,1.409,0],[9.629,.187,2.716],casting);
  for(const s of sides){
    b.round(green,[0,1.93,s*1.353],[9.706,1.254,.111],.023,paint);
    windowPanel(b,[0,3.223,s*1.373],s<0?PI:0,9.693,1.347,windows,.941,1.021,green,5);
    const turn:V=[0,s<0?PI:0,0];
    for(const y of [1.459,2.476,3.831])b.box(trim,[0,y,s*1.419],[9.634,.021,.017],lining);
    for(const y of [1.509,2.429])b.box(0xab8b48,[0,y,s*1.421],[9.634,.009,.017],lining);
    b.round(0x5b482f,[0,2.603,s*1.423],[9.723,.076,.102],.019,blued);
    for(let i=-4;i<=4;i++){
      const x=i*1.177;
      b.box(0x192f21,[x,2.64,s*1.414],[.069,2.427,.057],casting);
      rivets(b,[x,1.544,s*1.447],[0,.143,0],16,'z',s,0x697258,.015);
      if(Math.abs(i)<4){
        b.box(0x5b3e22,[x,1.856,.819*s],[.133,.821,.932],casting);
        b.round(0x603322,[x,2.068,s*.821],[.172,.683,.912],.066,casting);
        b.round(0x68402c,[x,1.806,s*.821],[.88,.117,.924],.047,casting);
      }
    }
    for(const [i,x] of windows.entries()){
      b.box(0xbab292,[x,3.492,s*1.42],[.98,.034,.027],bright);
      b.box(0x86542d,[x,2.683,s*1.427],[1.032,.053,.085],casting);
      b.cyl(nickel,[x,3.716,s*1.27],.012,1.042,'x',bright,8);
      for(const d of sides){
        const w=i%3===0?.178:i===4?.266:.113;
        for(let k=0;k<4;k++){
          b.box(k%2?0xa18860:0xc2a674,[x+d*(.466-w*k/4),3.248,s*(1.245+k%2*.017)],[w*.32,.94-.011*k,.033],casting);
        }
      }
    }
    b.plane(0xffffff,[0,2.025,s*1.459],2.373,.334,lettering('BERGTALBAHN','#f4dd93','', 'bold',true),turn);
    b.plane(0xffffff,[0,1.72,s*1.455],.728,.151,lettering('BCi  1127','#eac080'),turn);
    for(const d of sides){
      b.plane(0xffffff,[d*4.112,2,s*1.429],.417,.431,lettering('2','#ffdda3','', 'bold',true),turn);
      b.plane(0xffffff,[d*2.941,1.817,s*1.439],.782,.156,lettering(d===1?'MÜNCHEN':'FALKENRIED','#e8d0a1','#232b21'),turn);
    }
    const end=s*4.815;
    b.box(pine,[end,1.948,0],[.085,1.221,2.79],paint);
    windowPanel(b,[end,3.223,0],s*PI/2,2.819,1.347,[-.957,0,.957],.644,.979,pine);
    roofEnd(b,end,3.919,2.817,.327,green);
    for(const f of sides)b.box(iron,[end+.068*s,2.649,f*.419],[.036,2.473,.063],blued);
    b.cyl(brass,[end+.092*s,2.298,.327],.039,.111,'x',bright);
    balcony(b,s);
  }
  roof(b,0,3.888,11.169,3.118,.367,0x948a78);
  for(let i=-3;i<=3;i++){
    const x=i*1.397;
    b.cyl(iron,[x,4.37,0],.185,.127,'y',blued,24);
    b.cyl(soot,[x,4.452,0],.219,.069,'y',casting,24,.145);
    b.cyl(steel,[x,4.468,0],.057,.069,'y',bright,8);
  }
}
