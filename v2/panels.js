// Dialogs stop the clock while reading or changing orders. Crises themselves never block hatching.
function show(title,html,pic='',required=false){
  modal.innerHTML=(required?'':`<button class="close" aria-label="Close" data-action="close">${icon('close')}</button>`)+
    `${pic?art(pic):''}<h2 id="heading">${title}</h2>${html}`;
  paint(modal);
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function actions(list,cmd){
  return list.map((a,j)=>choice(a.label,a.note,`${cmd}:${j}`,a.block)).join('');
}
function relation(site){
  return site.owned?'Conquered':site.allied?'Allied':`${site.personality} · Trust ${site.bond}/2`;
}
function interrupt(){
  const s=game.s;
  if(s.lost||s.win){
    setSpeed(0);
    show(s.lost?'The colony fell':`${s.win} achieved`,`
      <p>${s.lost||'Your colony has secured its legacy. Continue into the next season or found a new colony.'}</p>
      <p>Day ${s.day} · ${game.pop} inhabitants · ${game.land} territories · ${game.allies} allies</p>
      ${s.win?primary('Continue playing','continue'):''} ${primary('New colony','restart')}`,s.lost?'larva':'hiveQueen',true);
  }else if(s.draft.length){
    show('A new generation',`<p>Choose a lasting adaptation for this colony.</p>`+
      s.draft.map(k=>choice(traits[k][0],traits[k][1],`evolve:${k}`,'',traits[k][2])).join(''),'larva',true);
  }
}
function trail(i){
  const {sites,missions}=game.s.world,a=sites[i];
  if(!i)return panel('population');
  const m=missions.find(x=>x.i===i);
  const title=a.known?a.name:'Lost trail';
  let body=a.known?`<p>${a.story}</p>`:'<p>Our scout never returned. The old scent marks still point the way. An escort may uncover what happened.</p>';
  if(m)return show(title,`<p>A scout is on the trail. ${m.until-game.s.time} seconds remain.</p>`+primary('Scout journal','journal'));
  if(a.known&&a.ruler)body+=`<p><b>${a.ruler}</b> · ${relation(a)}<br>Ambition: ${a.ambition}.</p>`;
  if(a.owned)body+='<p>This land gives the brood more room, storage and larva production.</p>';
  body+=actions(Trails.actions(game,i),`order:${i}`);
  if(!a.known||!a.ruler||a.owned||a.allied)body+=choice(a.known?'Scavenge':'Retrace the trail','Choose a scout and optional escort.',`party:${i}`,'','scout');
  show(title,body,a.known&&a.ruler?'messenger':'land');
}
function party(i){
  const {scouts,world}=game.s;
  const available=scouts.filter(s=>!world.missions.some(m=>m.scoutId===s.id));
  if(!available.length)return show('No scouts ready',`<p>${scouts.length?'All scouts are away. Wait for their return or hatch another.':'Hatch your first scout in the Field tab.'}</p>`+primary('Field hatchery','field'),'scout');
  if(i===-1&&!world.sites.some((a,j)=>!a.known&&!a.missing&&!world.missions.some(m=>m.i===j)))
    return show('No new trails',`<p>Follow a lost trail, revisit a discovery or wait for a party to return.</p>`+primary('View map','territory'));
  const target=i===-1?'Uncharted ground':world.sites[i].known?world.sites[i].name:'Lost trail';
  const fields=army.filter(k=>game.home(k)>0).map(k=>`<label class="order">
    ${art(k)}<span>${roster[k].name}<small>${game.home(k)} home · ${roster[k].field} field each</small></span>
    <input type="number" data-escort="${k}" value="0" min="0" max="${game.home(k)}"></label>`).join('');
  show(target,`<p>Solo scouts may disappear. Escorts protect them but leave their posts for the trip.</p>
    <label class="order">Scout<select id="scoutId">${available.map(s=>`<option value="${s.id}">${s.name} · ${s.xp} trips</option>`).join('')}</select></label>
    ${fields}<p id="estimate"></p>${primary('Send expedition',`dispatch:${i}`)}`);
  const estimate=()=>{
    const squad=escort();
    const left=army.reduce((n,k)=>n+(game.home(k)-(squad[k]||0))*roster[k].post,0);
    const remaining=Math.floor(left*game.training*(game.has('resin')?1.25:1))+game.allies*12;
    text('estimate',`Field strength ${game.fieldPower(squad)} · Guard left at home ${remaining} / ${game.demand}`);
    $('estimate').classList.toggle('bad',remaining<game.demand);
  };
  all('[data-escort]').forEach(input=>input.oninput=estimate);estimate();
}
function escort(){
  return Object.fromEntries([...all('[data-escort]')].map(el=>[el.dataset.escort,Number(el.value)]));
}
function journal(){
  const s=game.s;
  const entries=s.scouts.map(a=>{
    const m=s.world.missions.find(m=>m.scoutId===a.id);
    const note=m?`Away for ${m.until-s.time}s · ${game.fieldPower(m.party)} escort strength`:'Ready';
    return `<details><summary>${a.name} · ${a.xp} trips · ${note}</summary>
      ${a.history.slice().reverse().map(e=>`<p>${e}</p>`).join('')||'<p>No reports yet.</p>'}</details>`;
  }).join('');
  show('Scout journal',entries||'<p>No living scouts. Hatch one in Field to begin.</p>');
}
function unitInfo(k){
  const u=roster[k],s=game.s;
  let desc=`<p>${u.job} <b>${s.units[k]} owned.</b></p>`;
  if(u.child){
    const cap=Math.ceil(game.range/u.limit);
    desc+=`<p>Uses ${u.need} ${unitName(u.child,u.need)} per promotion. Each ${u.name} produces ${game.quote(k).current} without spending larvae. Natural growth stops at ${cap} in the current habitat.</p>`;
  }
  if(u.post)desc+=`<p>${game.home(k)} on duty. Base power: ${u.post} at home, ${u.field} in the field. Upkeep: ${(.044+u.cost*.00065).toFixed(3)} meat/s each.</p>`;
  if(k==='hatchery')desc+=`<p>Each hatchery adds 280 meat storage, 12 larva spaces and base production of ${game.output(k)} larvae/s. Each territory supports two more hatcheries.</p>`;
  if(k==='drone')desc+=`<p>Gathers ${game.output(k)} meat/s before morale and weather. Above ${game.range} drones the hunting grounds thin out. Older drones die each day in larger colonies.</p>`;
  const related=game.upgrades.filter(item=>item.unit===k);
  show(u.name,desc+choice(`Make ${game.hatchYield(k)} · ${u.cost} meat, ${u.larvae} larvae`,u.child?`Also consumes ${u.need} ${unitName(u.child,u.need)}.`:u.job,`one:${k}`,game.block(k))+
    related.map(a=>choice(`${a.name} · Lv ${a.level}`,`${a.current} → ${a.next}`,`research:${a.id}`)).join('')+
    choice('Set hatch priorities','Configure unattended hatching.','auto'),k);
}
function lineage(){
  const s=game.s;
  show('Production chain',`<p>Promotions consume the tier below. Each producer then creates that tier for free until the habitat fills. Hatcheries supply larvae separately.</p>`+
    primary(s.growth?'Pause natural growth':'Resume natural growth','growth')+
    chain.map(k=>{
      const u=roster[k],full=s.units[u.child]>=Math.ceil(game.range/u.limit);
      const progress=s.units[k]&&s.growth?(full?'Habitat full':`${Math.floor((s.progress[k]||0)*100)}% to next`):'';
      return choice(`${u.name} ×${s.units[k]}`,`${game.quote(k).current} each. ${progress}`,`unit:${k}`,'',k);
    }).join(''));
}
function priorities(){
  const s=game.s;
  show('Auto hatch',`<p>Every three seconds the colony places one affordable order. Twin upgrades give two units per order. Assign weights from 0 to 10: a weight of 2 gets twice the turns of 1. Set 0 to stop. Natural production is separate.</p>
    <label class="order">Keep meat in reserve<select id="reserve">${[0,10,25,50,75].map(n=>`<option value="${n}" ${s.reserve===n?'selected':''}>${n}%</option>`).join('')}</select></label>
    <div id="allocations">${Object.entries(groups).map(([label,keys])=>`<h3>${label}</h3>`+
      keys.map(k=>`<label class="order">${art(k)}<span>${roster[k].name}${game.hatchYield(k)>1?' ×2':''}<small>${roster[k].cost} meat · ${roster[k].larvae} larvae${roster[k].child?` · ${roster[k].need} ${unitName(roster[k].child,roster[k].need)}`:''}</small></span>
      <input type="number" data-weight="${k}" min="0" max="10" step="1" value="${s.weights[k]||0}"></label>`).join('')).join('')}</div>
    <div class="apply">${primary('Apply priorities','apply')}<button class="link" data-action="clear">Clear all</button></div>`);
}
function statusPanel(){
  const w=game.weather;
  const notice=game.spoiled?'Stale meat slows the nursery. Spend meat at the hatchery.':
    game.defense<game.demand?'Your foragers feel exposed. Train more guards or bring an escort home.':'';
  show(w.title,`<p>${w.season} · ${w.text}</p>
    <p>Foraging ${Math.round(w.income*100)}% · Upkeep ${Math.round(w.upkeep*100)}% · Hatching ${Math.round(w.larvae*100)}%</p>
    ${notice?`<p>${notice}</p>`:''}${actions(Seasons.actions(game),'respond')}
    ${choice('Adjust hatch priorities','Redirect meat and larvae while the crisis unfolds.','auto')}
    ${choice(game.s.growth?'Pause natural growth':'Resume natural growth','Only affects the producer chain.','growth')}`);
}
function training(){
  const s=game.s,next=army.find(k=>roster[k].rank>s.drill);
  const cooldown=(s.nextDrill||0)-s.time;
  show('Home guard',`<p><b>${game.defense} defense · ${game.demand} needed for safety</b></p>
    <p>Stationed units train together. Each 20 training increases field and home strength by 6%. Escorts leave their posts. Soldiers never claim land on their own.</p>
    <p>Training ${s.drill.toFixed(1)} / 100 · +${(game.drillRate*60).toFixed(1)} per minute. ${next?`Next: ${roster[next].name} at ${roster[next].rank}.`:'All castes unlocked.'}</p>
    ${choice('Run drills','Spend 60 meat for +5 training. Once per minute.','drill',s.drill>=100?'Fully trained':!game.drillRate?'No guards home':cooldown>0?`Ready in ${cooldown}s`:s.meat<60?'Need 60 meat':'')}
    ${choice('Open guard hatchery','Review all 11 military castes.','guard')}`,'swarmling');
}
function settings(){
  show('Settings',`<p>${saved?'Runs save locally and reload paused.':'Storage unavailable. Keep this tab open to retain your run.'}</p>
    ${choice(`Sound effects: ${sound?'on':'off'}`,'Toggle colony sounds.','audio')}
    ${choice(`Animation: ${motion?'on':'off'}`,'Toggle nest movement.','motion')}
    ${choice('New colony','Start over with a different map.','confirm')}
    <p><a href="v1.html">Play First Frost (V1)</a> · Separate save</p>`);
}
function panel(action){
  const [cmd,i,j]=action.split(':'),s=game.s;
  switch(cmd){
    case 'close':modal.close();break;
    case 'census':censusDialog();break;
    case 'fold':
      $('counts').hidden=!$('counts').hidden;
      $('fold').setAttribute('aria-expanded',!$('counts').hidden);break;
    case 'research':modal.close();openResearch(i);break;
    case 'sound':case 'audio':sound=!sound;soundButton();chime();if(cmd==='audio')settings();break;
    case 'settings':settings();break;
    case 'motion':motion=!motion;settings();break;
    case 'confirm':show('Abandon this colony?',`<p>This permanently replaces your current run.</p>${primary('Start over','restart')}`);break;
    case 'restart':restart();break;
    case 'continue':game.continueRun();modal.close();interrupt();break;
    case 'evolve':game.evolve(i);modal.close();switchView(view);interrupt();break;
    case 'history':show('Colony log',s.log.slice().reverse().map(entry).join(''));break;
    case 'guide':show('Field guide',`<p>Use <b>Hatchery (H)</b> to grow the colony and <b>Upgrades (U)</b> to improve production. These panels stay live. Escape closes them. Click <b>Population</b> to see who is home or away.</p>
      <p>Promote six drones into a queen for a steady supply of free workers. Use <b>Production chain</b> to inspect later tiers.</p>
      <p><b>Field:</b> hatch a scout, then explore. Follow lost scent trails with escorts. Claim discoveries to support more hatcheries.</p>
      <p><b>Guard:</b> train troops for safety. Sending them away may lower morale and food output. Click a unit portrait for details.</p>
      <p>Each day lasts one minute. Space pauses or resumes. Decisions pause time. During a crisis, click the season panel for responses or change hatch priorities.</p>
      ${primary('Paths to victory','goals')}`);break;
    case 'goals':show('Paths to victory',`<p>The colony falls permanently at zero health. A victory lets you continue playing.</p>`+
      Object.entries({Dominion:'Conquer all three rivals and hold six territories.',Federation:'Ally with all three courts.',Evolution:'Raise a Hive Queen and inherit three mutations.',Endurance:'Live through all four seasons.'}).map(([k,v])=>`<p><b>${k}${s.wins.includes(k)?' ✓':''}</b><br>${v}</p>`).join(''),'crown');break;
    case 'meat':show('Meat storage',`<p><b>${num(s.meat)} / ${num(game.meatMax)} meat</b> · ${rate(game.meatRate)}</p>
      <p>Foraging ${game.income.toFixed(2)}/s · Feeding ${game.upkeep.toFixed(2)}/s. Losing your food supply damages the colony.</p>
      <p>Above 85% full, stores spoil after ${game.staleLimit}s without turnover. Stale meat slows larvae by 45% and lowers morale. Hatch a unit or run drills to clear it.</p>
      <p>${game.spoiled?'Stale':`Fresh · ${s.stale}s above threshold`}</p>`+primary('Meat upgrades','research:drone'),'meat');break;
    case 'larvae':show('Nursery',`<p><b>${num(s.larvae)} / ${game.larvaMax} larvae</b> · ${rate(game.larvaRate)}</p>
      <p>${s.units.hatchery} hatcheries · ${game.output('hatchery')} larvae/s each. Land and expansion bonus: +${Math.round(100*game.landBonus)}%. ${game.spoiled?'Stale meat has slowed production.':''}</p>`+primary('Larva upgrades','research:hatchery')+' '+primary('Adjust priorities','auto'),'larva');break;
    case 'population':show('Colony health',`<p><b>${game.pop} inhabitants · ${Math.ceil(s.hp)}% health</b></p>
      <p>Morale ${s.morale}% → ${game.moodTarget}%. Foragers work at ${Math.round(45+.55*s.morale)}% efficiency before weather and crowding.</p>
      <p>Guard ${game.defense} / ${game.demand}. Hunting range supports ${game.range} drones. Unsafe trails, overcrowding, hunger and stale food harm morale.</p>
      <p>Outside crises, health recovers slowly with food and at least 70% morale.</p>`+primary('Inspect guard','training'),'population');break;
    case 'unit':unitInfo(i);break;
    case 'one':if(game.hatch(i)){modal.close();begin();chime();}break;
    case 'lineage':lineage();break;
    case 'growth':s.growth=!s.growth;modal.close();notify(s.growth?'Natural growth resumed.':'Natural growth paused.');break;
    case 'guard':case 'field':
      modal.close();group=cmd==='field'?'Field':'Guard';page=0;batch='1';hatchery();
      setDrawer('hatchery');break;
    case 'training':training();break;
    case 'drill':if(game.train()){modal.close();begin();}break;
    case 'auto':priorities();break;
    case 'clear':all('[data-weight]').forEach(el=>el.value=0);break;
    case 'apply':{
      const inputs=[...all('[data-weight]')];
      if(inputs.some(el=>!el.reportValidity()))return;
      for(const el of inputs)game.allocate(el.dataset.weight,+el.value);
      s.reserve=+$('reserve').value;modal.close();
      if(inputs.some(el=>+el.value))begin();
      break;
    }
    case 'season':statusPanel();break;
    case 'respond':if(Seasons.actions(game)[i]?.run()){modal.close();begin();}break;
    case 'territory':modal.close();switchView('territory');break;
    case 'journal':journal();break;
    case 'site':trail(+i);break;
    case 'party':party(+i);break;
    case 'dispatch':{
      if([...all('[data-escort]')].some(el=>!el.reportValidity()))break;
      const result=Trails.dispatch(game,+i,+$('scoutId').value,escort());
      if(result){text('estimate',result);break;}
      modal.close();switchView('territory');begin();break;
    }
    case 'order':{
      const a=Trails.actions(game,+i)[j];
      if(!a||a.block)break;
      const meat=s.meat;
      a.run();if(s.meat<meat)s.stale=0;
      modal.close();switchView(view);game.check();interrupt();break;
    }
  }
}
