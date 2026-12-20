import * as T from 'three';
import {Batch,TAU,halo,warm,type V} from '../render/kit.ts';
import {turned,rivets} from './parts.ts';
import {iron,steel,soot,casting,blued,bright,paint,sides,black,brass,pine,copper} from './finishes.ts';

const axis=2.589;
const steam=0x20201f;

// Blackened steel, turned lip, domed centre and individual door dogs.
function smokebox(b:Batch){
  const y=axis;
  b.cyl(0x1c1c1c,[3.119,y,0],.923,1.485,'x',casting,72);
  for(const x of [2.403,3.763]){
    b.cyl(iron,[x,y,0],.945,.092,'x',blued,64);
    b.ring(0x847564,[x+.041,y,0],.938,.014,'x',bright,56);
  }
  turned(b,0x292827,[3.877,y,0],[
    [-.09,.904],[-.056,.942],[-.028,.952],[.036,.949],[.068,.92],[.081,.893],[.083,.816],[.056,.749]
  ],'x',blued,72);
  b.ring(black,[3.965,y,0],.787,.038,'x',casting,64);
  turned(b,0x262524,[3.968,y,0],[
    [-.031,.754],[.014,.772],[.039,.769],[.07,.739],[.104,.658],[.135,.529],[.159,.346],[.168,.171],[.171,0]
  ],'x',casting,72);
  b.ring(0x847667,[4.012,y,0],.764,.009,'x',bright,64);
  for(let i=0;i<36;i++){
    const a=TAU*i/36,c=Math.cos(a),s=Math.sin(a);
    b.cyl(0x54504a,[3.959,y+.878*s,.878*c],.023,.035,'x',blued,7);
    if(i%4!==0)continue;
    b.round(iron,[4.009,y+.752*s,.752*c],[.081,.061,.215],.016,casting,[-a,0,0]);
    b.cyl(0x786952,[4.055,y+.812*s,.812*c],.04,.054,'x',bright,6);
    b.cyl(steel,[4.08,y+.812*s,.812*c],.021,.031,'x',bright,8);
  }
  for(const dy of [-.279,.279]){
    b.round(iron,[4.111,y+dy,-.472],[.061,.069,.572],.023,blued,[0,.111,0]);
    b.cyl(iron,[4.064,y+dy,-.714],.061,.191,'y',blued);
    for(const f of [.0,.194])b.cyl(0x847865,[4.142,y+dy,-.337-f],.021,.025,'x',bright,6);
  }
  b.cyl(0x594e41,[4.153,y,0],.12,.059,'x',blued,24);
  b.cyl(iron,[4.201,y,0],.081,.117,'x',bright,12);
  for(const a of [-.486,1.36]){
    const c=Math.cos(a),s=Math.sin(a);
    b.rod(0x9b723d,[4.244,y,0],[4.244,y+.371*s,.371*c],.023,bright);
    b.ball(brass,[4.244,y+.374*s,.374*c],[.035,.035,.035],bright);
  }
  b.cyl(brass,[4.269,y,0],.042,.052,'x',bright,6);
  b.cyl(black,[4.299,y,0],.02,.022,'x',blued,8);
  // Saddle and sloped junction between the smokebox and the buffer deck.
  b.round(soot,[3.366,1.836,0],[1.592,.407,1.465],.055,casting);
  b.box(iron,[4.071,1.848,0],[.088,.456,1.397],casting,[0,0,.62]);
  for(const dz of [-.61,-.381,-.154,.154,.381,.61])b.cyl(0x8c7c62,[4.204,1.731,dz],.024,.033,'x',bright,6);
  for(const s of sides){
    b.round(black,[3.707,1.691,.754*s],[.887,.089,.129],.014,blued);
    rivets(b,[3.867,1.723,s*.754],[.115,0,0],3,'y',1,steel,.025);
  }
}

function chimney(b:Batch){
  const x=3.23;
  turned(b,soot,[x,3.404,0],[
    [-.052,.493],[.045,.465],[.096,.45],[.131,.38],[.166,.344],[.228,.319],[.286,.308],
    [.337,.305],[.817,.336],[.86,.354],[.878,.386],[.955,.386],[.976,.353],[.976,.277],[.931,.267]
  ],'y',blued,48);
  for(const [h,r] of [[.102,.448],[.864,.361],[.956,.386]])b.ring(0x594f41,[x,3.409+h,0],r,.012,'y',bright,40);
  b.cyl(0x030303,[x,4.323,0],.277,.026,'y',casting,40);
  for(let i=0;i<10;i++){
    const a=i*TAU/10;
    b.cyl(steel,[x+.413*Math.sin(a),3.523,.413*Math.cos(a)],.023,.044,'y',bright,6);
  }
}

function fittings(b:Batch){
  for(const x of [-.89,.7]){
    const scale=x===.7?1:.86;
    turned(b,pine,[x,3.423,0],[[0,.446],[.113,.444],[.139,.421],[.171,.402],[.41,.4],
      [.475,.387],[.536,.351],[.571,.316],[.603,.253],[.626,.182],[.638,.097],[.643,0]]
      .map(([h,r])=>[h*scale,r*scale]),'y',paint,44);
    b.ring(0x987246,[x,3.423+.129*scale,0],.437*scale,.019,'y',bright,40);
    b.cyl(brass,[x,3.438+.642*scale,0],.076,.023,'y',bright,16);
    b.cyl(0x55452d,[x,3.464+.642*scale,0],.033,.026,'y',bright,6);
    for(let i=0;i<10;i++){
      const a=i*TAU/10;
      b.cyl(iron,[x+.422*scale*Math.sin(a),3.424+.131*scale,.422*scale*Math.cos(a)],.021,.042,'y',blued,6);
    }
  }
  // Twin pop valves on a turned and fluted pedestal.
  const x=1.763;
  turned(b,brass,[x,3.459,0],[[0,.261],[.108,.264],[.144,.216],[.186,.21],[.209,.233],[.344,.233],[.41,.163],[.447,.101],[.459,0]],'y',bright,40);
  for(const h of [.147,.238,.346])b.ring(brass,[x,3.459+h,0],h===.147?.218:.231,.018,'y',bright,32);
  for(const f of sides){
    b.cyl(brass,[x,3.962,f*.106],.058,.237,'y',bright,16);
    b.cyl(0xffcc74,[x,4.042,f*.106],.077,.041,'y',bright,16);
    b.cyl(0x71391c,[x,4.081,f*.106],.032,.02,'y',bright,12);
  }
  b.cyl(steel,[1.769,4.102,0],.03,.473,'z',bright,8);
  // Feed and injector lines, attached at stanchions with tiny nuts and unions.
  for(const s of sides){
    for(const x of [-1.23,-.324,.404,1.34,2.211,3.134,3.692]){
      b.cyl(soot,[x,2.981,.876*s],.039,.201,'z',blued,10);
      b.cyl(brass,[x,2.981,.964*s],.041,.055,'x',bright,12);
      b.cyl(0x775939,[x,2.981,.99*s],.026,.041,'z',bright,6);
    }
    b.cyl(brass,[1.156,2.981,.964*s],.022,5.396,'x',bright,10);
    b.cyl(0xab7844,[.472,2.728,1.029*s],.019,3.859,'x',bright,10);
    b.cyl(0x765034,[-.011,3.31,.622*s],.022,3.042,'x',bright,10);
    for(const x of [-1.251,-.357,.432,1.357]){
      b.cyl(iron,[x,3.303,.591*s],.022,.146,'z',blued,8);
      b.cyl(brass,[x,3.31,.625*s],.033,.041,'x',bright,10);
    }
    b.pipe(copper,[[.549,3.727,s*.341],[.556,3.563,s*.438],[.591,3.399,s*.655],[.644,3.225,s*.809],[.676,2.816,s*.971],[.615,2.439,s*1.094]],.031,bright);
    b.pipe(brass,[[1.54,3.31,s*.627],[2.12,3.31,s*.623],[2.243,3.202,s*.752],[2.356,2.96,s*.857],[2.356,2.783,s*1.047],[2.29,1.852,s*1.13]],.026,bright);
    for(const x of [2.259,2.741]){
      const z=x<2.3?1.121:1.034;
      b.cyl(0x36332f,[x,2.137,z*s],.086,.824,'y',blued,20);
      for(const h of [1.761,2.052,2.444])b.cyl(brass,[x,h,z*s],.107,.046,'y',bright,12);
      b.cyl(brass,[x,2.564,z*s],.072,.081,'y',bright,6);
      b.cyl(steel,[x,2.616,z*s],.029,.064,'y',bright,8);
      b.pipe(x<2.3?copper:soot,[[x,2.534,z*s],[x,2.718,z*s],[x,2.782,(z-.123)*s],[x-.084,2.799,.809*s]],.04,bright);
    }
    b.pipe(steam,[[3.189,2.708,.84*s],[3.197,2.665,1.025*s],[3.18,2.533,1.145*s],[3.168,1.723,1.145*s]],.101,blued);
    for(const h of [1.811,2.487])b.cyl(0x655a4e,[3.17,h,1.146*s],.122,.048,'y',bright,20);
    const line:V[]=[[2.261,1.926,1.108*s],[2.393,1.821,1.222*s],[2.699,1.78,1.261*s],[3.618,1.78,1.261*s],
      [3.672,1.875,1.257*s],[3.692,2.387,1.024*s],[3.692,2.427,.794*s]];
    b.pipe(copper,line,.022,bright);
    for(const x of [2.566,2.844,3.534])b.cyl(brass,[x,1.78,1.26*s],.044,.076,'x',bright,8);
    b.cyl(0x695032,[3.71,2.403,.921*s],.058,.124,'z',bright,6);
  }
  b.pipe(brass,[[3.821,2.982,-.952],[3.898,3.217,-.736],[3.926,3.449,-.423],[3.929,3.578,0],
    [3.926,3.449,.423],[3.898,3.217,.736],[3.821,2.982,.952]],.019,bright);
  b.cyl(0x876330,[3.812,3.569,0],.046,.317,'x',bright,10);
}

function headlamps(b:Batch,root:T.Group){
  for(const s of sides){
    const x=4.284,z=1.072*s,y=1.994;
    b.round(black,[x-.034,1.751,z],[.213,.252,.166],.018,casting);
    b.round(iron,[x-.051,1.671,z],[.33,.092,.33],.016,blued);
    b.cyl(iron,[x-.076,y,z],.225,.283,'x',casting,36);
    b.cyl(0x715432,[x+.054,y,z],.231,.051,'x',bright,36);
    b.cyl(0x2a2926,[x+.09,y,z],.215,.063,'x',blued,36);
    b.ring(brass,[x+.125,y,z],.18,.016,'x',bright,36);
    b.cyl(0xffffff,[x+.129,y,z],.159,.018,'x',warm,36);
    b.cyl(iron,[x-.041,y+.236,z],.075,.064,'y',blued);
    b.cyl(iron,[x-.041,y+.278,z],.098,.041,'y',casting);
    b.ring(iron,[x-.041,y+.33,z],.059,.012,'x',blued,20);
    b.cyl(brass,[x+.066,y,z+s*.222],.032,.055,'z',bright,6);
    halo(root,[x+.168,y,z],1.381);
  }
}

export function boiler(b:Batch,root:T.Group){
  b.round(soot,[.276,1.943,0],[5.01,.58,1.492],.131,casting);
  b.cyl(pine,[.451,axis,0],.892,4.103,'x',paint,72);
  for(const x of [-1.336,-.397, .212,1.202,2.299]){
    b.cyl(soot,[x,axis,0],.916,.061,'x',blued,64);
    b.cyl(brass,[x,axis,0],.924,.027,'x',bright,64);
    for(const s of sides)b.cyl(steel,[x,2.824,.897*s],.025,.032,'z',bright,6);
  }
  smokebox(b);chimney(b);fittings(b);headlamps(b,root);
}
