const $=id=>document.getElementById(id);
const all=q=>document.querySelectorAll(q);
const icons={
  nest:'M2 18h20M3 18c2-1 3-11 9-11s7 10 9 11M9 18v-3a3 3 0 0 1 6 0v3M12 7V3h5l-1 1.5L17 6h-5',
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',
  flag:'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
  dna:'M4 3c0 12 16 6 16 18M20 3c0 12-16 6-16 18M5 6h14M8 9h8M8 15h8M5 18h14',
  book:'M12 6c-3-2-6-3-10-2v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15',
  mute:'M11 4 5 9H2v6h3l6 5zM16 9l6 6M22 9l-6 6',
  sound:'M11 4 5 9H2v6h3l6 5zM15 9q3 3 0 6M18 5q7 7 0 14',
  gear:'M10 2h4l.6 2.4 2 .9 2.2-1.1 2.7 3-1.4 2.1.6 2 2 1v3l-2.4.6-1 2 .6 1.9-3 2-2-1.5-2 .4L12 22H9l-.5-2.3-2-.9-2 .6-2-3 1.2-2-.5-2L1.5 11l.6-3 2.3-.4 1.2-1.8L5 4l3-1.6 1.9 1.5zM15.6 12a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 1 1 7.2 0',
  pause:'M6 4h3v16H6zM15 4h3v16h-3z',
  expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  egg:'M19.5 14c0 5-3 7.5-7.5 7.5S4.5 19 4.5 14 9 2 12 2s7.5 7 7.5 12ZM8 14l2 1 2-4 2 2 2-2',
  scroll:'M6 3h13a2 2 0 0 1 2 2v3h-4M6 17V5a2 2 0 0 1 2-2M2 17h11v2a2 2 0 0 0 4 0V5a2 2 0 0 1 2-2M2 17v2a2 2 0 0 0 2 2h11M9 8h5M9 12h5',
  right:'m9 5 7 7-7 7',close:'M5 5l14 14M19 5 5 19',
  leaf:'M4 20 15 9M5 18C-1 5 12 6 20 3c1 13-4 19-15 15Z',
  snow:'M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3 7l18 10M3 10l4-1-1-4M18 19l-1-4 4-1M3 17 21 7M3 14l4 1-1 4M18 5l-1 4 4 1',
  crown:'M3 6l5 5 4-7 4 7 5-5-2 12H5zM6 21h12',
  unknown:'M8 8a4 4 0 1 1 6 3.5q-2 1-2 3M12 18v.5'
};
const svg=k=>`<svg viewBox="0 0 24 24" fill="${k==='pause'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const icon=k=>`<i class="${k}">${svg(k)}</i>`;
const art=k=>`<canvas data-art="${k}" aria-hidden="true"></canvas>`;
const primary=(label,action)=>`<button class="primary" data-action="${action}">${label}</button>`;
const choice=(label,note,action,block='',pic='')=>`<button class="choice" data-action="${action}" ${block?'disabled':''}>${pic?art(pic):''}<span><b>${label}</b><small>${note}</small>${block?`<em>${block}</em>`:''}</span></button>`;
const entry=e=>`<div class="entry"><time>Day ${e.day}</time>${icon(e.icon)}<span>${e.text}</span></div>`;
const modal=$('modal');
const saveKey='broodfall-spike-v1';
let audio,game=new Colony(),speed=0,batch='1',view='nest',sound=false;
let motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let animTime=0,lastLog,lastFrame=0,lastTick=0,toastTimer;
try{
  const data=JSON.parse(localStorage.getItem(saveKey));
  if(data){game=new Colony(data.state);motion=data.motion;sound=data.sound;}
}catch{/* Private browsing can deny storage; an in-memory run still works. */}
function save(){
  try{localStorage.setItem(saveKey,JSON.stringify({state:game.s,motion,sound}));}catch{}
}
function chime(kind='tap'){
  if(!sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume();
  const tones=kind==='event'?[440,330,277]:kind==='hatch'?[520,780]:[600];
  tones.forEach((pitch,i)=>{
    const osc=audio.createOscillator(),vol=audio.createGain(),t=audio.currentTime+i*.09;
    osc.frequency.value=pitch;osc.type='sine';
    vol.gain.setValueAtTime(.055,t);vol.gain.exponentialRampToValueAtTime(.0001,t+.27);
    osc.connect(vol).connect(audio.destination);osc.start(t);osc.stop(t+.28);
  });
}
function notify(text){
  $('notice').textContent=text;$('notice').classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('notice').classList.remove('show'),2700);
}
function setSpeed(n){
  speed=n;
  if(n)game.s.started=true;
  all('[data-speed]').forEach(b=>{
    const selected=+b.dataset.speed===speed;
    b.classList.toggle('active',selected);b.setAttribute('aria-pressed',selected);
  });
}
function begin(){
  if(!game.s.started)setSpeed(1);
  else if(!speed)notify('Paused. Select a speed or press Space to resume.');
}
function fillUnits(){
  $('units').innerHTML=Object.entries(UNITS).map(([k,u])=>
    `<div class="unit">${art(k)}<div><h3>${u.name} <b id="${k}"></b></h3><p>${u.job}</p>
      <div class="cost">${art('larva')}<span id="${k}-n"></span>${art('meat')}<span id="${k}-cost"></span></div></div>
      <button data-hatch="${k}" class="primary" aria-label="Hatch ${k}">Hatch</button></div>`).join('');
}
function update(){
  const s=game.s;
  const text=(id,val)=>{const el=$(id);if(el.textContent!==String(val))el.textContent=val;};
  text('day',`Day ${s.day}`);
  $('dayProgress').style.width=`${s.end?100:Math.max(4,s.elapsed%DAY/DAY*100)}%`;
  text('meat',Math.floor(s.meat));text('meatMax','/ 180');
  text('larvae',Math.floor(s.larvae));text('larvaeMax','/ 30');
  text('meatRate',`${game.meatRate>=0?'+':''}${game.meatRate.toFixed(1)}/s`);
  $('meatRate').classList.toggle('bad',game.meatRate<0);
  text('larvaeRate',`+${game.larvaRate.toFixed(1)}/s`);
  text('pop',game.pop);text('popMax',`/ ${game.cap}`);text('land',game.land);
  $('hpBar').style.width=s.hp+'%';text('hp',`${Math.ceil(s.hp)}/100`);
  $('hpBar').style.background=s.hp<40?'#ff6958':'';
  text('countdown',`In ${10-s.day} day${s.day===9?'':'s'}`);
  text('goal',`${Math.floor(s.meat)} / 120 meat   ·   ${game.land+game.allies} / 3 shelters`);
  all('[data-hatch]').forEach(b=>{
    const k=b.dataset.hatch,max=game.maxHatch(k),n=batch==='max'?Math.max(1,max):+batch;
    text(k,s.units[k]);text(k+'-n',n*UNITS[k].larvae);text(k+'-cost',n*UNITS[k].cost);
    b.disabled=max<n;
    b.title=game.pop+n>game.cap?'Claim territory for more space':s.larvae<n*UNITS[k].larvae?'Need more larvae':max<n?'Need more meat':`Hatch ${n} ${k}${n>1?'s':''}`;
  });
  if(lastLog!==s.log.at(-1)){
    lastLog=s.log.at(-1);$('entries').innerHTML=s.log.slice(-3).map(entry).join('');
  }
  if(view==='territory'){
    text('mapNote',`${game.scouts} free scout${game.scouts===1?'':'s'} · ${!s.units.scout?'Hatch a scout first':'Choose a trail'}`);
    s.missions.forEach(m=>text('site-'+m.i,`Back in ${Math.max(0,Math.ceil(m.until-s.elapsed))}s`));
  }
}
function switchView(v){
  view=v;
  all('nav [data-view]').forEach(b=>{
    b.classList.toggle('selected',b.dataset.view===view);
    b.setAttribute('aria-pressed',b.dataset.view===view);
  });
  $('nest').hidden=v!=='nest';$('other').hidden=v==='nest';
  if(v==='nest')return;
  const s=game.s;
  let html='';
  if(v==='territory'){
    $('other').innerHTML=`<div class="map"><canvas width="480" height="270" id="mapCanvas"></canvas>`+
      s.sites.map((a,i)=>`<button class="node ${a.owned?'owned':a.allied?'ally':''}" data-site="${i}" style="top:${a.y}%;left:${a.x}%">${icon(a.owned?'nest':a.ruler?'flag':a.known?'leaf':'unknown')}<span id="site-${i}">${a.known?a.name:a.ruler?'Rival nest':'Unexplored'}</span></button>`).join('')+
      `<div id="mapNote"></div></div>`;
    Art.territory($('mapCanvas'),s.sites);update();return;
  }
  if(v==='diplomacy'){
    html=`<h2 class="viewTitle">${icon('flag')}Diplomacy</h2><p>Explore the flagged nests in Territory to meet their queens. Each ally provides a winter shelter, +0.5 meat/s and ${game.has('scent')?6:3} defense.</p>`;
    s.sites.forEach((a,i)=>{
      if(a.ruler)html+=choice(a.known?a.ruler:'Unknown ruler',`${a.name} · ${!a.known?'Send a scout':relation(a)}`,`site:${i}`,'',i===2?'soldier':'messenger');
    });
  } else {
    html=`<h2 class="viewTitle">${icon('dna')}Mutations</h2><p>On days 3 and 6, choose one of three random adaptations. The brood keeps these traits for this run.</p>`;
    for(const t of s.traits){
      const [name,desc,pic]=TRAITS[t];
      html+=`<div class="line">${art(pic)}<span><b>${name}</b><small>${desc}</small></span></div>`;
    }
    if(!s.traits.length)html+=`<div class="line">${art('larva')}<span><b>No mutations yet</b><small>The first new generation matures on day 3.</small></span></div>`;
  }
  $('other').innerHTML=`<div class="view">${html}${primary('Open territory','territory')}</div>`;
  Art.paint($('other'));
}
function relation(a){
  if(a.owned)return 'Conquered';
  if(a.allied)return 'Allied';
  return `${a.bond<0?'Hostile':'Independent'} · ${a.bond}/2 trust`;
}
function show(title,content,pic='',locked=false){
  modal.innerHTML=(locked?'':`<button data-action="close" aria-label="Close" class="close">${icon('close')}</button>`)+
    `${pic?art(pic):''}<h2 id="heading">${title}</h2>${content}`;
  Art.paint(modal);
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function site(i){
  const s=game.s,a=s.sites[i],m=game.mission(i);
  if(!i)return info('queen');
  const text=m?`The scout is away. ${Math.ceil(m.until-s.elapsed)} seconds remaining. Close this panel to continue.`:
    !a.known?`An unmapped path leads to ${a.ruler?'another colony':'new foraging ground'}. Scouts can be reused after each trip.`:
    a.ruler?`${a.ruler} · ${relation(a)}${a.owned?'':`<br>“${a.story}”`}`:
    a.owned?'Your outpost shelters the colony and supports a larger brood.':'The land is clear. Claim it to grow the colony or send a scout for supplies.';
  let body=`<p>${text}</p>`;
  game.actions(i).forEach((item,j)=>{body+=choice(item.label,item.note,`act:${i}:${j}`,item.block);});
  if(!m&&!a.known&&game.scouts<1)body+=primary('Back to hatchery','nest');
  if(a.known&&a.ruler&&!a.owned&&!s.units.messenger)body+=primary('Back to hatchery','nest');
  show(a.known?a.name:a.ruler?'Rival nest':'Unexplored trail',body,a.ruler?'messenger':'land');
}
function winterText(){
  return `<p>At the start of <b>day 10</b>, keep the queen alive and meet both requirements:</p>
    <p><b>${Math.floor(game.s.meat)} / 120 meat</b> in storage.<br><b>${game.land+game.allies} / 3 shelters</b> from territory and allies.</p>
    <p>The Hollow counts as one. Send scouts to explore the map, then establish outposts, capture rival nests or befriend their rulers. Missing either goal ends the run.</p>`;
}
function danger(){
  const r=game.threat;
  return `<p><b>Defense: ${game.defense}</b> from soldiers and allies. ${r?`Next raid: <b>day ${r.day}</b>, strength ${r.power}.`:'No more raids before the frost.'} Each missing point costs the queen 10 health unless you sacrifice 65 meat.</p>`;
}
function info(kind){
  const s=game.s;
  if(kind==='meat')show('Meat storage',`<p><b>${Math.floor(s.meat)} / 180 meat</b></p><p>Drones and allies gather ${game.income.toFixed(1)}/s. The queen consumes 0.9/s and each unit eats 0.2/s, for ${game.upkeep.toFixed(1)}/s total.</p><p>A hungry queen loses 4 health per second. Hatch drones or send scouts to scavenge.</p>`,'meat');
  if(kind==='larvae')show('Nursery',`<p><b>${Math.floor(s.larvae)} / 30 larvae</b></p><p>The queen lays ${game.larvaRate.toFixed(1)} larvae per second. Soldiers and messengers need two larvae. Drones and scouts need one. Claim land to increase production and population space.</p>`,'larva');
  if(kind==='population')show('Population',`<p><b>${game.pop} / ${game.cap} units</b> · Each territory adds 6 spaces. Each drone gathers ${game.has('jaws')?'1.0':'0.7'} meat/s and every unit consumes 0.2/s.</p>${danger()}${primary('Open territory','territory')}`,'population');
  if(kind==='queen')show('Queen’s chamber',`<p><b>${Math.ceil(s.hp)} / 100 health</b> · If the queen dies, the colony is lost. Protect her from raids and keep meat in reserve.</p>${danger()}${choice('Feed royal jelly','Spend 35 meat to restore up to 20 health.','heal',s.hp===100?'Already at full health':s.meat<35?'Need 35 meat':'')}`,'queen');
}
function settings(){
  show('Settings',`<p>Your current colony saves locally when browser storage is available. Time stops while you’re away.</p>
    ${choice(`Sound effects: ${sound?'on':'off'}`,'Toggle hatching and event sounds.','audio')}
    ${choice(`Nest animation: ${motion?'on':'off'}`,'Toggle movement in the nest.','motion')}
    ${choice('Restart run','Abandon this colony and begin again.','confirm')}`);
}
function interrupt(){
  if(game.s.end){
    const e=game.s.end;
    setSpeed(0);
    show(e.won?'The brood endures':'The colony fell',`<p>${e.reason}</p>
      <p>Day ${game.s.day} · ${game.pop} units · ${game.land} territories · ${game.allies} allies</p>
      ${primary('Start a new colony','restart')}`,e.won?'queen':'larva',true);
  } else if(game.s.event){
    const e=game.encounter();
    const r=game.threat;
    const warning=r?.day===game.s.day+1?`<p><b>Raid tomorrow:</b> ${r.power} strength against ${game.defense} defense.</p>`:'';
    show(e.title,`<p>${e.text}</p><p>Day ${game.s.day} · ${Math.floor(game.s.meat)} meat · ${Math.ceil(game.s.hp)} health</p>${warning}`+
      e.choices.map((c,j)=>choice(c.label,c.note,`choose:${j}`,c.block,c.art)).join(''),e.art,true);
  }
}
function soundButton(){
  const b=document.querySelector('[data-action="sound"]');
  b.innerHTML=icon(sound?'sound':'mute');b.title=sound?'Mute':'Enable sound';b.setAttribute('aria-pressed',sound);
}
function action(a){
  const [cmd,i,j]=a.split(':');
  switch(cmd){
    case 'close':modal.close();break;
    case 'guide':show('Field guide',`<p>Hatch a <b>drone</b> for food, then a <b>scout</b> to open new trails in Territory. Hatch a <b>messenger</b> to make allies or raise <b>soldiers</b> for conquest.</p>
      ${winterText()}${danger()}<p>Each day takes 30 seconds at 1×. Your first hatch starts the clock. Space pauses or resumes. Decisions pause time. Click any resource to inspect it.</p>`);break;
    case 'sound':case 'audio':sound=!sound;soundButton();chime();if(cmd==='audio')settings();break;
    case 'settings':settings();break;
    case 'motion':motion=!motion;settings();break;
    case 'confirm':show('Abandon this colony?',`<p>This ends the current run permanently and resets all progress.</p>${primary('Start a new colony','restart')}`);break;
    case 'restart':
      modal.close();game=new Colony();setSpeed(0);selectBatch('1');switchView('nest');$('world').classList.remove('big');break;
    case 'history':show('Colony log',game.s.log.slice().reverse().map(entry).join(''));break;
    case 'winter':show('First frost',winterText()+danger()+primary('Open territory','territory'));break;
    case 'expand':$('world').classList.toggle('big');break;
    case 'heal':game.s.meat-=35;game.s.hp+=20;game.limit();game.log('The queen fed on royal jelly.','crown');modal.close();break;
    case 'nest':case 'territory':modal.close();switchView(cmd);break;
    case 'site':site(+i);break;
    case 'act':if(game.act(+i,+j)){modal.close();begin();switchView(view);chime();}break;
    case 'choose':game.choose(+i);modal.close();switchView(view);interrupt();chime();break;
  }
}
function selectBatch(q){
  batch=q;
  all('[data-batch]').forEach(b=>{
    b.classList.toggle('active',b.dataset.batch===q);b.setAttribute('aria-pressed',b.dataset.batch===q);
  });
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.view)switchView(d.view);
  if(d.info)info(d.info);
  if(d.action)action(d.action);
  if(d.site)site(+d.site);
  if(d.speed)setSpeed(+d.speed===0&&!speed?1:+d.speed);
  if(d.batch)selectBatch(d.batch);
  if(d.hatch){
    const k=d.hatch,n=batch==='max'?game.maxHatch(k):+batch;
    if(game.hatch(k,n)){
      begin();chime('hatch');
      if(game.meatRate<0)notify('Food deficit. Hatch drones or scavenge before the queen starves.');
      else if(game.pop===game.cap)notify('Nest full. Claim territory for more space.');
    }
  }
  update();save();
});
modal.addEventListener('cancel',ev=>{if(game.s.event||game.s.end)ev.preventDefault();});
modal.addEventListener('click',ev=>{
  if(ev.target!==modal||game.s.event||game.s.end)return;
  const rect=modal.getBoundingClientRect();
  if(ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom)modal.close();
});
document.addEventListener('keydown',ev=>{
  if(modal.open)return;
  if(ev.code==='Space'&&!ev.repeat){ev.preventDefault();setSpeed(speed?0:1);}
  if(ev.key==='Escape')$('world').classList.remove('big');
});
const base=Art.landscape();
function frame(now){
  const dt=Math.min(.25,(now-lastTick)/1000);
  lastTick=now;
  if(!document.hidden&&!modal.open){
    if(speed){
      const pending=game.s.missions.length;
      game.tick(dt*speed);
      if(pending!==game.s.missions.length||game.s.event||game.s.end){
        switchView(view);update();save();
        if(game.s.event||game.s.end){interrupt();chime('event');}
      }
    }
    if(motion&&(speed||!game.s.started))animTime+=dt*(speed||1);
  }
  if(now-lastFrame>65){
    lastFrame=now;update();
    if(view==='nest')Art.animate($('habitat'),base,game.s,animTime);
  }
  requestAnimationFrame(frame);
}
all('[data-icon]').forEach(el=>el.innerHTML=svg(el.dataset.icon));
fillUnits();Art.paint();Art.winter($('frost'));soundButton();selectBatch('1');setSpeed(0);
switchView(view);update();interrupt();
requestAnimationFrame(frame);
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{lastTick=performance.now();save();});
setInterval(save,2000);
