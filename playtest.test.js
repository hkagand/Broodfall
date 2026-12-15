// Run with node --test playtest.test.js. The demo itself needs only a browser.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Colony,DAY}=require('./colony');

function advance(c,seconds){
  for(let i=0;i<seconds*4;i++)c.tick(.25);
}
function travel(c,i){
  assert.ok(c.act(i,0));
  assert.equal(c.scouts,0);
  assert.equal(c.act(i,0),false);
  advance(c,8);
  assert.equal(c.scouts,1);
  assert.ok(c.s.sites[i].known);
}
function winter(c){
  const events=[];
  for(let i=0;!c.s.end&&i<15;i++){
    advance(c,DAY);
    if(c.s.end)break;
    const e=c.s.event;
    events.push(e.type);
    const stamp=JSON.stringify(c.s);
    advance(c,DAY);
    assert.equal(JSON.stringify(c.s),stamp);
    // Protect the stores, choose carapace if offered, buy safety for lethal raids.
    const option={flood:1,mold:1,beetle:c.s.hp<=15?1:2,mutation:Math.max(0,e.options?.indexOf('armor')??0),
      raid:(e.power-c.defense)*10>=c.s.hp?1:0}[e.type];
    c.choose(option);
  }
  assert.equal(c.s.day,10);
  assert.equal(events.filter(e=>e==='mutation').length,2);
  assert.equal(new Set(c.s.traits).size,2);
  const end=JSON.stringify(c.s);
  advance(c,50);
  assert.equal(c.hatch('drone',1),false);
  assert.equal(JSON.stringify(c.s),end);
  return c.s.end.won;
}

test('scouting, expanding and defending two outposts wins a run',()=>{
  const c=new Colony(undefined,()=>0);
  assert.ok(c.hatch('drone',4));
  assert.ok(c.hatch('scout',1));
  for(const i of [1,3]){
    travel(c,i);assert.ok(c.act(i,0));
  }
  assert.equal(c.land,3);assert.equal(c.cap,28);assert.equal(c.larvaRate,.4);
  assert.ok(c.hatch('soldier',2));
  assert.ok(winter(c));
});
test('diplomacy can substitute for expansion',()=>{
  const c=new Colony(undefined,()=>0);
  assert.ok(c.hatch('drone',3));
  assert.ok(c.hatch('messenger',1));assert.ok(c.hatch('scout',1));
  for(const i of [2,4]){
    travel(c,i);assert.equal(c.s.event.type,'contact');c.choose(0);
    assert.ok(c.act(i,0));assert.ok(c.act(i,0));assert.equal(c.act(i,0),false);
  }
  assert.equal(c.land,1);assert.equal(c.allies,2);assert.equal(c.defense,8);
  assert.ok(winter(c));
});
test('raiding provokes retaliation, conquest costs soldiers and removes the threat',()=>{
  const c=new Colony(undefined,()=>0);
  c.hatch('scout',1);travel(c,2);c.choose(1);
  assert.equal(c.act(2,1),false);
  assert.ok(c.act(2,2));assert.equal(c.hostiles,2);assert.equal(c.act(2,2),false);
  assert.ok(c.hatch('soldier',4));
  assert.ok(c.act(2,1));assert.equal(c.hostiles,0);assert.equal(c.land,2);
  assert.equal(c.s.units.soldier,3);
  travel(c,3);assert.ok(c.act(3,0));assert.ok(c.hatch('drone',3));
  assert.ok(winter(c));
});
test('stockpiling alone loses even with a living queen',()=>{
  const c=new Colony(undefined,()=>0);
  c.hatch('drone',5);
  assert.equal(winter(c),false);assert.match(c.s.end.reason,/shelter/);assert.ok(c.s.hp>0);
});
test('a lethal event explains the decision that ended the run',()=>{
  const c=new Colony();
  c.s.hp=15;c.s.event={type:'beetle'};
  c.choose(2);
  assert.match(c.s.end.reason,/beetle/i);
});
test('starvation kills the queen and a saved defeat cannot resume',()=>{
  const c=new Colony();
  advance(c,24);
  assert.ok(c.hatch('scout',9));
  advance(c,6);assert.ok(c.s.event);
  c.choose(c.s.event.type==='flood'?1:c.s.event.type==='beetle'?2:0);
  advance(c,DAY);
  assert.equal(c.s.hp,0);
  const copy=new Colony(JSON.parse(JSON.stringify(c.s)));
  advance(copy,DAY);
  assert.equal(copy.s.end.won,false);
});
