const {Game,roster,army,chain,traits,unitName}=Broodfall;
const $=id=>document.getElementById(id);
const all=selector=>document.querySelectorAll(selector);
const modal=$('modal');
const groups={Brood:['drone','hatchery',...chain],Guard:army,Field:['scout','messenger']};
const paths={
  nest:'M2 19h20M3 19Q7 6 12 6t9 13M9 19v-3a3 3 0 0 1 6 0v3M12 6V2h5l-1 2 1 2h-5',
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',
  flag:'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
  dna:'M4 3c0 12 16 6 16 18M20 3c0 12-16 6-16 18M5 6h14M8 9h8M8 15h8M5 18h14',
  book:'M12 6c-3-2-6-3-10-2v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15',
  mute:'M11 4 5 9H2v6h3l6 5zM16 9l6 6M22 9l-6 6',
  sound:'M11 4 5 9H2v6h3l6 5zM15 9q3 3 0 6M18 5q7 7 0 14',
  gear:'M10 2h4l.7 2.5 2 .8L19 4l2 3-1.3 2.2.8 2L23 12l-1 4-2.6.3-1.3 1.7.4 2.5-3.5 1.4-1.7-2H11l-2 2-3.5-1.6.4-2.5-1.3-1.7L2 16l-1-4 2.5-.8.8-2L3 7l2-3 2.3 1.3 2-.8zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  pause:'M6 4h3v16H6zM15 4h3v16h-3z',
  expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  egg:'M19.5 14c0 5-3 7.5-7.5 7.5S4.5 19 4.5 14 9 2 12 2s7.5 7 7.5 12ZM8 14l2 1 2-4 2 2 2-2',
  scroll:'M6 3h13a2 2 0 0 1 2 2v3h-4M6 17V5a2 2 0 0 1 2-2M2 17h11v2a2 2 0 0 0 4 0V5a2 2 0 0 1 2-2M2 17v2a2 2 0 0 0 2 2h11M9 8h5M9 12h5',
  right:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',close:'M5 5l14 14M19 5 5 19',
  leaf:'M4 20 15 9M5 18C-1 5 12 6 20 3c1 13-4 19-15 15Z',
  snow:'M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3 7l18 10M3 10l4-1-1-4M18 19l-1-4 4-1M3 17 21 7M3 14l4 1-1 4M18 5l-1 4 4 1',
  crown:'M3 6l5 5 4-7 4 7 5-5-2 12H5zM6 21h12',
  heart:'M12 21 3 12C-2 5 7 0 12 6c5-6 14-1 9 6z',
  smile:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 5 8 0M8 9h.5M15 9h.5',
  population:'M8 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8M1 20q0-6 7-6t7 6M15 4q7 3 1 8M18 14q5 1 5 6',
  up:'M3 10 12 3l9 7v4l-9-7-9 7zM3 18l9-7 9 7v4l-9-7-9 7z',
  shield:'M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6zM8 12l3 3 5-6',
  cycle:'M4 11a8 8 0 0 1 14-4l2 2m0-5v5h-5M20 13a8 8 0 0 1-14 4l-2-2m0 5v-5h5',
  unknown:'M8 8a4 4 0 1 1 6 3.5q-2 1-2 3M12 18v.5'
};
function svg(k){
  return `<svg viewBox="0 0 24 24" stroke-width="1.8" fill="${k==='pause'?'currentColor':'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
}
const icon=k=>`<i class="${k}">${svg(k)}</i>`;
const art=k=>`<canvas data-${roster[k]?'caste':'art'}="${k}" aria-hidden="true"></canvas>`;
const entry=e=>`<div class="entry"><time>Day ${e.day}</time>${icon(e.icon)}<span>${e.text}</span></div>`;
const primary=(label,action)=>`<button class="primary" data-action="${action}">${label}</button>`;
const choice=(label,note,action,block='',pic='')=>`<button class="choice" data-action="${action}" ${block?'disabled':''}>${pic?art(pic):''}<span><b>${label}</b><small>${note}</small>${block?`<em>${block}</em>`:''}</span></button>`;
function paint(root){Art.paint(root);Castes.paint(root);}
function text(id,value){$(id).textContent=value;}
const num=n=>Math.floor(n).toLocaleString('en-US');
const rate=n=>`${n>=0?'+':''}${n.toFixed(2)}/s`;
let game=new Game(),speed=0,batch='1',group='Brood',page=0,view='nest';
let timer,audio,sound=false,motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveKey='broodfall-wild-seasons-v2';
let saved=true;
try{
  const data=JSON.parse(localStorage.getItem(saveKey));
  if(data){game=new Game(data.state);sound=data.sound;motion=data.motion;}
}catch{saved=false;}
function save(){
  try{localStorage.setItem(saveKey,JSON.stringify({state:game.s,motion,sound}));saved=true;}
  catch{saved=false;}
}
function chime(hz=620){
  if(!sound||!window.AudioContext)return;
  audio??=new AudioContext();
  const osc=audio.createOscillator(),vol=audio.createGain();
  osc.frequency.value=hz;
  vol.gain.setValueAtTime(.05,audio.currentTime);
  vol.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.32);
  osc.connect(vol).connect(audio.destination);osc.start();osc.stop(audio.currentTime+.33);
}
function soundButton(){
  const b=document.querySelector('[data-action="sound"]');
  b.innerHTML=icon(sound?'sound':'mute');b.setAttribute('aria-pressed',sound);
}
function notify(message){
  clearTimeout(timer);text('notice',message);$('notice').classList.add('show');
  timer=setTimeout(()=>$('notice').classList.remove('show'),3600);
}
function select(selector,key,value){
  all(selector).forEach(b=>{
    const on=b.dataset[key]===String(value);
    b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);
  });
}
function setSpeed(n){
  speed=n;if(n)game.s.started=true;
  select('[data-speed]','speed',n);
}
function begin(){
  if(!game.s.started)setSpeed(1);
  else if(!speed)notify('Paused · Select a speed to resume.');
}

function hatchery(){
  select('[data-group]','group',group);
  select('[data-batch]','batch',batch);
  const keys=groups[group],pages=Math.ceil(keys.length/4);
  const shown=keys.slice(page*4,page*4+4);
  $('units').innerHTML=shown.map(k=>{
    const u=roster[k];
    return `<div class="unit">
      <button class="species" data-action="unit:${k}" aria-label="${u.name} details">${art(k)}
        <span class="description"><span class="speciesName">${u.name} <b id="n-${k}"></b></span>
        <span class="job" id="job-${k}"></span>
        <span class="cost">${art('larva')}<span id="l-${k}"></span>${art('meat')}<span id="m-${k}"></span>
          ${u.child?`${art(u.child)}<span id="c-${k}"></span>`:''}</span></span>
      </button>
      <button class="primary" data-hatch="${k}"></button>
    </div>`;
  }).join('')+(group==='Field'?`<div class="fieldActions">${primary('Send expedition','party:-1')}<button class="link" data-action="journal">Scout journal ${icon('right')}</button></div>`:'');
  $('pages').innerHTML=pages<2?'':`<button data-page="-1" aria-label="Previous units" ${!page?'disabled':''}>${icon('left')}</button>
    <span>${page+1} / ${pages}</span><button data-page="1" aria-label="More units" ${page===pages-1?'disabled':''}>${icon('right')}</button>`;
  $('detail').dataset.action={Brood:'lineage',Guard:'training',Field:'journal'}[group];
  paint($('units'));refreshUnits();
}
function refreshUnits(){
  const s=game.s;
  all('[data-hatch]').forEach(b=>{
    const k=b.dataset.hatch,u=roster[k],n=batch==='max'?Math.max(1,game.max(k)):+batch;
    const reason=game.block(k,n),locked=s.drill<u.rank;
    text('n-'+k,num(s.units[k]));
    text('l-'+k,n*u.larvae);text('m-'+k,num(n*u.cost));
    if(u.child)text('c-'+k,`${n*u.need} ${unitName(u.child,n*u.need)}`);
    const job=u.post?`${u.post} guard · ${u.field} field`:u.child?`+${game.output(k)} ${unitName(u.child,game.output(k))} / ${u.seconds}s`:k==='drone'?`${game.output(k)} meat/s per drone`:k==='hatchery'?`${game.output(k)} larvae/s each`:u.job;
    text('job-'+k,locked?`Unlocks at ${u.rank} training`:job);
    const verb=['hatchery','nest','hive'].includes(k)?'Build':'Hatch';
    const yieldCount=(batch==='max'?game.max(k):n)*game.hatchYield(k);
    b.textContent=locked?'Locked':batch==='max'||yieldCount>1?`${verb} ${yieldCount}`:verb;
    b.classList.toggle('blocked',!!reason);
    b.title=reason||`${verb} ${yieldCount} ${unitName(k,yieldCount)}`;
    b.setAttribute('aria-label',`${verb} ${u.name}${reason?': '+reason:''}`);
  });
  text('detail',group==='Brood'?'Production chain ›':group==='Guard'?`Training ${Math.floor(s.drill)} / 100 ›`:`${game.home('scout')} scouts ready ›`);
  document.querySelector('[data-action="auto"]').classList.toggle('enabled',Object.values(s.weights).some(Boolean));
}

function switchView(v){
  if(view!==v)setDrawer('close');
  view=v;
  document.body.dataset.screen=v;
  all('nav [data-view]').forEach(b=>{
    const on=b.dataset.view===view;
    b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on);
  });
  $('nest').hidden=v!=='nest';$('other').hidden=v==='nest';
  if(v==='nest')return;
  const s=game.s,sites=s.world.sites;
  if(v==='territory'){
    // Never pass a secret site or destination to the renderer.
    const visible=sites.map((a,i)=>({...a,index:i,y:18+a.y*.64})).filter(a=>a.known||a.missing);
    $('other').innerHTML=`<div class="map"><canvas width="480" height="270" id="mapCanvas"></canvas>`+
      visible.map(a=>`<button class="node ${a.owned?'owned':a.allied?'ally':''}" data-action="site:${a.index}" style="top:${a.y}%;left:${a.x}%">
        ${icon(a.missing?'unknown':a.owned?'nest':a.ruler?'flag':'leaf')}<span>${a.missing?'Lost trail':a.name}</span></button>`).join('')+
      `</div><button class="brass" data-action="journal" id="trips"></button>`;
    Art.territory($('mapCanvas'),visible);drawFrontier(visible);refreshTrips();return;
  }
  Realms.open(v);
}
// Draw borders only around explored claims, never around unrevealed destinations.
function drawFrontier(sites){
  const ctx=$('mapCanvas').getContext('2d');
  const mist=ctx.createRadialGradient(240,135,42,240,135,247);
  mist.addColorStop(0,'#d2c87a10');mist.addColorStop(1,'#0c182bb8');
  ctx.fillStyle=mist;ctx.fillRect(0,0,480,270);
  for(const a of sites){
    if(a.missing)continue;
    const hue=a.owned?'#ffcf68':a.allied?'#8ad99b':a.ruler?'#f97c62':'#a4c6c3';
    ctx.fillStyle=hue+'24';ctx.strokeStyle=hue+'cf';ctx.lineWidth=.85;
    ctx.beginPath();
    for(let j=0;j<90;j++){
      const angle=j*Math.PI/45;
      const r=1+.08*Math.cos(5*angle+a.index)+.05*Math.sin(9*angle)+.035*Math.cos(22*angle);
      ctx.lineTo(a.x*4.8+49*r*Math.cos(angle),a.y*2.7+26*r*Math.sin(angle));
    }
    ctx.closePath();ctx.fill();ctx.stroke();
  }
}
function refreshTrips(){
  const {missions}=game.s.world;
  text('trips',missions.length?`${missions.length} away · Next return in ${Math.min(...missions.map(m=>m.until))-game.s.time}s ›`:`${game.home('scout')} ready · Scout journal ›`);
}
const base=Art.landscape(),castes={};
$('nest').style.setProperty('--forest',`url("${base.toDataURL()}")`);
const sprites=document.createElement('div');
sprites.innerHTML=Object.keys(roster).map(art).join('');Castes.paint(sprites);
for(const el of sprites.children)castes[el.dataset.caste]=el;
function scene(t){
  const s=game.s,u=s.units;
  const units={drone:Math.min(10,Math.ceil(Math.sqrt(u.drone)))};
  for(const k of [...army,'scout','messenger'])if(game.home(k))units[k]=Math.min(2,game.home(k));
  const chamber=castes[u.hiveQueen?'hiveQueen':u.highQueen?'highQueen':u.queen?'queen':u.hive?'hive':u.nest?'nest':'hatchery'];
  Art.animate($('habitat'),base,{units,castes,chamber,
    meat:Math.min(180,s.meat/game.meatMax*180),larvae:Math.min(30,s.larvae/game.larvaMax*30)},t);
}
function refresh(){
  const s=game.s,w=game.weather;
  text('meat',num(s.meat));text('meatMax',`/ ${num(game.meatMax)}`);
  text('larvae',num(s.larvae));text('larvaeMax',`/ ${game.larvaMax}`);
  text('meatRate',rate(game.meatRate));text('larvaeRate',rate(game.larvaRate));
  $('meatRate').classList.toggle('bad',game.meatRate<0);
  $('larvaeRate').classList.toggle('bad',game.spoiled||w.larvae<1);
  text('pop',num(game.pop));text('land',game.land);
  $('dayProgress').style.width=`${(s.time%60+1)/60*100}%`;
  text('hp',`${Math.ceil(s.hp)}%`);$('hpBar').style.width=s.hp+'%';
  $('hpBar').style.background=s.hp<40?'#f16c53':'';
  text('morale',s.morale+'%');text('guard',`${game.defense} / ${game.demand}`);
  $('guard').classList.toggle('bad',game.defense<game.demand);
  $('morale').classList.toggle('bad',s.morale<65);
  refreshHud();refreshUnits();
  if(view==='territory')refreshTrips();
  if(view==='mutations'||view==='diplomacy')Realms.refresh();
}
function restart(){
  modal.close();game=new Game();setSpeed(0);group='Brood';page=0;batch='1';
  bank=0;setDrawer('close');switchView('nest');hatchery();
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b){if(event.target.closest('#world'))setDrawer('close');return;}
  if(b.disabled)return;
  const d=b.dataset;
  if(d.drawer)setDrawer(document.body.dataset.drawer===d.drawer?'close':d.drawer);
  if(d.track){track=d.track;research();}
  if(d.buy)purchase(d.buy);
  if(d.view)switchView(d.view);
  if(d.info)panel(d.info);
  if(d.action)panel(d.action);
  if(d.speed)setSpeed(d.speed==='0'&&!speed?1:+d.speed);
  if(d.batch){batch=d.batch;hatchery();}
  if(d.group){group=d.group;page=0;hatchery();}
  if(d.page){page+=Number(d.page);hatchery();}
  if(d.hatch){
    const k=d.hatch,n=batch==='max'?Math.max(1,game.max(k)):+batch;
    const reason=game.block(k,n);
    if(reason)notify(reason);
    else if(game.hatch(k,n)){
      chime();begin();
      if(game.meatRate<0)notify('Food deficit · Grow your workforce or pause automatic hatching.');
    }
  }
  refresh();save();
});
modal.addEventListener('cancel',e=>{if(game.paused)e.preventDefault();});
modal.addEventListener('click',e=>{
  if(e.target!==modal||game.paused)return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
});
document.addEventListener('keydown',ev=>{
  if(modal.open)return;
  if(ev.key==='Escape')setDrawer('close');
  if(ev.repeat||ev.altKey||ev.ctrlKey||ev.metaKey)return;
  if(ev.code==='Space'){ev.preventDefault();setSpeed(speed?0:1);}
  const id={KeyH:'hatchery',KeyU:'research'}[ev.code];
  if(id)setDrawer(document.body.dataset.drawer===id?'close':id);
});
let last=performance.now(),drawn=0,animTime=0,bank=0;
function frame(now){
  const dt=Math.max(0,Math.min(1,(now-last)/1000));last=now;
  if(!document.hidden&&!modal.open){
    if(motion&&(speed||!game.s.started))animTime+=dt*Math.sqrt(speed||1);
    bank+=dt*speed;
    if(bank>=1){
      const before=game.s.world.missions.length,w=game.weather;
      game.tick(Math.floor(bank));bank%=1;
      if(before!==game.s.world.missions.length){
        if(view!=='nest')switchView(view);
        notify(game.s.log.at(-1).text);
      }
      if(!w.active&&game.weather.active){
        chime(240);notify(`${game.weather.title} · Open the season panel to respond.`);
        if(speed>1)setSpeed(1);
      }
      refresh();
      if(game.paused){save();interrupt();}
    }
  }
  if(view==='nest'&&now-drawn>=65){scene(animTime);drawn=now;}
  requestAnimationFrame(frame);
}
all('[data-icon]').forEach(el=>el.innerHTML=svg(el.dataset.icon));
paint(document);soundButton();setSpeed(0);hatchery();switchView('nest');refresh();interrupt();
requestAnimationFrame(frame);
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{last=performance.now();save();});
setInterval(save,2500);
