const test = require('node:test');
const assert = require('node:assert/strict');
const {Game, roster} = require('./game');
const Trails = require('./trails');
const Seasons = require('./seasons');
const fresh = () => {
  return new Game(undefined,()=>.75);
};

test('buying a queen consumes workers; her drones cost no larvae',()=>{
  const g=fresh();
  const start=g.s.units.drone;
  assert.equal(g.hatch('queen',2),false);
  assert.equal(g.s.units.drone,start);
  assert.ok(g.hatch('queen',1));
  assert.equal(g.s.units.drone,start-6);
  g.s.larvae=0;
  g.tick(20);
  assert.ok(g.s.units.drone>start-6);
  assert.ok(g.s.larvae>=2);
});
test('each upper tier generates the previous tier without paying another promotion',()=>{
  for(const [k,child] of [['nest','queen'],['highQueen','nest'],['hive','highQueen'],['hiveQueen','hive']]){
    const g=fresh(); g.s.units[k]=1;g.s.units[child]=0;
    g.s.climate.next=500;
    g.tick(300);
    g.evolve(g.s.draft[0]);g.tick(50);
    assert.ok(g.s.units[child]>0,k);
  }
});
test('guard strength changes morale and drone output without minting any land',()=>{
  const safe=fresh(),unsafe=fresh();
  unsafe.s.units.swarmling=0;
  safe.tick(50);unsafe.tick(50);
  assert.ok(unsafe.s.morale<safe.s.morale);
  assert.ok(unsafe.income<safe.income);
  assert.equal(safe.land,1);
  assert.ok(safe.s.drill>0);
});
test('escorts leave their post until the named scout returns',()=>{
  const g=fresh();assert.ok(g.hatch('scout',1));
  const id=g.s.scouts[0].id;
  assert.equal(Trails.dispatch(g,-1,id,{swarmling:2}),'');
  assert.equal(g.defense,0);
  g.tick(46);
  assert.equal(g.defense,4);
  assert.equal(g.s.scouts[0].xp,1);
});
test('stale stores slow the brood, spending restores production',()=>{
  const g=fresh();g.s.meat=g.meatMax;const normal=g.larvaRate;
  g.tick(75);assert.ok(g.larvaRate<normal);
  assert.ok(g.hatch('drone',2));
  assert.equal(g.larvaRate,normal);
});
test('weighted allocation reserves food, rejects invalid weights and can pivot mid-crisis',()=>{
  const g=fresh();
  assert.equal(g.allocate('drone',-1),false);
  assert.equal(g.allocate('stinger',NaN),false);
  assert.ok(g.allocate('drone',2));assert.ok(g.allocate('swarmling',1));
  g.tick(9);assert.equal(g.s.units.drone,14);assert.equal(g.s.units.swarmling,3);
  g.allocate('drone',0);g.s.climate.next=10;
  g.tick(6);assert.ok(g.s.climate.event);
  assert.equal(g.s.units.drone,14);assert.ok(g.s.units.swarmling>3);
  g.s.meat=0;g.tick(3);assert.equal(g.s.units.swarmling,5);
});
test('all 11 guard castes can train, but advanced troops require progression',()=>{
  const g=fresh();
  assert.equal(g.army.length,11);
  assert.ok(g.block('titan'));
  g.s.drill=100;g.s.meat=10000;g.s.larvae=1000;
  for(const k of g.army){
    const before=g.defense;
    assert.ok(g.hatch(k,1),roster[k].name);
    assert.ok(g.defense>before);
    assert.ok(g.fieldPower({[k]:1})>0);
  }
});
test('extinction persists through reload, victory can be continued',()=>{
  const lost=fresh();lost.s.meat=0;lost.s.units.drone=0;
  lost.tick(110);assert.ok(lost.s.lost);
  const copy=new Game(JSON.parse(JSON.stringify(lost.s)));
  copy.tick(10);assert.equal(copy.s.time,lost.s.time);
  const g=fresh();
  g.s.world.sites.filter(a=>a.ruler).forEach(a=>a.allied=true);
  g.tick(1);assert.equal(g.s.win,'Federation');
  g.continueRun();g.tick(2);assert.equal(g.s.time,3);
});

test('a defended colony survives all four seasons and can enter a second spring',()=>{
  const g=fresh();
  assert.ok(g.hatch('swarmling',3));
  while(g.s.time<1920&&!g.s.lost){
    if(g.s.draft.length)g.evolve(g.s.draft[0]);
    if(g.s.win)g.continueRun();
    for(const action of Seasons.actions(g))if(!action.block){action.run();break;}
    g.tick(1);
  }
  assert.equal(g.s.win,'Endurance');
  g.continueRun();g.tick(60);
  assert.equal(g.s.day,34);assert.equal(g.weather.season,'Spring');
});

test('a campaign can earn Evolution from the starting colony without injecting resources',()=>{
  const g=fresh(),s=g.s;
  const targets={hiveQueen:1,hive:4,highQueen:6,nest:8,queen:10};
  g.hatch('scout');
  for(let t=0;t<3600&&!s.lost&&!s.units.hiveQueen;t++){
    if(s.draft.length)g.evolve(s.draft[0]);
    if(s.win)g.continueRun();
    if(!s.world.missions.length)Trails.dispatch(g,-1,1,{swarmling:1});
    s.world.sites.forEach((site,i)=>{
      if(!site.known||site.owned||site.ruler)return;
      const claim=Trails.actions(g,i)[0];
      if(claim&&!claim.block)claim.run();
    });
    for(const a of Seasons.actions(g))if(!a.block){a.run();break;}
    if(g.defense<g.demand)g.hatch('swarmling');
    if(s.units.drone<70)g.hatch('drone');
    if(s.units.hatchery<10)g.hatch('hatchery');
    for(const [k,n] of Object.entries(targets)){
      if(k==='queen'&&s.units.drone<=40)continue;
      if(s.units[k]<n&&g.hatch(k))break;
    }
    g.tick();
  }
  assert.ok(s.wins.includes('Evolution'));
  assert.ok(g.pop<3000);
});

test('a flying escort shortens the trip; locusts return with a larger load',()=>{
  function expedition(party){
    const g=fresh();g.hatch('scout');
    Object.assign(g.s.units,party);
    const i=g.s.world.sites.findIndex(a=>a.kind==='carcass');
    g.s.world.sites[i].known=true;
    assert.equal(Trails.dispatch(g,i,1,party),'');
    const until=g.s.world.missions[0].until;
    g.s.time=until;
    Trails.step(g);
    return {until,meat:g.s.meat};
  }
  assert.ok(expedition({stinger:1}).until<expedition({swarmling:5}).until);
  assert.ok(expedition({locust:1}).meat>expedition({swarmling:12}).meat);
});

test('silkweavers lessen the impact of fungus on hatcheries only while at home',()=>{
  const g=fresh();g.s.climate.next=1;g.tick(32);
  assert.equal(g.weather.kind,'fungus');
  const affected=g.larvaRate;
  g.s.units.weaver=1;
  assert.ok(g.larvaRate>affected);
  g.hatch('scout');
  assert.equal(Trails.dispatch(g,-1,1,{weaver:1}),'');
  assert.equal(g.larvaRate,affected);
});
