const DAY = 30;
const UNITS = {
  drone:     {name:'Drone', cost:10, larvae:1, job:'Gathers meat for the colony.'},
  soldier:   {name:'Soldier', cost:18, larvae:2, job:'Defends the nest and leads raids.'},
  scout:     {name:'Scout', cost:12, larvae:1, job:'Explores and scavenges territory.'},
  messenger: {name:'Messenger', cost:15, larvae:2, job:'Negotiates with rival colonies.'}
};
const TRAITS = {
  jaws:['Serrated jaws','Each drone gathers 0.3 more meat per second.','meat'],
  silk:['Silk cradles','Double larva production and gain 10 larvae now.','larva'],
  armor:['Iron carapace','Soldiers count twice in defense and conquest.','soldier'],
  scent:['Shared scent','One gift secures an alliance. Allies give twice the defense.','messenger'],
  wings:['Amber wings','Scout trips take half the time and bring 20 extra meat.','scout'],
  heart:['Royal jelly','Heal 40 health now. Automatically recover 8 health each dawn.','crown']
};
function newColony() {
  return {
    elapsed:0, day:1, started:false, hp:100, meat:80, larvae:12,
    units:{drone:5,soldier:2,scout:0,messenger:0},traits:[],missions:[],
    sites:[
      {name:'The Hollow',x:49,y:50,owned:true,known:true},
      {name:'Moss bank',x:27,y:28,from:0},
      {name:'Briar nest',x:73,y:29,from:0,ruler:'Queen Vessa',power:5,bond:0,story:'Our larders are empty. Have you come to trade?'},
      {name:'Amber glen',x:72,y:71,from:0},
      {name:'Reed court',x:26,y:72,from:0,ruler:'Queen Iris',power:7,bond:0,story:'Stand with us through the frost, and we’ll guard your river crossing.'},
      {name:'Old willow',x:50,y:14,from:1},
      {name:'Fern ridge',x:50,y:86,from:3}
    ],
    log:[
      {day:1,icon:'leaf',text:'The queen has founded a new colony.'},
      {day:1,icon:'nest',text:'5 drones and 2 soldiers have settled in the nest.'},
      {day:1,icon:'map',text:'Hatch a scout to explore nearby territory.'}
    ], event:null,end:null
  };
}
class Colony {
  constructor(state=newColony(),random=Math.random){this.s=state;this.random=random;}
  get pop(){return Object.values(this.s.units).reduce((a,b)=>a+b,0);}
  get land(){return this.s.sites.filter(a=>a.owned).length;}
  get allies(){return this.s.sites.filter(a=>a.allied).length;}
  get cap(){return 16+6*(this.land-1);}
  has(t){return this.s.traits.includes(t);}
  get strength(){return this.s.units.soldier*(this.has('armor')?2:1);}
  get defense(){return this.strength+this.allies*(this.has('scent')?6:3);}
  get income(){return this.s.units.drone*(this.has('jaws')?1:.7)+this.allies*.5;}
  get upkeep(){return .9+this.pop*.2;}
  get meatRate(){return Math.round((this.income-this.upkeep)*10)/10;}
  get larvaRate(){return (.1+this.land*.1)*(this.has('silk')?2:1);}
  get scouts(){return this.s.units.scout-this.s.missions.length;}
  get winterReady(){return this.land+this.allies>=3&&this.s.meat>=120;}
  get threat(){
    const day=[4,7,9].find(d=>d>this.s.day);
    return day?{day,power:({4:5,7:9,9:13})[day]+this.hostiles}:null;
  }
  get hostiles(){return this.s.sites.filter(a=>a.bond<0&&!a.owned).length*2;}
  log(text,icon='leaf'){
    this.s.log.push({day:this.s.day,text,icon});
    if(this.s.log.length>150)this.s.log.shift();
  }
  limit(cause){
    const s=this.s;
    s.meat=Math.min(180,Math.max(0,s.meat));
    s.larvae=Math.min(30,Math.max(0,s.larvae));
    s.hp=Math.min(100,Math.max(0,s.hp));
    if(s.hp===0&&!s.end){
      const death={
        raid:'The queen fell in a raid. More soldiers or an alliance could have held the line.',
        beetle:'The queen died shielding the workers from the beetle.',
        mold:'The queen could not survive the mold in the larder.',
        predator:'The queen fell protecting the entrance from the spider.'
      };
      this.finish(false,death[cause]??'The queen starved. Grow your drone workforce before fielding a large army.');
    }
  }
  finish(won,reason){
    this.s.end={won,reason};this.s.event=null;
    this.log(won?'The colony survived the first frost.':'Your colony has fallen.',won?'crown':'snow');
  }
  maxHatch(k){return Math.min(this.cap-this.pop,Math.floor(this.s.larvae/UNITS[k].larvae),Math.floor(this.s.meat/UNITS[k].cost));}
  hatch(k,n){
    const s=this.s;
    if(s.event||s.end||!Number.isInteger(n)||n<1||n>this.maxHatch(k))return false;
    s.meat-=n*UNITS[k].cost;s.larvae-=n*UNITS[k].larvae;s.units[k]+=n;
    this.log(`Hatched ${n} ${k}${n===1?'':'s'}.`+(k==='scout'?' Open Territory to send a scout.':''),'egg');
    return true;
  }
  mission(i){return this.s.missions.find(m=>m.i===i);}
  // The action list also drives the UI so disabled reasons match the simulation.
  actions(i) {
    const s=this.s,a=s.sites[i],list=[];
    const add=(label,note,block,run)=>list.push({label,note,block,run});
    if(i===0||s.end||s.event)return list;
    if(this.mission(i))return list;
    const scout=this.scouts<1?'Requires an available scout':'';
    const envoy=!s.units.messenger?'Hatch a messenger first':'';
    const trip=()=>{
      s.missions.push({i,until:s.elapsed+duration});
      this.log(`A scout set out for ${a.name}.`,'map');
    };
    const duration=(a.known?12:8)/(this.has('wings')?2:1);
    if(!a.known){
      add('Send scout',`Explore this trail in ${duration} seconds.`,!s.sites[a.from].known?'Explore the connecting trail first':scout,trip);
    } else if(a.ruler&&!a.owned){
      if(!a.allied) {
        const gifts=this.has('scent')?2:1;
        add('Send a gift',`15 meat · +${gifts} trust. At 2 trust, form an alliance.`,envoy||(s.meat<15?'Need 15 meat':''),()=>{
          s.meat-=15;a.bond+=gifts;
          if(a.bond>=2){
            a.allied=true;
            this.log(`${a.ruler} pledged her guards. +1 winter shelter.`,'flag');
          } else this.log(`${a.ruler} accepted your gift. Trust: ${a.bond}/2.`,'flag');
        });
        add('Attack the nest',`Need ${a.power} strength (yours: ${this.strength}). Win the land and 50 meat. Lose 2 soldiers.`,this.strength<a.power?'Train more soldiers':'',()=>{
          s.units.soldier-=2;a.owned=true;s.meat+=50;
          this.log(`You captured ${a.name}. Two soldiers fell.`,'flag');
        });
        if(!a.raided)add('Raid their stores','Steal 40 meat. Lose 1 soldier. Trust falls to −1 and raids gain 2 strength.',s.units.soldier<2?'Requires 2 soldiers':'',()=>{
          s.units.soldier--;a.bond=-1;a.raided=true;s.meat+=40;this.log(`${a.ruler} swore vengeance for the raid.`,'flag');
        });
      } else {
        add('Request supplies','Your ally sends 35 meat once per day.',envoy||(a.sent===s.day?'Already supplied today':''),()=>{
          s.meat+=35;a.sent=s.day;this.log(`${a.ruler} sent 35 meat.`,'flag');
        });
      }
    } else {
      if(!a.owned)add('Establish outpost','30 meat · +6 population space, +0.1 larvae/s and a winter shelter.',s.meat<30?'Need 30 meat':'',()=>{
        s.meat-=30;a.owned=true;this.log(`Claimed ${a.name}. The nursery grows.`,'map');
      });
      add('Scavenge',`${duration} seconds · Find 25–45 meat. A predator may follow.`,scout,trip);
    }
    return list;
  }
  act(i,j) {
    const a=this.actions(i)[j];
    if(!a||a.block)return false;
    a.run();this.limit();return true;
  }
  arrive(m){
    const s=this.s,a=s.sites[m.i],first=!a.known;
    a.known=true;
    if(first&&a.ruler) {
      this.log(`Scouts made contact with ${a.ruler} at ${a.name}.`,'flag');
      s.event={type:'contact',site:m.i};return;
    }
    const food=(first?15:25+Math.floor(this.random()*21))+(this.has('wings')?20:0);
    const gain=Math.min(food,180-Math.floor(s.meat));s.meat+=food;
    this.log(`${first?'Discovered':'Scavenged'} ${a.name}. Stored ${gain} meat.`,'map');
    if(!first&&this.random()<.25)s.event={type:'predator'};
  }
  dawn(){
    const s=this.s;
    s.day++;
    if(this.has('heart'))s.hp=Math.min(100,s.hp+8);
    if(s.day===10){
      const lack=[];
      if(s.meat<120)lack.push(`${120-Math.floor(s.meat)} more meat`);
      if(this.land+this.allies<3)lack.push(`${3-this.land-this.allies} more shelter(s)`);
      this.finish(this.winterReady,lack.length?`Winter came. You needed ${lack.join(' and ')} to keep the brood warm.`:'Three shelters and full larders kept the brood alive through the long freeze.');
    } else if([3,6].includes(s.day)) {
      const pool=Object.keys(TRAITS).filter(t=>!this.has(t)),options=[];
      while(options.length<3)options.push(pool.splice(Math.floor(this.random()*pool.length),1)[0]);
      s.event={type:'mutation',options};
    } else if([4,7,9].includes(s.day)){
      s.event={type:'raid',power:({4:5,7:9,9:13})[s.day]+this.hostiles};
    } else {
      const pool=['flood','mold','beetle'].filter(k=>!s.disasters?.includes(k));
      const type=pool[Math.floor(this.random()*pool.length)];
      (s.disasters??=[]).push(type);s.event={type};
    }
  }
  tick(dt) {
    const s=this.s;
    if(s.end||s.event||dt<=0)return;
    const step=Math.min(dt,s.day*DAY-s.elapsed);
    s.elapsed+=step;
    s.meat+=this.meatRate*step;s.larvae+=this.larvaRate*step;
    if(s.meat<=0&&this.meatRate<=0)s.hp-=step*4;
    this.limit();
    if(s.end)return;
    if(s.elapsed>=s.day*DAY)this.dawn();
    else {
      const i=s.missions.findIndex(m=>m.until<=s.elapsed);
      if(i!==-1)this.arrive(s.missions.splice(i,1)[0]);
    }
    this.limit();
  }
  encounter(){
    const s=this.s,e=s.event,choices=[];
    const offer=(label,note,run,block='',art='')=>choices.push({label,note,run,block,art});
    const result=(title,text,art)=>({title,text,art,choices});
    const food=n=>s.meat>=n?'':`Need ${n} meat`;
    const troop=n=>s.units.soldier>=n?'':`Need ${n} soldiers`;
    switch(e.type){
      case 'contact': {
        const a=s.sites[e.site];
        offer('Offer a truce','10 meat · Start with 1 trust.',()=>{s.meat-=10;a.bond=1;},food(10));
        offer('Keep your distance','Open Diplomacy later to negotiate or raid.',()=>{});
        return result(a.ruler,`“${a.story}”`,'messenger');
      }
      case 'mutation':
        for(const t of e.options) {
          const [name,note,art]=TRAITS[t];
          offer(name,note,()=>{s.traits.push(t);if(t==='heart')s.hp+=40;if(t==='silk')s.larvae+=10;},'',art);
        }
        return result('A new generation','Choose one mutation. It lasts until the end of this run.','larva');
      case 'raid': {
        const hit=Math.max(0,e.power-this.defense)*10;
        offer('Hold the line',hit?`The queen loses ${hit} health.`:'Repel the raid without losses. Gain 25 meat.',()=>{s.hp-=hit;if(!hit)s.meat+=25;});
        if(hit)offer('Abandon the larder','Lose 65 meat and escape unharmed.',()=>{s.meat-=65;},food(65));
        return result('A raid at dawn',`Invaders pour through the tunnels. Their strength is ${e.power}. Your soldiers and allies provide ${this.defense} defense.`,'soldier');
      }
      case 'flood':
        offer('Bank the tunnels','Spend 25 meat to feed the repair crew.',()=>{s.meat-=25;},food(25));
        offer('Flood the nursery','Lose up to 8 larvae.',()=>{s.larvae-=8;});
        return result('The river rises','Rain has filled an old burrow. The first drops are falling into the nursery.','land');
      case 'mold':
        offer('Burn the stores','Discard half your meat.',()=>{s.meat/=2;});
        offer('Let the queen feed','Save the meat. Lose 25 queen health.',()=>{s.hp-=25;});
        return result('A bitter harvest','A white mold covers the larder. Only the queen can digest the spores.','meat');
      case 'beetle':
        offer('Bring it down','Gain 60 meat at the cost of 1 soldier.',()=>{s.meat+=60;s.units.soldier--;},troop(1));
        offer('Shelter under the roots','One drone is caught outside.',()=>{s.units.drone--;},s.units.drone?'':'Need a drone');
        offer('Shield the workers','Lose 15 queen health.',()=>{s.hp-=15;});
        return result('A trembling canopy','A wounded stag beetle has crashed into the foraging trail.','drone');
      case 'predator':
        offer('Sacrifice a guard','Lose 1 soldier.',()=>{s.units.soldier--;},troop(1));
        offer('Lure it away','Give up 20 meat.',()=>{s.meat-=20;},food(20));
        offer('Block the entrance','Lose 20 queen health.',()=>{s.hp-=20;});
        return result('Followed home','A hungry spider followed the scout back to the nest.','scout');
    }
  }
  choose(j){
    if(!this.s.event)return;
    const e=this.encounter(),c=e.choices[j];
    if(!c||c.block)return;
    const cause=this.s.event.type;
    c.run();this.log(`${e.title}: ${c.label}.`,'leaf');this.s.event=null;this.limit(cause);
    const r=this.threat;
    if(!this.s.end&&r?.day===this.s.day+1&&['mutation','beetle','mold','flood'].includes(cause)){
      this.log(`Raid tomorrow! Strength ${r.power} against your ${this.defense} defense.`,'flag');
    }
  }
}
if(typeof module!=='undefined')module.exports={Colony,DAY};
