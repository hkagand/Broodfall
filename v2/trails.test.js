const {test}=require('node:test');
const assert=require('node:assert/strict');
const Trails=require('./trails');

function game(){
  const army=['swarmling','stinger','weaver','siphon','locust','roach','matron','centipede','wasp','burrower','titan'];
  const units=Object.fromEntries(army.map(k=>[k,0]));
  Object.assign(units,{swarmling:2,scout:2,messenger:1,drone:12});
  const scouts=['Ash','Pip'].map((name,i)=>({id:i+7,name,xp:0,history:[]}));
  return {
    s:{world:Trails.create(()=>.5),units,scouts,meat:140,time:0,day:1},
    army,meatMax:1000,random:()=>.99,events:[],
    log(text,icon='leaf'){this.events.push({text,icon});},
    home(k){return this.s.units[k]-this.s.world.missions.reduce((n,m)=>n+(m.party[k]||0),0);},
    fieldPower(party){return (party.swarmling||0)*2+(party.titan||0)*40;}
  };
}
function advance(g,seconds){
  while(seconds-->0){
    g.s.time++;
    g.s.day=1+Math.floor(g.s.time/60);
    Trails.step(g);
  }
}
function action(g,i,pattern){
  const a=Trails.actions(g,i).find(a=>pattern.test(a.label));
  assert.ok(a,`Expected ${pattern}`);
  assert.ok(a.note);
  assert.equal(typeof a.block,'string');
  return a;
}
function use(g,i,pattern){
  const a=action(g,i,pattern);
  assert.equal(a.block,'');
  a.run();
}

test('a saved world has spaced map positions and three distinct shuffled courts',()=>{
  const world=Trails.create(()=>0),{sites}=world;
  assert.deepEqual(JSON.parse(JSON.stringify(world)),world);
  assert.equal(sites.length,9);
  assert.ok(sites[0].owned&&sites[0].known);
  assert.ok(sites.some(a=>/lizard/i.test(a.name))&&sites.some(a=>/carcass/i.test(a.name)));
  for(const [i,a] of sites.entries()){
    assert.ok(a.story&&a.name);
    assert.ok(a.x>=12&&a.x<=88&&a.y>=10&&a.y<=90);
    for(const b of sites.slice(0,i))assert.ok(Math.abs(a.x-b.x)*4.8>=120||Math.abs(a.y-b.y)*2.7>=55);
    if(i)assert.equal(a.from,0);
    for(const k of ['known','owned','allied','missing'])assert.equal(a[k],i===0&&['known','owned'].includes(k));
    for(const k of ['power','bond'])assert.ok(Number.isFinite(a[k]));
  }
  const rivals=sites.filter(a=>a.ruler);
  assert.equal(rivals.length,3);
  for(const k of ['ruler','personality','ambition'])assert.equal(new Set(rivals.map(a=>a[k]).filter(Boolean)).size,3);
  assert.notDeepEqual(sites.map(a=>a.name),Trails.create(()=>.99).sites.map(a=>a.name));
});

test('invalid destinations, scouts and parties are rejected without reservations',()=>{
  const g=game(),before=JSON.stringify(g.s);
  for(const args of [[0,7],[1,7],[9,7],['1',7],[-1,9],[-1,'7']])assert.match(Trails.dispatch(g,...args),/\S/);
  for(const party of [null,2,[],{messenger:0},{rogue:1},{swarmling:3},...[-1,.3,NaN,'1'].map(swarmling=>({swarmling}))])
    assert.match(Trails.dispatch(g,-1,7,party),/\S/);
  assert.equal(JSON.stringify(g.s),before);
  assert.deepEqual(Trails.actions(g,0),[]);
  assert.deepEqual(Trails.actions(g,1),[]);
});

test('two expeditions cannot reserve the same trail, escort or scout; both resolve on schedule after load',()=>{
  const g=game(),party={swarmling:2,titan:0};
  assert.equal(Trails.dispatch(g,-1,7,party),'');
  party.swarmling=0;
  assert.equal(g.home('swarmling'),0);
  assert.equal(g.s.units.swarmling,2);
  assert.ok(Trails.dispatch(g,-1,7));
  assert.ok(Trails.dispatch(g,-1,8,{swarmling:1}));
  assert.equal(Trails.dispatch(g,-1,8),'');
  g.s=JSON.parse(JSON.stringify(g.s));
  const [a,b]=g.s.world.missions;
  assert.notEqual(a.i,b.i);
  assert.equal(a.scoutId,7);
  assert.ok(a.until>=20&&a.until<=45);
  advance(g,Math.min(a.until,b.until)-1);
  assert.equal(g.s.world.missions.length,2);
  advance(g,Math.max(a.until,b.until)-g.s.time);
  assert.equal(g.s.world.missions.length,0);
  assert.equal(g.home('swarmling'),2);
  for(const m of [a,b])assert.ok(g.s.world.sites[m.i].known);
  for(const scout of g.s.scouts)assert.ok(scout.xp>0&&scout.history.length===1);
});

for(const kind of ['rival','carcass'])test(`missing trail conceals ${kind} until an escort returns`,()=>{
  const g=game(),{sites}=g.s.world;
  const i=sites.findIndex(a=>kind==='rival'?a.ruler:/carcass/i.test(a.name)),site=sites[i];
  for(const a of sites.slice(1))a.known=a!==site;
  g.random=()=>0;
  assert.equal(Trails.dispatch(g,-1,7),'');
  advance(g,46);
  assert.equal(g.s.units.scout,1);
  assert.deepEqual(g.s.scouts.map(a=>a.id),[8]);
  assert.ok(site.missing&&!site.known);
  assert.ok(Trails.dispatch(g,-1,8));
  assert.deepEqual(Trails.actions(g,i),[]);
  assert.equal(Trails.dispatch(g,i,8,{swarmling:2}),'');
  assert.ok(g.events.some(e=>e.text.includes('Ash')));
  for(const e of g.events)assert.ok(!e.text.includes(site.name)&&!e.text.includes(site.ruler));
  advance(g,46);
  assert.ok(!site.missing&&site.known);
  assert.ok(g.events.some(e=>e.text.includes(site.name)));
  assert.ok(g.home('swarmling')<2);
  assert.equal(g.s.scouts[0].id,8);
  if(kind==='carcass')assert.ok(g.s.meat>140);
  else assert.ok(g.events.some(e=>e.text.includes(site.ruler)));
});

test('claimed trails reward active scavenging only, respect storage and get faster with experience',()=>{
  const g=game(),{sites,missions}=g.s.world,i=sites.findIndex(a=>/carcass/i.test(a.name));
  sites[i].known=true;
  use(g,i,/claim/i);
  assert.ok(sites[i].owned&&g.s.meat<140);
  const meat=g.s.meat;
  advance(g,120);
  assert.equal(g.s.meat,meat);
  assert.equal(Trails.dispatch(g,i,7),'');
  assert.ok(Trails.dispatch(g,i,8));
  const duration=missions[0].until-g.s.time;
  advance(g,duration);
  assert.ok(g.s.meat>meat);
  assert.equal(g.s.scouts[1].xp,0);
  g.s.meat=g.meatMax-1;
  assert.equal(Trails.dispatch(g,i,7),'');
  assert.ok(missions[0].until-g.s.time<duration);
  advance(g,45);
  assert.equal(g.s.meat,g.meatMax);
  assert.equal(g.s.scouts[0].history.length,2);
});

test('courts differ in trust and ambition; allies supply meat on request once per day',()=>{
  const g=game(),{sites}=g.s.world;
  const court=p=>sites.findIndex(a=>a.personality===p);
  const f=court('friendly'),h=court('hostile'),a=court('ambitious');
  for(const i of [f,h,a])sites[i].known=true;
  assert.ok(sites[f].bond>sites[h].bond);
  g.s.units.messenger=0;
  assert.ok(action(g,f,/gift/i).block);
  g.s.units.messenger=1;
  assert.ok(action(g,f,/alliance/i).block);
  use(g,f,/gift/i);
  assert.ok(g.s.meat<140);
  use(g,f,/alliance/i);
  assert.ok(sites[f].allied);
  assert.ok(!Trails.actions(g,f).some(a=>/raid|attack/i.test(a.label)));
  const before=g.s.meat;
  const request=action(g,f,/suppl/i);
  request.run();
  assert.ok(g.s.meat>before);
  const supplied=g.s.meat;
  request.run();
  assert.equal(g.s.meat,supplied);
  assert.ok(action(g,f,/suppl/i).block);
  advance(g,60);
  assert.equal(action(g,f,/suppl/i).block,'');
  g.s.meat=900;
  use(g,a,/gift/i);
  use(g,a,/gift/i);
  assert.ok(action(g,a,/alliance/i).block);
  g.s.units.titan=10;
  use(g,a,/alliance/i);
  assert.ok(sites[a].allied);
});

test('raiding provokes a court; conquest costs troops and cannot spend deployed strength',()=>{
  const g=game(),{sites}=g.s.world,i=sites.findIndex(a=>a.personality==='friendly');
  sites[i].known=true;
  g.s.units.titan=10;
  const attack=action(g,i,/attack/i);
  assert.equal(Trails.dispatch(g,-1,7,{titan:10}),'');
  attack.run();
  assert.ok(!sites[i].owned);
  assert.ok(action(g,i,/attack/i).block);
  advance(g,46);
  const before=g.s.meat;
  use(g,i,/raid/i);
  assert.ok(g.s.meat>before&&sites[i].bond<0&&!sites[i].owned);
  assert.ok(!Trails.actions(g,i).some(a=>/raid/i.test(a.label)&&!a.block));
  const troops=g.s.units.titan+g.s.units.swarmling;
  use(g,i,/attack/i);
  assert.ok(g.s.units.titan+g.s.units.swarmling<troops);
  assert.ok(sites[i].owned&&!sites[i].allied);
});
