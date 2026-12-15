const Trails=(()=>{
  function create(random){
    const spots=[[16,19],[50,13],[84,19],[85,49],[84,79],[50,84],[16,79],[15,49]];
    const places=[
      {name:'Reed court',ruler:'Queen Sedge',personality:'friendly',power:14,bond:1,
        ambition:'Keep the ford open',story:'“A bridge of living legs spans the creek. Feed our builders and both broods can cross.”'},
      {name:'Thorn keep',ruler:'Baron Flint',personality:'hostile',power:52,bond:-1,
        ambition:'Drive strangers from the thorns',story:'“Look up. Every thorn carries the shell of a trespasser. Why should we spare yours?”'},
      {name:'Amber spire',ruler:'Empress Mica',personality:'ambitious',power:90,
        ambition:'Unite the canopy under one banner',story:'“My daughters will inherit the treetops. Show me an army worthy of marching beside them.”'},
      {name:'Lizard nest',kind:'lizard',power:36,story:'A pale tail curls around a clutch of soft eggs. One careless footstep will wake the mother.'},
      {name:'Carcass',kind:'carcass',power:10,story:'The split belly of a field mouse shelters a feast. Carrion beetles work the other flank.'},
      {name:'Moss bank',power:4,story:'Fat springtails graze in the damp. A scent mark here would guide our hunters home.'},
      {name:'Split acorn',power:7,story:'A crack in the hull leads to a chamber lined with sleeping grubs.'},
      {name:'Silk hollow',power:18,story:'A web catches midges above the path. Its keeper sleeps beneath the bark.'}
    ];
    for(let i=places.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [places[i],places[j]]=[places[j],places[i]];
    }
    const base={known:false,missing:false,owned:false,allied:false,power:0,bond:0};
    const sites=[{...base,name:'Home',x:50,y:49,known:true,owned:true,story:'Every scent trail begins at the nursery.'}];
    places.forEach((place,i)=>{
      const [x,y]=spots[i];
      sites.push({...base,kind:place.ruler?'rival':'wild',...place,x,y,from:0});
    });
    return {sites,missions:[]};
  }

  function dispatch(game,i,scoutId,party={}){
    const s=game.s,{sites,missions}=s.world;
    const scout=s.scouts.find(a=>a.id===scoutId);
    if(!Number.isInteger(scoutId)||!scout||missions.some(m=>m.scoutId===scoutId))return 'Choose an available scout.';
    if(!party||typeof party!=='object'||Array.isArray(party))return 'Choose a valid escort.';
    for(const [k,n] of Object.entries(party)){
      if(!game.army.includes(k)||!Number.isInteger(n)||n<0)return 'Use whole numbers of military units.';
      if(n>game.home(k))return `Not enough ${k} units at home.`;
    }
    const busy=index=>missions.some(m=>m.i===index);
    if(i===-1){
      const open=sites.map((a,index)=>index).filter(j=>j&&!sites[j].known&&!sites[j].missing&&!busy(j));
      if(!open.length)return 'No unexplored trails remain open.';
      i=open[Math.floor(game.random()*open.length)];
    }else if(!Number.isInteger(i)||i<=0||!sites[i]||(!sites[i].known&&!sites[i].missing)){
      return 'Choose a marked trail or explore at random.';
    }
    if(busy(i))return 'Another scout is on that trail.';
    const site=sites[i];
    const target=site.known?site.name:site.missing?'the lost trail':'uncharted ground';
    const lead=party.wasp?10:party.stinger?5:0;
    const duration=Math.max(20,(site.known?32:38)+Math.floor(game.random()*8)-2*scout.xp-lead);
    missions.push({i,until:s.time+duration,started:s.time,party:{...party},scoutId});
    game.log(`${scout.name} set out for ${target}. Expected back in ${duration}s.`,'map');
    return '';
  }

  function store(game,amount){
    const gain=Math.min(amount,Math.max(0,Math.floor(game.meatMax-game.s.meat)));
    game.s.meat+=gain;
    return gain;
  }

  // Only the force committed to this encounter can take casualties.
  function losses(game,force,fraction){
    let left=Math.ceil(Object.values(force).reduce((n,v)=>n+v,0)*fraction);
    const fallen=[];
    for(const k of game.army){
      const n=Math.min(left,force[k]||0);
      if(!n)continue;
      game.s.units[k]-=n;
      fallen.push(`${n} ${k}`);
      left-=n;
    }
    return fallen.length?` Lost ${fallen.join(', ')}.`:'';
  }

  function arrive(game,m){
    const s=game.s,site=s.world.sites[m.i],scout=s.scouts.find(a=>a.id===m.scoutId);
    if(!scout)return;
    const first=!site.known,guarded=site.owned||site.allied;
    const strength=game.fieldPower(m.party);
    const hazard=site.kind==='lizard'?0.45:site.bond<0?0.36:site.personality==='friendly'?0.08:0.2;
    const risk=guarded?0:hazard*(first?1:.6)/(1+scout.xp*.14+strength/site.power);
    const ambushed=game.random()<risk;
    if(ambushed&&!strength){
      if(first)site.missing=true;
      s.scouts.splice(s.scouts.indexOf(scout),1);
      s.units.scout--;
      const where=first?'beyond the last scent mark':`near ${site.name}`;
      game.log(`${scout.name} vanished ${where}. Only a broken trail remains. Send an escort.`,'map');
      return;
    }
    const loss=ambushed?losses(game,m.party,strength<site.power?0.4:0.15):'';
    const recovered=site.missing;
    site.known=true;
    site.missing=false;
    const lead=recovered?'Retraced the lost trail to':first?'Discovered':'Scavenged';
    let report=`${lead} ${site.name}.`;
    if(first&&site.ruler){
      report+=` ${site.ruler} commands the nest. ${site.story}`;
    }else{
      const base=site.kind==='carcass'?125:site.kind==='lizard'?95:40;
      const carriers=Math.min(5,m.party.locust||0)*25;
      const load=base+Math.floor(game.random()*36)+Math.min(200,Math.floor(strength*1.5))+(site.owned?35:0)+carriers;
      report+=` Brought home ${store(game,load)} meat.`;
    }
    scout.xp++;
    scout.history.push(`Day ${s.day}: ${report}${loss}`);
    game.log(`${scout.name}: ${report}${loss}`,first&&site.ruler?'flag':'map');
  }

  function step(game){
    const {missions}=game.s.world;
    for(let j=missions.length-1;j>=0;j--){
      if(missions[j].until<=game.s.time)arrive(game,missions.splice(j,1)[0]);
    }
  }

  function choices(game,i){
    const s=game.s,site=s.world.sites[i],list=[];
    if(!Number.isInteger(i)||!i||!site?.known||site.owned||s.world.missions.some(m=>m.i===i))return list;
    const add=(label,note,block,run)=>list.push({label,note,block,run});
    const need=cost=>s.meat<cost?`Need ${cost} meat.`:'';
    const envoy=s.units.messenger?'':'Hatch a messenger first.';
    if(!site.ruler){
      const cost=35+site.power*2;
      add('Claim trail',`${cost} meat · Safe passage and +35 meat per scavenging trip.`,need(cost),()=>{
        s.meat-=cost;
        site.owned=true;
        game.log(`Our workers marked a safe path through ${site.name}.`,'map');
      });
      return list;
    }
    if(site.allied){
      const supply=60+site.power;
      add('Request supplies',`${supply} meat once per day.`,envoy||(site.sent===s.day?'Already sent today.':s.meat>=game.meatMax?'Stores full.':''),()=>{
        site.sent=s.day;
        game.log(`${site.ruler} sent a column bearing ${store(game,supply)} meat.`,'flag');
      });
      return list;
    }
    const army=Object.fromEntries(game.army.map(k=>[k,game.home(k)]));
    const power=game.fieldPower(army),outmatched=power<site.power;
    const ambitious=site.personality==='ambitious',gift=25+Math.floor(site.power/2);
    add('Send a gift',`${gift} meat · +1 trust (${site.bond}/2).`,envoy||(site.bond>=2?'Trust earned.':need(gift)),()=>{
      s.meat-=gift;
      site.bond++;
      game.log(`${site.ruler} accepted the offering. Trust: ${site.bond}/2.`,'flag');
    });
    add('Form alliance',`Mutual defense, safe passage and daily supplies on request.${ambitious?` Match ${site.power} strength.`:''}`,
      envoy||(site.bond<2?'Earn 2 trust.':ambitious&&outmatched?'Match their army first.':''),()=>{
        site.allied=true;
        game.log(`${site.ruler} pledged her guards to our defense.`,'flag');
      });
    const loot=80+site.power*3,raidPower=Math.ceil(site.power*.55);
    if(!site.raided)add('Raid stores',`${loot} meat · Need ${raidPower} strength. Lose 10% of troops at home and make an enemy.`,
      power<raidPower?'Too few troops at home.':s.meat>=game.meatMax?'Stores full.':'',()=>{
        site.raided=true;
        site.bond=-2;
        site.power+=raidPower;
        game.log(`Seized ${store(game,loot)} meat. ${site.ruler} is arming for revenge.${losses(game,army,.1)}`,'flag');
      });
    add('Attack nest',`Take the trail and ${loot} meat. Strength ${power}/${site.power}. Lose 20% of troops at home.`,
      outmatched?'Too few troops at home.':'',()=>{
        site.owned=true;
        site.bond=0;
        game.log(`${site.name} fell. Our army took ${store(game,loot)} meat.${losses(game,army,.2)}`,'flag');
      });
    return list;
  }

  function actions(game,i){
    // A displayed choice can outlive a deployment or a previous click.
    return choices(game,i).map(({label,note,block})=>({
      label,note,block,run(){
        const current=choices(game,i).find(a=>a.label===label);
        if(current&&!current.block)current.run();
      }
    }));
  }

  return {create,dispatch,step,actions};
})();
if(typeof module!=='undefined')module.exports=Trails;
