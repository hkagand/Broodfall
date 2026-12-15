const {test} = require('node:test');
const assert = require('node:assert/strict');
const Seasons = require('./seasons');

function game(random = () => 0) {
  return {
    random, defense: 4, pop: 14, land: 1, army: ['swarmling', 'stinger'], meatMax: 350,
    s: {climate: Seasons.create(random), day: 1, time: 0, hp: 100, meat: 140, larvae: 5,
        units: {drone: 12, swarmling: 2, stinger: 0}},
    home(k) { return this.s.units[k]; },
    log(text, icon = 'leaf') { assert.ok(text && ['snow', 'flag', 'leaf'].includes(icon)); }
  };
}
function tick(g, n = 1) {
  while (n--) {
    g.s.day = 1 + Math.floor(++g.s.time / 60);
    Seasons.step(g);
  }
  return Seasons.status(g);
}

test('eight-day seasons wrap; randomized crises last 60–110s with changing pressure', () => {
  const kinds = new Set(), starts = new Set();
  for (const roll of [0, .42, .999]) {
    const g = game(() => roll);
    let start, phases;
    assert.deepEqual(Seasons.actions(g), []);
    for (let t = 1; t <= 2050; t++) {
      const m = tick(g);
      assert.equal(m.season, ['Spring','Summer','Autumn','Winter'][Math.floor(t / 480) % 4]);
      assert.ok(m.income >= 0 && m.income <= 1.2 && m.upkeep >= 1 && m.danger >= 0);
      assert.ok(m.larvae > 0 && m.larvae <= 1 && m.title && m.text);
      if (m.kind === 'frost') assert.equal(m.season, 'Winter');
      if (m.active && !phases) {
        if (start) assert.ok(t - start >= 180 && t - start <= 300);
        else { assert.ok(t >= 120 && t <= 180); starts.add(t); }
        start = t; phases = new Set(); kinds.add(m.kind);
      }
      if (m.active) phases.add([m.income,m.upkeep,m.larvae,m.danger].join());
      else if (phases) {
        assert.ok(t - start >= 60 && t - start <= 110 && phases.size >= 3);
        assert.ok(g.s.hp < 100);
        g.s.hp = 100; phases = null;
      }
    }
  }
  assert.ok(starts.size > 1);
  assert.deepEqual(kinds, new Set(['predator', 'fungus', 'frost']));
});

test('live defense stops losses; away troops survive; status is pure across saves', () => {
  const g = game();
  g.home = () => 0;
  g.defense = 0;
  const m = tick(g, 157);
  assert.ok(m.danger > 0 && g.s.hp < 100);
  assert.ok(g.s.units.drone < 12);
  const saved = JSON.stringify(g.s);
  g.s = JSON.parse(saved);
  Object.defineProperty(g, 'defense', {get() { return Seasons.status(g).danger; }});
  assert.deepEqual(Seasons.status(g), m);
  assert.equal(JSON.stringify(g.s), saved);
  const hp = g.s.hp;
  tick(g, 25);
  assert.equal(g.s.hp, hp);
  assert.equal(g.s.units.swarmling, 2);
});

test('containment costs meat, expires, and rejects stale or unaffordable clicks', () => {
  const g = game(() => .999);
  const m = tick(g, 212);
  const [act] = Seasons.actions(g);
  assert.ok(m.larvae < 1 && act.label && act.note && !act.block);
  g.s.meat = 0;
  act.run();
  assert.ok(Seasons.actions(g)[0].block && !Seasons.status(g).contained);
  g.s.meat = 140;
  act.run();
  const {meat, hp} = g.s;
  act.run();
  assert.ok(meat < 140 && meat === g.s.meat && tick(g, 10).larvae > m.larvae);
  assert.equal(g.s.hp, hp);
  assert.ok(!tick(g, 25).contained && g.s.hp < hp);
  tick(g, 80);
  act.run();
  assert.equal(g.s.meat, meat);
});

test('a winter stockpile halves frost damage without consuming the reserve', () => {
  const full = game(), empty = game();
  for (const g of [full, empty]) {
    g.s.time = 1439;
    g.s.climate.next = 1440;
  }
  empty.s.meat = 0;
  assert.equal(tick(full, 30).kind, 'frost');
  tick(empty, 30);
  assert.ok(Math.abs((100 - full.s.hp) * 2 - (100 - empty.s.hp)) < 1e-8);
  assert.equal(full.s.meat, 140);
});

test('sealing trades income for protection even when stores are empty', () => {
  const g = game();
  g.s.meat = g.defense = 0;
  const before = tick(g, 137);
  const hp = g.s.hp;
  const seal = Seasons.actions(g).find(a => !a.block);
  seal.run();
  const after = tick(g, 10);
  assert.ok(after.income < before.income && !after.danger && g.s.hp === hp);
  assert.ok(tick(g, 5).danger > 0 && g.s.hp < hp);
});
