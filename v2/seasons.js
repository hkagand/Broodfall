const Seasons = (() => {
  const calendar = [
    ['Spring', 'New shoots', 'Fresh trails yield 5% more meat.', 1.05],
    ['Summer', 'Long light', 'Foragers bring back 12% more meat.', 1.12],
    ['Autumn', 'Shorter trails', 'Build up stores while the ground is soft.', 1],
    ['Winter', 'Frozen soil', 'Foraging yields 10% less. Upkeep rises 5%.', .9]
  ];
  const threats = {
    predator: {icon: 'flag', action: 'Lay a decoy', titles: ['Predator tracks', 'Predators at the gate', 'Stragglers circling']},
    fungus: {icon: 'leaf', action: 'Purge spores', titles: ['Fungal spots', 'Fungal bloom', 'Last spores']},
    frost: {icon: 'snow', action: 'Fuel the nest', titles: ['Frost creeping in', 'Deep freeze', 'Slow thaw']}
  };
  const create = random => ({next: 120 + Math.floor(random() * 61), event: null});

  function begin(g) {
    const {time, climate} = g.s;
    const left = 1920 - time % 1920;
    const frost = left <= 480 && left >= 60 && g.random() < .72;
    const kind = frost ? 'frost' : g.random() < .5 ? 'predator' : 'fungus';
    const duration = Math.min(frost ? left : 110, 60 + Math.floor(g.random() * 51));
    climate.next = time + 180 + Math.floor(g.random() * 121);
    // Size the threat once so hatching reinforcements never moves the goalposts.
    climate.event = {
      kind, end: time + duration, peak: time + 14 + Math.floor(g.random() * 10),
      ebb: time + duration - 14 - Math.floor(g.random() * 11),
      strength: Math.ceil((4 + g.pop * .17 + g.land * .6) * (.9 + g.random() * .3)),
      cost: Math.ceil(Math.min(g.meatMax * .2, 18 + g.pop * .46)),
      until: 0, ready: 0, sealed: false, wounds: 0
    };
  }

  function status(g) {
    const {time, climate: {event: e}} = g.s;
    const [season, title, text, income] = calendar[Math.floor(time / 480) % 4];
    const m = {season, title, text, active: !!e, income, upkeep: season === 'Winter' ? 1.05 : 1,
      larvae: 1, danger: 0, kind: e?.kind ?? null, contained: 0};
    if (!e) return m;
    const stage = time < e.peak ? 0 : time < e.ebb ? 1 : 2;
    m.title = threats[e.kind].titles[stage];
    m.contained = Math.max(0, e.until - time);
    if (m.contained) {
      if (e.sealed) m.income *= .5;
      m.text = `${e.sealed ? 'Sealed · half income' : 'Contained'} for ${m.contained}s.`;
      return m;
    }
    const p = [.35, 1, .6][stage];
    if (e.kind === 'predator') {
      m.danger = Math.ceil(e.strength * p);
      m.income *= 1 - .15 * p;
      m.text = `Keep ${m.danger} defense at home to stop the attack.`;
    } else if (e.kind === 'fungus') {
      const barrier = g.home('matron') > 0 ? .65 : g.home('weaver') > 0 ? .35 : 0;
      m.larvae -= .75 * p * (1 - barrier);
      m.income *= 1 - .25 * p;
      m.text = barrier ? 'Silk shields the nursery, but spores still harm the colony.' :
        'Spores harm the colony and slow the brood. Purge or isolate.';
    } else {
      m.income *= 1 - .48 * p;
      m.upkeep += .45 * p;
      m.text = `Keep ${2 * e.cost} meat in reserve to halve cold damage.`;
    }
    return m;
  }

  function step(g) {
    const {s} = g, {climate, time} = s;
    if (climate.event && time >= climate.event.end) {
      g.log(`${status(g).title} — the colony is clear.`, 'leaf');
      climate.event = null;
    }
    const starting = !climate.event && time >= climate.next;
    if (starting) begin(g);
    const e = climate.event;
    if (!e) return;
    const m = status(g);
    if (starting || time === e.peak || time === e.ebb)
      g.log(`${m.title}. ${m.text}`, threats[e.kind].icon);
    if (m.contained) return;
    let harm = time < e.peak ? .08 : time < e.ebb ? .52 : .22;
    if (m.danger) harm *= Math.max(0, 1 - g.defense / m.danger);
    if (e.kind === 'frost' && s.meat >= 2 * e.cost) harm *= .5;
    s.hp = Math.max(0, s.hp - harm);
    e.wounds += harm;
    if (e.wounds >= 13) {
      e.wounds -= 13;
      const k = m.danger && g.army.find(key => g.home(key) >= 1);
      if (k || s.units.drone > 0) s.units[k || 'drone']--;
    }
  }

  function actions(g) {
    const e = g.s.climate.event;
    if (!e) return [];
    function option(label, note, cost, seconds, sealed) {
      function blocked() {
        if (g.s.climate.event !== e) return 'Crisis passed';
        if (g.s.time < e.ready) return `Ready in ${e.ready - g.s.time}s`;
        return g.s.meat < cost ? `Need ${cost} meat` : '';
      }
      return {label, note, block: blocked(), run() {
        if (blocked()) return false;
        g.s.meat -= cost;
        e.until = Math.min(e.end, g.s.time + seconds);
        e.ready = g.s.time + 32;
        e.sealed = sealed;
        g.log(`${label}. ${status(g).text}`, threats[e.kind].icon);
        return true;
      }};
    }
    return [
      option(threats[e.kind].action, `${e.cost} meat · contain for 24s`, e.cost, 24, false),
      option('Seal tunnels', 'Half income · contain for 14s', 0, 14, true)
    ];
  }
  return {create, step, status, actions};
})();
if (typeof module !== 'undefined') module.exports = Seasons;
