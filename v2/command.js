// The overlaid command panels stay live. Only the existing decision dialogs pause time.
const tracks={
  Economy:['drone','hatchery','expansion'],
  Producers:['queen','nest','highQueen','hive','hiveQueen'],
  Twins:['twinDrone','twinSwarmling']
};
let track='Economy',outlinerKey='',lastAnnouncement=null;
function setDrawer(id){
  const open=id==='research'||id==='hatchery';
  document.body.dataset.drawer=open?id:'';
  for(const key of ['research','hatchery']){
    $(key).hidden=key!==id;
    document.querySelector(`#commands [data-drawer="${key}"]`).setAttribute('aria-expanded',key===id);
  }
  if(id==='research')research();
  if(id==='hatchery')hatchery();
}
function openResearch(k){
  track=Object.keys(tracks).find(t=>tracks[t].includes(k))||'Economy';
  setDrawer('research');
  if(k){
    const el=$('study-'+k);
    el.classList.add('marked');
    el.scrollIntoView({block:'nearest'});
  }
}
function resource(k,n){
  return roster[k]?unitName(k,n):k;
}
function upgradeRow(item){
  const {id,unit,name,level,max,current,next,cost}=item;
  const complete=level===max;
  const price=Object.entries(cost).map(([k,v])=>
    `<span>${art(k==='larvae'?'larva':k)}${num(v)} ${resource(k,v)}</span>`).join('');
  return `<article id="study-${id}" class="study">
    <div class="studyTitle">${art(unit)}<div><h3>${name}</h3>
    <span>${current}${complete?'':` <b>→ ${next}</b>`}</span></div><small>${complete?'Max':`Lv ${level}/${max}`}</small></div>
    ${complete?'':`<div class="price">${price}</div>
      <div class="buyLine"><div class="funding"><div class="meter"><span id="bar-${id}"></span></div>
      <small id="need-${id}"></small></div><button class="primary" data-buy="${id}" aria-label="Upgrade ${name} to level ${level+1}">Buy ${['I','II','III'][level]}</button></div>`}
    </article>`;
}
function research(){
  select('[data-track]','track',track);
  const items=game.upgrades.filter(u=>tracks[track].includes(u.id));
  $('researchRows').innerHTML=(track==='Twins'?'<p>One paid order hatches a pair. Natural births are unchanged.</p>':'')+
    items.map(upgradeRow).join('');
  $('researchRows').scrollTop=0;
  paint($('researchRows'));
  refreshResearch();
}
function refreshResearch(){
  const items=game.upgrades;
  const ready=items.filter(a=>!a.block);
  text('ready',ready.length);
  $('ready').hidden=!ready.length;
  if($('research').hidden)return;
  all('[data-track]').forEach(b=>b.classList.toggle('available',ready.some(a=>tracks[b.dataset.track].includes(a.id))));
  for(const {id,progress,eta,block} of items){
    const row=$('study-'+id),btn=row?.querySelector('button');
    if(!btn)continue;
    btn.disabled=!!block;
    const pct=Math.floor(progress*100);
    $('bar-'+id).style.width=pct+'%';
    const wait=eta>0?` · ~${Math.floor(eta/60)}:${String(eta%60).padStart(2,'0')}`:'';
    text('need-'+id,block?`${pct}%${wait} · ${block}`:'100% · Ready');
    row.classList.toggle('funded',!block);
  }
}
function purchase(id){
  if(!game.upgrade(id))return;
  const next=game.quote(id);
  const row=$('study-'+id);
  const pos=$('researchRows').scrollTop;
  row.outerHTML=upgradeRow(next);
  paint($('study-'+id));
  $('researchRows').scrollTop=pos;
  chime(880);begin();
}
function sumRows(rows,key='total'){return rows.reduce((n,a)=>n+a[key],0);}
function renderCensus(){
  const census=game.census;
  const troops=census.filter(a=>a.group==='Soldiers');
  const signature=census.map(a=>`${a.total}:${a.away}`).join(',');
  if(signature===outlinerKey)return;
  outlinerKey=signature;
  text('countTotal',num(game.pop));
  const row=(item,sub=false)=>`<button class="tally${sub?' sub':''}" data-action="unit:${item.key}">
    ${art(item.key)}<span>${unitName(item.key,2)}</span>${item.away?`<small>${item.away} away</small>`:''}<b>${num(item.total)}</b></button>`;
  const brood=census.filter(a=>a.group==='Brood'&&(a.total||a.key==='drone'));
  const field=census.filter(a=>a.group==='Field'&&a.total);
  $('counts').innerHTML=brood.map(a=>row(a)).join('')+
    `<button class="tally soldiers" data-action="census">${icon('shield')}<span>Soldiers</span><b>${num(sumRows(troops))}</b></button>`+
    troops.filter(a=>a.total).map(a=>row(a,true)).join('')+
    field.map(a=>row(a)).join('')+
    '<button class="rosterLink" data-action="census">Full roster '+icon('right')+'</button>';
  paint($('counts'));
}
function censusDialog(){
  const rows=game.census;
  let html=`<p><b>${num(game.pop)} inhabitants</b> · ${num(sumRows(rows,'away'))} away. Buildings don’t count toward population.</p>
    <div class="roll headings"><span>Unit</span><span>Home</span><span>Away</span><span>Total</span></div>`;
  for(const name of ['Brood','Soldiers','Field','Structures']){
    const subset=rows.filter(a=>a.group===name);
    html+=`<div class="roll subtotal"><span>${name}</span><b>${num(sumRows(subset,'home'))}</b><b>${num(sumRows(subset,'away'))}</b><b>${num(sumRows(subset))}</b></div>`;
    html+=subset.map(a=>`<button class="roll ${a.total?'':'zero'}" data-action="unit:${a.key}">
      <span>${art(a.key)}${roster[a.key].name}</span><span>${num(a.home)}</span><span>${num(a.away)}</span><b>${num(a.total)}</b></button>`).join('');
  }
  show('Colony roster',html);
}
function refreshHud(){
  const s=game.s,w=game.weather;
  document.body.dataset.season=w.season;
  document.body.classList.toggle('crisis',w.active);
  text('day',`${w.season} · Day ${s.day}`);
  $('moodBar').style.width=s.morale+'%';
  $('guardBar').style.width=Math.min(100,game.defense/game.demand*100)+'%';
  const message=w.active?`${w.title}${w.contained?` · ${w.contained}s`:' · Respond'}`:game.spoiled?'Stale stores':game.meatRate<0?'Food deficit':game.defense<game.demand?'Foragers exposed':w.title;
  text('weather',message);
  $('forecast').title=w.text;
  renderCensus();refreshResearch();
  if(lastAnnouncement!==s.log.at(-1)){
    const recent=s.log.slice(-3).reverse();
    $('entries').innerHTML=recent.map(e=>`<span class="flash">${icon(e.icon)}<time>Day ${e.day}</time><span>${e.text}</span></span>`).join('');
    lastAnnouncement=recent[0];
  }
}
