// Broodfall caste portraits. All geometry is rasterized on the 52 × 40 grid.
const Castes = (() => {
  const ink = '#160f1a', white = '#fffbd5';
  const ramp = s => s.split(' ').map(c => '#' + c);
  const amber = ramp('602416 a74b1b e68725 ffbf46 fff3a7');
  const clay = ramp('5b291e 984729 ce6833 f4994b ffd58b');
  const ruby = ramp('52172e 942337 d83a39 ff7147 ffc980');
  const jade = ramp('123e47 14636a 25938c 58d4b5 b9ffdc');
  const lilac = ramp('422258 6e4293 9561cb c391f0 f2cdfc');
  const moss = ramp('243c24 42642a 7b9e31 b8d94e f6fca5');
  const steel = ramp('1c1c38 32365c 525f90 869bd4 d5edff');
  const ivory = ramp('70402b b37643 eeb966 ffe69d fffff0');
  const frost = ramp('234258 407793 78b6ca b3e9ed f4ffff');
  let ctx;
  function rect(x,y,w,h,c) {
    ctx.fillStyle=c;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function oval(x,y,w,h,c) {
    for(let i=-h;i<=h;i++) {
      const r=Math.round(w*Math.sqrt(1-(i/(h+.25))**2));
      rect(x-r,y+i,2*r+1,1,c);
    }
  }
  function stroke(a,c,size=1) {
    const d=Math.floor((size-1)/2);
    for(let i=2;i<a.length;i+=2) {
      const x=a[i-2], y=a[i-1], dx=a[i]-x, dy=a[i+1]-y;
      const n=Math.max(1,Math.abs(dx),Math.abs(dy));
      for(let j=0;j<=n;j++) rect(x+dx*j/n-d,y+dy*j/n-d,size,size,c);
    }
  }
  // Scanline fills keep even the thin edges of horns and wings pixel-sharp.
  function plate(a,c,edge=ink) {
    const loop=a.concat(a.slice(0,2));
    for(let y=0;y<40;y++) {
      const cuts=[];
      for(let i=2;i<loop.length;i+=2) {
        const x=loop[i-2], top=loop[i-1], bottom=loop[i+1];
        if((top>y)!==(bottom>y)) cuts.push(Math.round(x+(y-top)*(loop[i]-x)/(bottom-top)));
      }
      cuts.sort((a,b)=>a-b);
      for(let i=0;i<cuts.length;i+=2) rect(cuts[i],y,cuts[i+1]-cuts[i]+1,1,c);
    }
    stroke(loop,edge);
  }
  function shell(x,y,w,h,p) {
    oval(x,y,w+1,h+1,ink); oval(x,y,w,h,p[0]);
    oval(x,y-1,w,h-1,p[1]); oval(x-1,y-2,w-1,h-2,p[2]);
    oval(x-Math.floor(w/4),y-h+2,Math.floor(w*.56),1,p[3]);
    rect(x-Math.floor(w/2),y-h+1,Math.ceil(w*.4),1,p[4]);
  }
  function eye(x,y,c=white) {
    oval(x,y,2,3,ink); rect(x,y-2,2,2,c); rect(x-1,y+1,1,1,c);
  }
  function limb(a,p) {
    stroke(a,ink,3); stroke(a,p[1],2); stroke(a.slice(0,6),p[3]);
    rect(a[2],a[3],2,1,p[4]);
  }
  const walk=[[23,23,16,28,11,35,8,35],[25,23,23,29,25,35,23,35],[28,23,33,28,36,34,39,34]];
  function legs(p,paths=walk) {
    for(const a of paths) stroke(a.map((v,i)=>i%2?v-2:v+3),p[0],2);
    for(const a of paths) limb(a,p);
  }
  function antenna(p,...paths) {
    for(const a of paths) {
      stroke(a,ink,3); stroke(a,p[3]); rect(a.at(-2),a.at(-1),2,2,p[4]);
    }
  }
  function wing(x,y,u,v,p) {
    plate([x,y,u-3,v+3,u-4,v,u-2,v-3,u+3,v-3,x+2,y-2],p[2]);
    stroke([u-2,v+2,u+4,v+2,x,y],p[1]);
    stroke([x,y-1,u,v,u-2,v-1,u,v-2,u+3,v-2],p[4]);
    stroke([u+3,v-1,x,y-2],p[3]);
  }
  function crown(x,y,large) {
    const w=large?8:6, h=large?9:6;
    plate([x-w,y-6,x-3,y-3,x,y-h,x+3,y-3,x+w,y-6,x+w-2,y,x-w+2,y],amber[2]);
    rect(x-w+2,y-2,2*w-3,2,amber[3]); rect(x-w+2,y-1,2*w-3,1,white);
    for(const d of [-w,0,w]) rect(x+d-1,y-(d?6:h),2,2,amber[4]);
    oval(x,y-3,large?2:1,large?2:1,ruby[1]); rect(x,y-4,1,2,ruby[4]);
  }
  function ant(p,rank=0) {
    const great=rank>1, w=rank?11:8, h=rank?9:6, x=rank?13:12;
    const trim=rank?amber:p;
    rect(12,19,25,6,ink); rect(14,20,22,3,trim[2]);
    shell(x,21,w,h,p);
    for(let i=x-w+5;i<x+w-1;i+=5) {
      stroke([i,22-h,i-2,19,i-2,19+h,i,20+h],p[0],2);
      stroke([i+1,22-h,i,24-h,i-1,21],trim[3]);
      if(great) oval(i-1,24,1,1,trim[4]);
    }
    legs(trim); shell(26,21,5,5,p);
    if(rank===3) {
      // A high fan of glassy wings behind the hive queen's gilded mantle.
      wing(26,18,19,5,frost); wing(24,18,11,8,lilac); wing(24,20,5,12,frost);
      stroke([24,18,18,20,12,18,7,19,3,16],amber[3],2);
    } else if(p===lilac) {
      wing(26,17,13,5,p); wing(25,18,5,10,p);
      // Sealed dispatch slung under the messenger's wings.
      stroke([18,17,14,27],amber[1],3);
      plate([8,21,19,23,18,30,7,28],ivory[3]);
      stroke([8,22,13,26,18,24],ivory[1]); oval(13,26,1,1,ruby[2]);
    } else if(p!==clay) {
      const plume=great?ivory:p;
      wing(26,18,great?21:16,5,plume); wing(25,18,great?7:8,great?6:10,plume);
      if(great) wing(25,19,5,14,trim);
    }
    antenna(trim,[35,16,31,9,27,7],[40,15,44,8,48,6]);
    shell(37,19,great?7:6,6,p); eye(39,19);
    limb([42,23,46,25,47,23],trim);
    if(rank) crown(37,13,great);
    if(rank===3) {
      for(const x of [6,11,16]) stroke([x,21,x+2,23,x,26,x-2,23,x,21],amber[3]);
      oval(37,10,1,1,jade[3]);
    }
  }

  function nest() {
    for(const a of [[10,28,5,15,12,21,14,27],[37,25,43,12,43,20,48,18,41,29]]) {
      plate(a,moss[2]); stroke(a.slice(0,4),moss[4]);
    }
    for(const [x,y,w,h] of [[25,28,21,7],[25,22,17,7],[24,16,13,6],[24,11,9,4]]) {
      shell(x,y,w,h,clay);
      for(let i=-w+4;i<w-1;i+=5) rect(x+i,y+(i%3),2,1,clay[1]);
    }
    oval(24,10,6,2,clay[0]); oval(24,9,5,1,ink);
    oval(30,28,8,7,clay[0]); oval(30,29,6,6,ink);
    stroke([24,26,27,23,32,22,35,24],clay[3]);
    plate([26,32,34,32,41,36,21,36],amber[2],clay[1]);
    for(const [x,y] of [[6,32],[11,30],[17,33],[44,31]]) shell(x,y,3,2,clay);
  }
  function hive() {
    for(const [y,w] of [[31,17],[25,20],[19,19],[13,16],[8,11]]) shell(25,y,w,4,amber);
    for(const [x,y] of [[14,17],[20,13],[20,21],[26,17],[32,13],[38,17]]) {
      plate([x-3,y-2,x,y-4,x+3,y-2,x+3,y+2,x,y+4,x-3,y+2],amber[1],amber[4]);
      oval(x,y-1,2,2,amber[0]); rect(x-1,y+1,3,1,amber[2]);
    }
    oval(31,27,7,6,amber[0]); oval(31,27,5,5,ink);
    for(const [x,y] of [[9,24],[13,29],[18,26],[40,24]]) {
      rect(x,y,3,6,amber[3]); oval(x+1,y+6,1,2,amber[3]); rect(x,y+2,1,4,white);
    }
  }
  function hatchery() {
    shell(25,29,21,6,clay);
    for(const [x,y,w,h] of [[16,17,6,9],[31,15,7,11],[39,23,5,7],[11,24,5,7],[24,21,8,11]]) {
      shell(x,y,w,h,ivory); oval(x-2,y-3,1,2,white);
      rect(x+2,y+2,2,2,ivory[1]); rect(x,y+5,2,1,ivory[1]);
    }
    for(const d of [-1,1]) {
      const leaf=[25,34,25+d*10,28,25+d*23,24,25+d*16,34,25+d*6,36];
      plate(leaf,moss[1]); stroke(leaf.slice(0,6),moss[3]); stroke([25,35,25+d*17,29],moss[2]);
    }
  }

  function swarmling() {
    const p=ruby;
    plate([4,12,19,18,18,25,9,22],p[1]); shell(15,21,7,5,p);
    legs(p); shell(25,21,6,5,p);
    antenna(p,[34,14,29,9,23,10],[39,14,41,8,46,5]);
    plate([39,20,46,19,49,15,49,21,45,24,49,28,43,28,38,24],ivory[2]);
    shell(36,19,8,8,p); eye(39,19);
    stroke([34,15,39,17,43,15],p[0],2);
    for(const x of [12,18,24]) plate([x-3,10,x+4,16,x,17],ruby[3]);
  }
  function stinger() {
    const p=ramp('452031 813444 c35b44 f89c47 ffe597');
    for(const [x,y] of [[22,8],[16,7],[10,10],[7,16],[10,22],[16,25],[23,25]]) shell(x,y,4,4,p);
    plate([24,6,30,9,31,16,27,12,23,11],ivory[2]); legs(p);
    shell(31,23,7,5,p); eye(34,22);
    for(const [x,y] of [[42,15],[41,29]]) {
      limb([33,25,x-4,y,x,y],p); shell(x,y,4,4,p);
      plate([x,y-4,x+7,y-5,x+4,y-1,x+7,y+2,x,y+3,x+2,y],p[3]);
    }
  }
  function spider(big) {
    const p=big?ramp('24152f 442047 773469 b45889 f99eae'):lilac;
    const mark=big?ruby:frost;
    if(!big) stroke([1,5,4,12,3,16,10,21],frost[3]);
    const feet=[[25,23,13,17,6,27,3,34],[27,24,21,14,14,29,13,36],
      [29,24,34,13,40,29,41,36],[33,23,42,16,47,27,48,33]];
    for(const a of feet) stroke(a.map((v,i)=>i%2?v-4:v+1),p[1],2);
    shell(16,18,big?13:10,big?11:8,p);
    plate([10,14,20,14,16,18,20,23,10,23,14,18],mark[2],mark[3]);
    if(big) for(const x of [9,15,21]) oval(x,10,1,1,ivory[4]);
    for(const a of feet) limb(a,p);
    if(!big) {
      stroke([5,12,10,9,16,8,22,10],frost[4]);
      stroke([11,12,15,18,21,12,15,18,22,22,15,18,11,23],frost[4]);
    }
    for(const x of [32,38]) plate([x-2,25,x+2,25,x+2,29,x,32],ivory[3]);
    shell(34,21,big?9:7,big?7:6,p);
    for(const x of [33,39]) { eye(x,22,mark[3]); oval(x-2,17,1,1,mark[4]); }
  }
  function flier(wasp) {
    const p=wasp?amber:ruby, dark=steel;
    legs(dark,[[24,21,20,26,10,31,5,36],[28,20,26,29,29,35,26,36],[30,20,39,25,42,32,46,33]]);
    stroke([11,24,30,17],ink,5); stroke([11,23,30,16],p[2],2);
    if(wasp) {
      plate([1,29,8,20,9,26],ivory[3]); shell(13,22,9,6,p);
      for(const x of [9,15]) stroke([x,17,x-2,20,x-1,25,x+1,27],ink,3);
    } else {
      for(let i=0;i<5;i++) shell(7+i*4,27-i*2,3,3,i%2?dark:p);
      stroke([38,19,49,31],ink,3); stroke([38,19,49,31],ivory[4]);
    }
    wing(27,15,21,5,frost); wing(26,16,7,wasp?8:5,frost);
    shell(28,17,5,5,wasp?p:dark);
    antenna(dark,[36,14,35,8,32,5],[39,14,43,8,48,9]);
    shell(37,17,5,5,wasp?p:dark); eye(39,17,wasp?white:ruby[3]);
    if(wasp) limb([40,20,44,23,46,20],ivory);
  }
  function locust() {
    legs(moss,walk.slice(1)); antenna(moss,[36,14,31,6,24,4],[40,12,45,6,49,5]);
    shell(23,21,15,5,moss); shell(38,17,6,8,moss); eye(40,15);
    plate([3,23,21,14,33,14,30,21,15,23],moss[1]); stroke([5,22,22,16,31,15],moss[4]);
    limb([26,24,14,12,9,33,4,35],moss);
    plate([26,26,17,19,11,10,16,9,28,20],moss[2]); stroke([13,11,16,11,26,21],moss[4]);
    for(let i=0;i<4;i++) stroke([12-i,18+4*i,9-i,16+4*i],amber[3]);
  }
  function beetle(titan) {
    const p=titan?steel:ramp('401921 742924 a94923 e37d31 ffcb68');
    if(titan) {
      plate([34,22,42,15,45,5,47,10,50,7,49,16,43,23],p[1]);
      stroke([41,17,45,11,46,14,49,11],p[4]);
      plate([36,26,45,24,50,20,48,26,43,29],p[2]);
    } else antenna(p,[36,21,32,9,21,5,12,6],[40,21,46,12,49,5]);
    legs(p,[[15,24,10,27,7,34,3,35],[23,24,20,30,22,35,19,35],[32,24,39,29,42,34,46,34]]);
    shell(37,22,7,6,p); eye(40,22,titan?amber[3]:white);
    shell(19,20,16,titan?11:8,p);
    if(titan) {
      for(const x of [11,18,25]) {
        stroke([x,11,x-3,18,x-2,25,x+1,29],p[0],2);
        stroke([x+1,11,x-1,17,x,24],p[3]); oval(x,25,1,1,amber[3]);
      }
      shell(31,17,8,9,p); stroke([25,15,31,19,38,15],amber[3],2);
    } else {
      for(const y of [18,21,24]) stroke([5,22,21,y,31,y-2],p[0]);
      shell(31,19,6,6,p); stroke([28,16,33,17,34,21],amber[3]);
    }
  }
  function worm(centi) {
    const p=centi?ruby:ramp('552334 98404c d77867 ffa37c ffdfa3');
    if(centi) antenna(amber,[37,14,34,8,30,6],[42,12,45,7,49,7]);
    const curve=centi?[[5,17],[8,22],[12,25],[17,26],[22,25],[27,22],[31,18],[35,15]]:
      [[7,28],[12,24],[16,23],[21,26],[26,29],[31,27],[34,22],[34,16]];
    for(const [x,y] of curve) {
      if(centi) limb([x,y,x+3,y+5,x+2,y+9],amber);
      const r=centi?4:6; shell(x,y,r-1,r,p);
      if(!centi) stroke([x-3,y-4,x-2,y,x-3,y+3],p[3]);
    }
    const y=centi?15:12;
    plate([40,y-4,49,y-6,46,y,49,y+6,40,y+4],ivory[3]);
    shell(39,y,6,6,centi?amber:p); eye(41,y);
  }

  const drawings={
    drone:()=>ant(clay), queen:()=>ant(amber,1), nest, highQueen:()=>ant(ruby,2),
    hive, hiveQueen:()=>ant(lilac,3), hatchery, scout:()=>ant(jade), messenger:()=>ant(lilac),
    swarmling, stinger, weaver:()=>spider(false), siphon:()=>flier(false), locust,
    roach:()=>beetle(false), matron:()=>spider(true), centipede:()=>worm(true),
    wasp:()=>flier(true), burrower:()=>worm(false), titan:()=>beetle(true)
  };
  const cache=new Map();
  function paint(root=document) {
    root.querySelectorAll('canvas[data-caste]').forEach(canvas=>{
      const key=canvas.dataset.caste;
      if(!Object.hasOwn(drawings,key)) return;
      if(!cache.has(key)) {
        const sprite=document.createElement('canvas');
        sprite.width=52; sprite.height=40; ctx=sprite.getContext('2d');
        drawings[key](); cache.set(key,sprite);
      }
      canvas.width=52; canvas.height=40;
      const target=canvas.getContext('2d');
      target.imageSmoothingEnabled=false;
      target.drawImage(cache.get(key),0,0);
    });
  }
  return {paint};
})();
