// Original low-resolution sprites and terrain. Only moving parts redraw each frame.
const Art = (() => {
  let ctx, seed;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const int = (n) => Math.floor(rand() * n);
  const pick = (a) => a[int(a.length)];
  const ink = '#160f1a';
  function surface(w,h) {
    const canvas = document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    use(canvas);
    return canvas;
  }
  function use(canvas) {
    ctx=canvas.getContext('2d');
    ctx.imageSmoothingEnabled=false;
  }
  function box(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function dot(x,y,c,r=1) { box(x,y,r,r,c); }
  function oval(x,y,w,h,c) {
    for(let i=-Math.floor(h);i<=h;i++) {
      const r=Math.round(w*Math.sqrt(1-i*i/(h+.25)**2));
      box(x-r,y+i,2*r+1,1,c);
    }
  }
  function line(x,y,X,Y,c,r=1) {
    const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-X),Math.abs(y-Y))));
    for(let i=0;i<=n;i++) dot(x+(X-x)*i/n,y+(Y-y)*i/n,c,r);
  }
  function path(a,c,r) {
    for(let i=2;i<a.length;i+=2) line(a[i-2],a[i-1],a[i],a[i+1],c,r);
  }
  function gradient(y,h,colors) {
    const g=ctx.createLinearGradient(0,y,0,y+h);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  function glow(x,y,r,color) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    box(x-r,y-r,r*2,r*2,g);
  }
  function stamp(img,x,y,w=img.width,h=img.height,flip=false) {
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    if(flip) ctx.scale(-1,1);
    ctx.drawImage(img,-Math.floor(w/2),-Math.floor(h/2),w,h);
    ctx.restore();
  }
  const gold=['#602416','#a74b1b','#e68725','#ffbf46','#fff3a7'];
  const palettes={
    drone:['#5b291e','#984729','#ce6833','#f4994b','#ffd58b'],
    soldier:['#561d2c','#972533','#da3b36','#fb6844','#ffbb76'],
    scout:['#123e47','#14636a','#25938c','#58d4b5','#b9ffdc'],
    messenger:['#48285d','#6e4293','#9561cb','#c391f0','#f2cdfc'],
    queen:gold
  };
  function crown(x,y) {
    path([x-6,y-5,x-3,y-2,x,y-6,x+3,y-2,x+6,y-5,x+5,y,x-5,y,x-6,y-5],ink,2);
    for(let i=-5;i<=5;i++) {
      const k=1+Math.abs(Math.abs(i)-2.6);
      box(x+i,y-k,k?1:0,k+1,gold[2]);
      dot(x+i,y-k,gold[4]);
    }
    box(x-5,y,11,1,gold[4]);dot(x,y-2,'#d54634');
    for(let i=-1;i<=1;i++) dot(x+i*5,y-6+Math.abs(i),'#fff4a6');
  }
  function ant(type) {
    const img=surface(52,40), p=palettes[type], royal=type==='queen', big=type==='soldier';
    const wing=royal||type==='messenger'||type==='scout';
    function shell(x,y,w,h) {
      oval(x,y,w+1,h+1,ink);oval(x,y,w,h,p[0]);
      oval(x,y-1,w,h-1,p[1]);oval(x-1,y-2,w-1,h-2,p[2]);
      oval(x-2,y-h+2,w*.55,1,p[3]);box(x-3,y-h+1,3,1,p[4]);
    }
    const legs=[[24,24,16,29,11,35,8,35],[25,23,23,30,25,35,23,35],[28,23,32,29,36,34,39,34]];
    legs.forEach(a=>path(a.map((v,i)=>i%2?v-2:v+4),p[0],2));
    box(12,20,24,5,ink);box(14,21,22,2,p[2]);
    const w=royal?11:8,h=royal?9:6;
    shell(12,20,w,h);
    for(let i=0;i<(royal?3:2);i++) {
      const x=9+i*5;
      path([x,21-h,x-2,24-h,x-2,19+h,x,19+h],p[0]);
      path([x+1,21-h,x,23-h,x,20],p[3]);
    }
    shell(25,21,5,5);
    legs.forEach(a=>{path(a,ink,3);path(a,p[1],2);path(a.slice(0,6),p[3]);});
    if(wing) {
      const a=royal?['#a95b2a','#eea445','#ffdb7c','#fff6bb']:[p[1],p[2],p[3],p[4]];
      for(let k=0;k<2;k++) {
        const x=k?6:15,y=k?10:5;
        line(25,17,x,y,ink,5); oval(x,y,5,3,ink);
        line(26,17,x,y-1,a[1],3);oval(x,y,4,2,a[2]);
        path([26,17,x,y,x+3,y-2,26,16],a[3]);
        path([x,y+2,x+6,y+2,26,19],a[0]);
      }
    }
    const face=big?8:6;
    for(const a of [[35,16,32,9,26,7],[39,15,42,7,48,5]]) {
      path(a,ink,3);path(a,p[3]);dot(a[4],a[5],p[4],2);
    }
    if(big) {
      path([40,23,47,21,49,17,49,23,45,26,48,27,48,30,42,28,39,24],ink,3);
      path([40,23,47,22,49,18,48,23,44,25,40,25,47,29],p[3],2);
    }
    shell(37,19,face,face);
    oval(39,19,2,3,ink);dot(40,17,'#fffbd1',2);dot(39,21,p[3]);
    path([41,23,45,25,46,23],ink,2);path([41,23,45,24],p[3]);
    if(royal) crown(36,12);
    return img;
  }
  function icon(name) {
    const img=surface(26,26);
    if(name==='meat') {
      line(15,11,21,5,ink,4);line(15,12,21,6,'#ffe0ac',3);
      for(const [x,y] of [[20,4],[23,7]]) {
        oval(x,y,2,2,ink);oval(x,y,1,1,'#fff2c4');
      }
      oval(11,15,10,8,ink);oval(11,15,9,7,'#8e283a');
      oval(12,13,9,6,'#d43c42');oval(10,14,8,6,'#ff8a70');
      oval(10,14,7,5,'#ffd099');oval(10,14,6,4,'#f5534c');
      oval(9,15,5,3,'#bf2f40');oval(10,14,2,2,'#ff9771');
      oval(10,14,1,1,'#fff3c1');path([5,13,8,11,12,11],'#fff2be');
      path([17,9,19,11,19,14],'#ff8462');
    } else if(name==='larva') {
      for(const [x,y,r] of [[20,11,3],[19,15,4],[15,18,5],[10,17,5],[7,13,5],[8,8,4]]) {
        oval(x,y,r+1,r+1,ink);oval(x,y,r,r,'#967048');oval(x,y-1,r,r-1,'#dbc185');
        oval(x-1,y-2,r-1,r-2,'#fff1b9');box(x-2,y-r,3,1,'#fffddd');
      }
      oval(7,7,3,3,'#cb7335');box(5,5,4,1,'#ffbd5c');dot(6,7,ink,2);
    } else if(name==='population') {
      for(const [x,y] of [[6,11],[19,10],[13,16]]) {
        path([x-2,y,x-4,y-6,x-6,y-7],ink,2);path([x+2,y,x+4,y-6,x+5,y-6],ink,2);
        path([x-2,y,x-4,y-6,x-6,y-7],gold[3]);path([x+2,y,x+4,y-6,x+5,y-6],gold[3]);
        oval(x,y,6,6,ink);oval(x,y,5,5,'#a14928');oval(x,y-1,5,4,'#e38840');
        box(x-2,y-5,4,1,'#ffdb82');
        for(const d of [-3,2]) {box(x+d,y-1,2,4,ink);dot(x+d,y-1,'#fff8c5');}
      }
    } else if(name==='land') {
      for(let i=-11;i<=11;i++) {
        const dy=Math.round(Math.abs(i)/2),x=i+13;
        box(x,4+dy,1,20-2*dy,ink);box(x,7+dy,1,16-2*dy,i<0?'#a55e34':'#69382c');
        box(x,6+dy,1,12-2*dy,i<0?'#669032':'#416731');
        box(x,4+dy,1,11-2*dy,pick(['#88bd42','#a3ce4d','#91c648']));
        dot(x,4+dy,'#d4e774');dot(x,18-dy+int(3),'#4b2b2a');
      }
      path([12,10,11,5,9,3,11,4,13,8,15,3,18,2,16,5,14,9],'#598c33',2);
      line(11,9,9,6,'#e2f781');
    } else if(name==='sun') {
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4,x=Math.cos(a),y=Math.sin(a);
        line(12+x*9,12+y*9,12+x*11,12+y*11,'#ffb039',2);
      }
      oval(13,13,7,7,'#f28c24');oval(13,12,6,6,'#ffc846');oval(12,11,4,4,'#ffe87f');
    } else if(name==='crown') {
      ctx.scale(2,2);crown(6,9);
    } else if(name==='crest') {
      ctx.translate(0,-1);
      for(let i=0;i<2;i++) {
        path([12,8,9,4,6,4,4,2],gold[3]);
        for(const a of [[12,12,7,10,6,7,3,6],[12,14,6,14,2,11],[11,16,6,18,5,23]])path(a,gold[3],1);
        ctx.translate(26,0);ctx.scale(-1,1);
      }
      for(const [y,w,h] of [[9,3,2],[14,2,2],[21,4,4]]) {
        oval(13,y,w,h,gold[2]);oval(13,y-1,w-1,h-1,gold[4]);
      }
      box(10,21,7,1,ink);crown(13,6);
    }
    return img;
  }
  seed=412;
  const sprites={};
  for(const k of Object.keys(palettes))sprites[k]=ant(k);
  for(const k of ['crown','meat','larva','population','land','sun','crest']) sprites[k]=icon(k);
  function paint(root=document) {
    root.querySelectorAll('canvas[data-art]').forEach(el=>{
      const s=sprites[el.dataset.art];
      el.width=s.width;el.height=s.height;use(el);ctx.drawImage(s,0,0);
    });
  }

  function pines(w,y,scale,c) {
    for(let x=-5;x<w+10;x+=3+int(6)) {
      const h=(8+int(23))*scale,top=y-h+Math.sin(x/35)*5;
      box(x,top,1,y-top+10,c);
      for(let j=1;j<h;j++) {
        const r=(j*.19)*(1-.38*((h-j)%6)/6)+rand()*1.4;
        box(x-r,top+j,2*r,1,c);
      }
    }
  }
  function winter(canvas) {
    use(canvas);seed=17;
    box(0,0,270,96,gradient(0,96,['#272743','#63659a','#a5b8dc','#49446b']));
    for(let i=0;i<100;i++)dot(int(270),int(68),'#dddfee');
    glow(213,28,36,'#c6feff99');oval(213,28,13,13,'#ecfcff');
    for(const [x,y] of [[152,16],[184,39],[248,30],[260,21]]) {
      let j=0;
      for(let i=0;i<65;i++){
        j+=rand()*2-1;
        box(x-i+j,y+i,i*2+1,1,'#666b94');box(x-i+j,y+i,i+1,1,'#a8b9dc');
        if(i<13)box(x-i+j,y+i,i*1.4+int(3),1,'#e0f1ff');
      }
    }
    pines(270,73,.7,'#494f79');pines(270,85,1.25,'#2c3459');pines(270,100,1.6,'#1a203a');
    for(let i=0;i<75;i++)dot(int(270),int(96),'#f0ffffa6',int(2)+1);
  }
  function leaves(x,y,r,colors) {
    for(let i=0;i<r*2;i++){
      const a=rand()*6.28,d=rand()*r;
      const X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d*.55;
      oval(X,Y,1+int(5),1+int(3),pick(colors));
      for(let j=0;j<4;j++) box(X+int(11)-5,Y+int(7)-4,1+int(3),1,pick(colors));
    }
  }
  function fern(x,y,size) {
    const c=['#0c3931','#146043','#298550','#63a544','#b4d457'];
    for(let j=-3;j<=3;j++){
      const w=j*size/4,h=size*(1-Math.abs(j)*.22)*(rand()*.45+.8);
      for(let i=0;i<12;i++) {
        const a=i/11,X=x+w*a,Y=y-h*Math.sin(a*1.8),r=size*.21*(1-a)+1;
        line(X,Y,X+r*Math.sign(w||1),Y-r,c[1+int(2)],2);
        if(i%2===0)line(X,Y,X-r,Y-r*.4,c[2+int(2)]);
        dot(X,Y,c[3]);
      }
      dot(x+w,y-h,c[4],2);
    }
  }
  function mushroom(x,y,r) {
    box(x-r*.32,y-r*1.55,r*.65,r*1.55,'#c48657');
    box(x-r*.3,y-r*1.35,r*.3,r*1.25,'#ffdf96');
    oval(x,y-r*1.35,r,r*.28,'#6d2b24');
    oval(x,y-r*1.38,r*.9,r*.2,'#ffbb60');
    for(let j=0;j<r*.85;j++){
      const a=Math.round(Math.sqrt(r*r-j*j*1.25));
      box(x-a,y-r*1.5-j,2*a+1,1,j<r*.26?'#a02c28':j<r*.64?'#ed4929':'#ff8038');
    }
    for(let i=0;i<5;i++)dot(x+int(r*1.3)-r*.7,y-r*1.6-int(r*.55),'#fff1ac',Math.ceil(r*.12));
  }
  function forest() {
    box(0,0,480,100,gradient(0,88,['#317582','#67b6a2','#b4d789','#447568']));
    glow(232,41,90,'#ffef99cc');
    for(let k=0;k<3;k++){
      const bark=['#50988b','#2c7274','#194955'][k];
      for(let x=-10;x<500;x+=18+int(30)+k*16){
        const w=2+int(6)+k*3,dx=int(34)-17;
        if(k>0&&Math.abs(x-230)<42)continue;
        for(let y=0;y<85;y++)box(x+dx*y/85+Math.sin(y/19)*2,y,w+Math.max(0,y-65)*.45,1,bark);
        path([x+w/2+dx*.55,48,x-9,23,x-29,9],bark,w*.48);
        path([x+w/2+dx*.4,35,x+29,16,x+36,0],bark,w*.37);
        if(k>0)line(x+w-2,0,x+w+dx*.8,74,'#508579',2);
      }
      for(let x=0;x<500;x+=8)leaves(x,84-int(7)-9*(2-k),11,[bark,bark,['#78ae73','#468970','#286953'][k]]);
    }
    for(let i=0;i<18;i++){
      const x=int(480),w=int(20)+1;
      for(let y=0;y<84;y++)box(x-y*.55,y,w+y*.15,1,'#fff69b12');
    }
    for(const [x,w,tilt] of [[32,35,-12],[112,15,19],[393,22,-11],[469,37,-25]]){
      for(let i=0;i<w;i++) {
        const c=pick(['#122c39','#17343d','#0d2633','#1c4142']);
        for(let y=0;y<87;y++) {
          const b=y/87, X=x-w/2+i+Math.sin(y*.077+i*.026)*3+tilt*b+(i-w/2)*Math.pow(b,7)*2;
          box(X,y,2+Math.pow(b,7)*3,1,c);
        }
      }
      const d=x>240?-1:1;
      path([x,48,x+24*d,24,x+63*d,9,x+68*d,0],'#13323c',7);
      path([x,39,x-24*d,32,x-47*d,5],'#13323c',5);
      for(let i=0;i<9;i++){
        const X=x+int(79)-39,Y=int(46);
        line(X,0,X,Y,'#1a493b');
        for(let j=0;j<Y;j+=4)box(X+int(4)-2,j,2,3,pick(['#2d6946','#528349','#6b9940']));
      }
    }
    for(let x=0;x<=490;x+=7){
      const y=17-Math.sin(x/480*3.14)*24+int(10);
      leaves(x,y,16,['#206046','#318058','#4b9250']);
      leaves(x,y-8,20,['#102f34','#123b34','#165035']);
      leaves(x,83,13,['#0a3030','#174730','#23613d']);
    }
    for(let i=0;i<100;i++){
      const x=int(480), y=ground(x);
      if(Math.abs(x-241)>28)fern(x,y,3+int(10));
    }
    for(const x of [11,53,138,319,376,475])fern(x,ground(x),18+int(14));
    for(const [x,r] of [[71,11],[85,6],[63,5],[404,6],[418,14],[435,8],[183,4],[345,6]])mushroom(x,ground(x),r);
    for(let i=0;i<28;i++) {
      const x=int(480),y=ground(x);
      line(x,y,x-2,y-8,'#619c43');dot(x-3,y-10,pick(['#f7b34f','#ffdb6b','#bb99ec']),2);
    }
    for(let i=0;i<100;i++)dot(int(480),int(70),'#ffffb982');
  }
  function ground(x) {return Math.round(87+Math.sin(x/23)*2+Math.sin(x/7)*1.2-9*Math.exp(-(((x-240)/21)**2)));}
  function root(x,y,len,d,w) {
    let a=0;
    while(a<len) {
      const k=Math.max(1,Math.round(w*(1-a/len))),X=x+d*int(12)-3,Y=y+3+int(8);
      line(x,y,X,Y,'#24151b',k+1);line(x,y,X,Y,'#513027',k);
      if(k>1)line(x,y,X,Y,'#8d5235');
      if(w>2&&rand()>.52)root(X,Y,(len-a)*.57,-d,k/2);
      x=X;y=Y;a+=8;
    }
  }
  const routes=[
    [[240,76],[238,99],[246,113],[239,132],[240,180]],
    [[100,160],[138,153],[165,162],[186,182],[217,191],[247,189]],
    [[243,189],[282,184],[304,171],[329,150],[353,149],[390,163]],
    [[92,166],[60,174],[31,198],[22,220],[-12,233]],
    [[389,161],[429,165],[448,184],[463,215],[496,221]],
    [[233,198],[232,222],[249,244],[261,278]]
  ];
  function along(route,t) {
    const i=Math.min(route.length-2,Math.floor(t*(route.length-1))), f=t*(route.length-1)-i;
    const [x,y]=route[i],[X,Y]=route[i+1];
    return [x+(X-x)*f,y+(Y-y)*f,X-x,Y-y];
  }
  function room(x,y,w,h) {
    glow(x,y,w+24,'#ed79284d');
    for(let j=5;j>=0;j--){
      const colors=['#29151a','#46231d','#7a4024','#af6231','#603421','#311b1c'];
      for(let i=-w-j*2;i<=w+j*2;i++) {
        const r=Math.sqrt(1-(i/(w+j*2))**2);
        const dy=(Math.cos(i*.18)+Math.sin(i*.4))*1.3;
        const top=y-(h+j*2)*r+dy-int(3);
        const bottom=y+(h*.7+j*2)*r+int(3);
        if(i%2===0||j<3)box(x+i,top,2,bottom-top,colors[j]);
        if(j===3&&int(2))box(x+i,top-2,2,3,'#df8940');
      }
    }
    glow(x,y+8,w*1.15,'#cd5c1fc9');
    for(let i=0;i<200;i++){
      const X=x+int(w*2)-w,Y=y+int(h*1.25)-h*.8;
      if(((X-x)/w)**2+((Y-y)/h)**2<.8) box(X,Y,1+int(3),1+int(2),pick(['#491e1d66','#ff98422b']));
    }
    for(let i=0;i<20;i++){
      const a=int(w*1.45)-w*.73;
      const Y=y-h*Math.sqrt(1-(a/w)**2)+2;
      line(x+a,Y-2,x+a+1,Y+int(7),'#50271d',1+int(2));
      if(!int(3)) {glow(x+a,Y+6,7,'#ff9526');dot(x+a,Y+6,'#ffe680',2);}
    }
    for(let i=5;i>=0;i--){
      const a=w*(.61+i*.04);
      oval(x,y+12+i*2,a,3,i%2?'#51241c':'#9c4a20');
      box(x-a,y+10+i*2,a*2,1,'#db782c');
    }
    for(let i=0;i<60;i++){
      const X=x+int(w*1.5)-w*.75;
      box(X,y+10+int(11),1+int(4),1,pick(['#ffb449','#64341e','#ee8b32']));
    }
    for(const d of [-1,1]){
      const X=x+d*w*.72;
      for(let i=0;i<5;i++) {
        const a=X+int(10)-5,b=y-int(16)+4;
        line(a,y+10,a+d*3,b,'#bb5d19',3);line(a,y+10,a+d*3,b,'#ffbb31');
        dot(a+d*3,b,'#ffef77',2);glow(a+d*3,b,11,'#ffad28c9');
      }
    }
  }
  function landscape() {
    seed=87;
    const img=surface(480,270);
    forest();
    box(0,94,480,180,gradient(94,176,['#422421','#301a1b','#20151b','#150f18']));
    for(let i=0;i<3200;i++) {
      const x=int(480),y=94+int(180);
      const c=pick(['#08091447','#0e071636','#af5b2a21','#e48a3724']);
      oval(x,y,int(5),int(3),c);
      box(x,y-2,1+int(3),1,c);
    }
    for(let i=0;i<115;i++){
      const x=int(480), y=100+int(170),w=1+int(6);
      oval(x,y,w,w*.7,'#160f17');oval(x,y-1,w-1,w*.55,'#433031');
      box(x-w/2,y-w*.55-1,w,1,'#704635');
    }
    for(let i=0;i<24;i++)root(int(480),87,18+int(56),int(2)?-1:1,1+int(5));
    root(8,89,108,1,8);root(466,89,85,-1,8);
    for(let x=0;x<480;x++) {
      const y=ground(x)+int(3), h=int(5);
      box(x,y,1,14,'#502921');box(x,y,1,h+7,'#814022');box(x,y,1,h+4,'#422820');
      box(x,y-1,1,h+3,'#486624');box(x,y-2,1,2+int(3),'#81aa35');dot(x,y-2,'#c4d955');
      if(!int(3))line(x,y,x+int(5)-2,y-int(7),pick(['#7fa536','#a6cb3d','#4c8b2f']));
      for(let j=0;j<3;j++)box(x,y+6+int(14),int(4),1,pick(['#291a1a','#914626','#b96b37']));
    }
    for(const r of routes) {
      for(let k=0;k<4;k++)for(let i=0;i<130;i++){
        const [x,y]=along(r,i/130);
        oval(x,y,13-2*k+int(3),11-2*k+int(3),['#311918','#774023','#a4582a','#2e1716'][k]);
        if(k===3)dot(x+int(9)-5,y+int(9)-4,'#633122');
      }
    }
    oval(240,78,15,4,'#52291d');oval(240,78,11,3,ink);
    room(94,157,53,33);room(386,157,53,33);room(240,187,64,42);
    glow(240,185,56,'#ffad2fa1');
    for(let i=0;i<110;i++)dot(int(480),106+int(164),pick(['#e9934699','#e6934655']));
    return img;
  }
  function animate(canvas,base,s,t) {
    use(canvas);ctx.drawImage(base,0,0);
    for(let i=0;i<17;i++){
      const x=(i*137)%480+Math.sin(t*.48+i)*11,y=20+(i*13)%54+Math.cos(t*.8+i)*4;
      glow(x,y,6,'#ffd638b5');dot(x,y,'#fff7a2',i%3?1:2);
    }
    const show=(amount,max)=>amount>0?Math.ceil(amount/max*21):0;
    for(let k=0;k<2;k++) {
      let n=show(k?s.meat:s.larvae,k?180:30), row=0, i=0;
      while(n>0) {
        const count=Math.min(n,6-row);
        for(let j=0;j<count;j++,i++) {
          const x=(k?386:94)+(j-(count-1)/2)*10,y=163-row*7;
          if(k)stamp(sprites.meat,x,y,16,16,i%2);
          else {
            const h=Math.sin(t*2+i)>.7?6:5;
            oval(x,y,5,h+1,'#6b391e');oval(x,y-1,4,h+1,'#e7ad55');
            oval(x,y-2,4,h,'#ffdf91');oval(x-1,y-3,2,h-2,'#fffbcb');
          }
        }
        n-=count;row++;
      }
    }
    stamp(s.chamber||sprites.queen,240,175+Math.sin(t*1.5)*.8,88,68);
    let index=0;
    for(const type of Object.keys(s.units))for(let j=0;j<s.units[type];j++,index++){
      const route=routes[index%routes.length],pos=(t*.084+index*.317+.25)%2;
      const [x,y,dx,dy]=along(route,pos>1?2-pos:pos);
      const w=type==='soldier'?23:18;
      ctx.save();ctx.translate(Math.round(x),Math.round(y+Math.sin(t*18+index)*.7));
      ctx.rotate(Math.atan2(dy,dx));
      stamp(s.castes?.[type]||sprites[type],0,0,w,w*.78,pos>1);
      ctx.restore();
    }
  }
  function territory(canvas,sites) {
    use(canvas);seed=84;
    box(0,0,480,270,'#203e38');
    for(let i=0;i<1500;i++) {
      const x=int(480),y=int(270);
      oval(x,y,int(29),int(14),pick(['#42633d','#506839','#63723c','#355438']));
    }
    for(let y=0;y<270;y++) {
      const x=136+Math.sin(y/28)*31+y*.15;
      box(x-15,y,31,1,'#253a34');box(x-11,y,23,1,'#35767b');
      box(x-8+int(14),y,1+int(4),1,'#5da19a');
    }
    for(let i=0;i<500;i++){
      const x=int(480),y=int(270);
      if(Math.abs(x-136-Math.sin(y/28)*31-y*.15)<22)continue;
      box(x,y,2,5,'#352727');
      for(let j=0;j<9;j++)box(x-j*.52,y-8+j,j+1,2,j<3?'#719444':j<7?'#28563d':'#163b33');
    }
    for(let i=1;i<sites.length;i++) {
      const a=sites[i],b=sites[a.from];
      for(let j=0;j<20;j++) {
        const f=j/20;
        dot((b.x+(a.x-b.x)*f)*4.8+Math.sin(f*6.28)*6,(b.y+(a.y-b.y)*f)*2.7,a.owned?'#ffcf64':'#ffe5b9',2);
      }
    }
    box(0,0,480,270,'#1017284d');
  }
  return {paint,winter,landscape,animate,territory};
})();
