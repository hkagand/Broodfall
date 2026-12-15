const test=require('node:test');
const assert=require('node:assert/strict');
const {Game,roster,chain}=require('./game');
const Trails=require('./trails');
const fresh=()=>new Game(undefined,()=>.75);
const read=(g,id)=>g.upgrades.find(u=>u.id===id);
const close=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-9,`${value} != ${expected}`);

test('the catalogue quotes ten upgrades and offers an immediate production choice',()=>{
  const g=fresh();
  assert.ok(Array.isArray(g.upgrades));
  const keys=['drone','hatchery',...chain,'twinDrone','twinSwarmling','expansion'];
  assert.deepEqual(g.upgrades.map(u=>u.id).sort(),keys.sort());
  for(const u of g.upgrades){
    assert.ok(Object.hasOwn(roster,u.unit)&&u.name);
    assert.equal(u.level,0);
    assert.ok(u.max>=(u.id.startsWith('twin')?1:2));
    assert.ok(u.current&&u.next&&u.current!==u.next);
    assert.ok(u.cost.meat&&u.cost.larvae);
    assert.ok(u.progress>=0&&u.progress<=1);
    assert.ok(u.eta===null||Number.isFinite(u.eta));
  }
  const first=g.upgrades.find(u=>!u.block);
  assert.ok(first);
  assert.equal(first.progress,1);
  assert.equal(first.eta,0);
  assert.ok(g.upgrade(first.id));
  assert.equal(read(g,first.id).current,first.next);
  assert.ok(g.s.log.at(-1).text.includes(first.name));
});

test('queen I needs a queen and spends the quoted resources once for three drones per cycle',()=>{
  const g=fresh(),s=g.s;
  const {cost,current,next}=read(g,'queen');
  assert.equal(current,'1 drone / 20s');
  assert.equal(next,'3 drones / 20s');
  assert.ok(cost.meat&&cost.larvae&&cost.drone);
  s.meat=g.meatMax;s.larvae=g.larvaMax;
  assert.match(read(g,'queen').block,/queen/i);
  assert.equal(g.upgrade('queen'),false);
  assert.ok(g.hatch('queen'));
  const {meat,larvae,units:{drone}}=s;
  assert.ok(g.upgrade('queen'));
  assert.equal(s.meat,meat-cost.meat);
  assert.equal(s.larvae,larvae-cost.larvae);
  assert.equal(s.units.drone,drone-cost.drone);
  assert.equal(s.units.queen,1);
  assert.equal(g.output('queen'),3);
  g.tick(20);
  assert.equal(s.units.drone,drone-cost.drone+3);
});

test('foraging and nursery tiers change live rates without folding modifiers into base yields',()=>{
  const g=fresh();
  g.s.traits.push('silk','harvest');
  assert.equal(g.output('drone'),.16);
  assert.equal(g.output('hatchery'),.11);
  for(const k of ['drone','hatchery']){
    const rate=()=>k==='drone'?g.income:g.larvaRate;
    const factor=rate()/g.output(k);
    for(const level of [1,2]){
      g.s.meat=g.meatMax;g.s.larvae=g.larvaMax;
      const base=g.output(k);
      assert.ok(g.upgrade(k));
      assert.equal(read(g,k).level,level);
      assert.ok(g.output(k)>base);
      close(rate(),factor*g.output(k));
    }
  }
});

test('upper tiers accelerate free births and still respect lineage caps',()=>{
  for(const k of chain){
    const g=fresh(),{child,seconds,limit}=roster[k];
    g.s.world.sites.forEach(site=>site.owned=true);
    g.s.units.hatchery=18;g.s.units[k]=1;
    for(let level=1;level<=read(g,k).max;level++){
      g.s.meat=g.meatMax;g.s.larvae=g.larvaMax;
      const spent=read(g,k).cost[child];
      g.s.units[child]=spent+1;
      const base=g.output(k);
      assert.ok(g.upgrade(k),`${k} ${level}`);
      assert.ok(g.output(k)>base);
      const start=g.s.units[child];
      assert.equal(start,1);
      for(let i=0;i<seconds;i++)g.brood();
      assert.equal(g.s.units[child]-start,g.output(k),k);
      g.s.units[child]=Math.ceil(g.range/limit);
      for(let i=0;i<seconds;i++)g.brood();
      assert.equal(g.s.units[child],Math.ceil(g.range/limit));
    }
    assert.match(read(g,k).block,/max/i);
    assert.equal(g.upgrade(k),false);
  }
});

test('expansion needs more territory per tier, preserves land and adds to the existing bonus',()=>{
  const g=fresh();
  assert.equal(g.landBonus,0);
  for(let i=1;i<=read(g,'expansion').max;i++){
    g.s.meat=g.meatMax;g.s.larvae=g.larvaMax;
    assert.match(read(g,'expansion').block,/land|territor/i);
    assert.equal(read(g,'expansion').eta,null);
    assert.equal(g.upgrade('expansion'),false);
    const before=g.landBonus;
    g.s.world.sites[i].owned=true;
    close(g.landBonus,before+.16);
    assert.ok(g.upgrade('expansion'));
    assert.equal(g.land,i+1);
    assert.ok(g.landBonus>before+.16);
    close(g.larvaRate,.11*(1+g.landBonus));
  }
});

test('twins double paid batches and automatic orders but never free queen offspring',()=>{
  for(const [k,id] of [['drone','twinDrone'],['swarmling','twinSwarmling']]){
    const g=fresh(),s=g.s;
    s.meat=g.meatMax;s.larvae=g.larvaMax;
    assert.equal(g.hatchYield(k),1);
    assert.ok(g.upgrade(id));
    assert.equal(g.hatchYield(k),2);
    assert.equal(g.hatchYield('queen'),1);
    const {meat,larvae}=s,start=s.units[k];
    assert.ok(g.hatch(k,2));
    assert.equal(s.units[k],start+4);
    g.allocate(k,1);g.autoHatch();
    assert.equal(s.units[k],start+6);
    assert.equal(s.meat,meat-3*roster[k].cost);
    assert.equal(s.larvae,larvae-3*roster[k].larvae);
    const drones=s.units.drone;
    s.units.queen=1;
    for(let i=0;i<20;i++)g.brood();
    assert.equal(s.units.drone,drones+1);
  }
});

test('revalidation protects away escorts, the last drone, stores and paused games',()=>{
  const g=fresh(),s=g.s;
  s.meat=g.meatMax;s.larvae=g.larvaMax;
  function denied(id){
    const before=JSON.stringify(s);
    assert.equal(g.upgrade(id),false);
    assert.equal(JSON.stringify(s),before);
  }
  for(const id of ['unknown','__proto__','constructor',null])denied(id);
  for(const state of [{draft:['silk']},{win:'Evolution'},{lost:'Starvation'}]){
    Object.assign(s,state);
    assert.ok(read(g,'drone').block);
    denied('drone');
    Object.assign(s,{draft:[],win:null,lost:null});
  }
  assert.ok(g.hatch('scout'));
  assert.equal(read(g,'twinSwarmling').block,'');
  assert.equal(Trails.dispatch(g,-1,1,{swarmling:2}),'');
  denied('twinSwarmling');
  s.units.queen=1;
  const {cost}=read(g,'queen');
  s.units.drone=cost.drone;
  denied('queen');
  s.units.drone++;
  s.meat=cost.meat-.01;denied('queen');
  s.meat=cost.meat;s.larvae=cost.larvae-.01;denied('queen');
  s.larvae=cost.larvae;
  assert.ok(g.upgrade('queen'));
  assert.deepEqual([s.meat,s.larvae,s.units.drone],[0,0,1]);
});

test('progress and ETA follow the bottleneck, storage, actual brood work and growth toggle',()=>{
  const g=fresh(),s=g.s;
  const {cost}=read(g,'drone');
  s.meat=cost.meat/2;s.larvae=cost.larvae/4;
  assert.equal(read(g,'drone').progress,.25);
  assert.equal(read(g,'drone').eta,Math.ceil(Math.max(cost.meat*.5/g.meatRate,cost.larvae*.75/g.larvaRate)));
  s.units.drone=1;
  assert.ok(g.meatRate<0);
  assert.equal(read(g,'drone').eta,null);
  // Even enough meat now will be spent on upkeep before the larvae arrive.
  s.meat=cost.meat;
  assert.equal(read(g,'drone').eta,null);
  s.meat=g.meatMax;s.larvae=g.larvaMax;
  s.units.queen=1;s.units.drone=read(g,'queen').cost.drone;
  s.progress.queen=.5;
  assert.equal(read(g,'queen').eta,10);
  s.growth=false;
  assert.equal(read(g,'queen').eta,null);
  s.units.hiveQueen=1;s.units.hive=10;
  assert.ok(read(g,'hiveQueen').cost.meat>g.meatMax);
  assert.equal(read(g,'hiveQueen').eta,null);
});

test('a pre-upgrade save can buy upgrades and reload without losing progress or paying twice',()=>{
  const old=JSON.parse(JSON.stringify(fresh().s));
  delete old.upgrades;
  old.progress.queen=.6;
  const g=new Game(old);
  assert.ok(g.upgrades.every(u=>u.level===0));
  assert.ok(g.upgrade('drone'));
  g.s.meat=g.meatMax;g.s.larvae=g.larvaMax;
  assert.ok(g.upgrade('twinDrone'));
  const copy=new Game(JSON.parse(JSON.stringify(g.s)));
  assert.equal(copy.s.progress.queen,.6);
  assert.deepEqual(copy.upgrades,g.upgrades);
  assert.equal(copy.s.meat,g.s.meat);
  assert.ok(copy.output('drone')>.16);
  assert.equal(copy.hatchYield('drone'),2);
  assert.equal(copy.upgrade('twinDrone'),false);
});

test('census covers the entire roster and reconciles population and simultaneous expeditions',()=>{
  const g=fresh();
  assert.ok(g.hatch('scout',2));
  assert.ok(g.hatch('messenger'));
  for(const id of [1,2])assert.equal(Trails.dispatch(g,-1,id,{swarmling:1}),'');
  const rows=g.census;
  assert.ok(Array.isArray(rows));
  assert.equal(rows.length,20);
  assert.deepEqual(rows.map(r=>r.key).sort(),Object.keys(roster).sort());
  for(const {key,total,home,away,group} of rows){
    assert.equal(total,g.s.units[key]);
    assert.equal(home+away,total);
    assert.equal(away,['scout','swarmling'].includes(key)?2:0);
    assert.equal(group,['hatchery','nest','hive'].includes(key)?'Structures':
      g.army.includes(key)?'Soldiers':['scout','messenger'].includes(key)?'Field':'Brood');
  }
  assert.equal(rows.reduce((n,r)=>n+(r.group==='Structures'?0:r.total),0),g.pop);
  g.tick(46);
  assert.ok(g.census.every(r=>!r.away));
});
