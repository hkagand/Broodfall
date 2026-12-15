const Broodfall = ((trails, seasons) => {
  const unit=(name,cost,larvae,job,extra={})=>({name,cost,larvae,job,...extra});
  const producer=(name,cost,larvae,child,need,seconds,limit,job)=>
    unit(name,cost,larvae,job,{child,need,seconds,limit});
  const guard=(name,cost,larvae,post,field,rank,job)=>unit(name,cost,larvae,job,{post,field,rank});
  // Post and field values deliberately diverge: the best escorts make poor sentries.
  const roster={
    drone:unit('Drone',8,1,'Forages for meat.'),
    hatchery:unit('Hatchery',105,4,'Raises larvae and storage.'),
    queen:producer('Queen',90,3,'drone',6,20,1,'Raises drones.'),
    nest:producer('Nest',240,6,'queen',4,120,12,'Raises queens.'),
    highQueen:producer('Greater Queen',620,10,'nest',4,180,36,'Founds nests.'),
    hive:producer('Hive',1400,14,'highQueen',4,240,80,'Raises greater queens.'),
    hiveQueen:producer('Hive Queen',3000,20,'hive',4,320,160,'Founds new hives.'),
    swarmling:guard('Swarmling',12,1,2,1,0,'Cheap perimeter patrol.'),
    stinger:guard('Stinger',26,2,3,5,0,'An aerial lead cuts 5 seconds off a trip, down to 20 seconds.'),
    weaver:guard('Silkweaver',42,3,8,2,5,'A silk barrier at home reduces fungal damage to larva output by 35%.'),
    siphon:guard('Siphon fly',48,3,2,10,10,'Hunts beyond the trails.'),
    locust:guard('Locust',70,4,8,12,18,'Each escort carries 25 extra meat on foraging trips, up to five carriers.'),
    roach:guard('Shellback',82,4,17,5,24,'Holds the tunnel mouth.'),
    matron:guard('Web matron',130,6,26,9,33,'Replaces the nursery barrier with 65% protection from fungal production loss.'),
    centipede:guard('Centipede',150,6,11,32,42,'Leads long expeditions.'),
    wasp:guard('Sun wasp',210,8,25,38,53,'Leads the party instead of a stinger, saving 10 seconds down to 20 seconds.'),
    burrower:guard('Burrower',300,9,54,22,67,'Seals vulnerable tunnels.'),
    titan:guard('Titan beetle',430,12,62,66,82,'Anchors a veteran guard.'),
    scout:unit('Scout',18,2,'Discovers unknown trails.'),
    messenger:unit('Messenger',28,2,'Trades with discovered courts.')
  };
  const army=Object.keys(roster).filter(k=>roster[k].post);
  const chain=Object.keys(roster).filter(k=>roster[k].child);
  const structures=['hatchery','nest','hive'];
  function unitName(k,n=1){
    const name=roster[k].name;
    if(n===1)return name;
    return name.endsWith('y')?name.slice(0,-1)+'ies':name+'s';
  }
  const twins={drone:'twinDrone',swarmling:'twinSwarmling'};
  // Yields include the starting level. Each price buys the following level.
  const price=(meat,larvae,units)=>({meat,larvae,...units});
  const upgrades={
    drone:{name:'Sharper mandibles',yields:[.16,.2,.25,.32],
      costs:[price(70,3),price(175,6),price(420,12)]},
    hatchery:{name:'Nursery chambers',yields:[.11,.15,.2,.26],
      costs:[price(95,4),price(210,8),price(480,14)]},
    queen:{name:'Queen fertility',yields:[1,3,5,8],
      costs:[price(90,4,{drone:2}),price(240,8,{drone:5}),price(560,14,{drone:9})]},
    nest:{name:'Royal cells',yields:[1,2,3,4],
      costs:[price(160,6,{queen:1}),price(360,10,{queen:2}),price(720,16,{queen:3})]},
    highQueen:{name:'Nest founding',yields:[1,2,3,4],
      costs:[price(320,8,{nest:1}),price(680,14,{nest:2}),price(1200,20,{nest:3})]},
    hive:{name:'Queen galleries',yields:[1,2,3,4],
      costs:[price(600,12,{highQueen:1}),price(1050,18,{highQueen:2}),price(1800,24,{highQueen:3})]},
    hiveQueen:{name:'Hive founding',yields:[1,2,3,4],
      costs:[price(1000,16,{hive:1}),price(1800,24,{hive:2}),price(2800,32,{hive:3})]},
    twinDrone:{name:'Twin drones',unit:'drone',yields:[1,2],costs:[price(160,6,{drone:3})]},
    twinSwarmling:{name:'Twin swarmlings',unit:'swarmling',yields:[1,2],costs:[price(180,6,{swarmling:2})]},
    expansion:{name:'Nursery expansion',unit:'hatchery',yields:[0,.2,.4,.6],
      costs:[price(120,5),price(260,9),price(480,15)]}
  };
  function effect(id,value){
    if(id==='drone')return `${value} meat/s`;
    if(id==='hatchery')return `${value} larvae/s`;
    if(id==='expansion')return `+${Math.round(value*100)}% larvae`;
    if(id.startsWith('twin'))return `×${value} per hatch`;
    const {child,seconds}=roster[id];
    return `${value} ${unitName(child,value).toLowerCase()} / ${seconds}s`;
  }
  const traits={
    resin:['Resin walls','Guards gain 25% home defense.','roach'],
    silk:['Silk cradles','Hatcheries produce 30% more larvae.','hatchery'],
    scent:['Trail memory','Escorts gain 25% field strength.','scout'],
    harvest:['Berry cutters','Drones gather 15% more meat.','drone'],
    thrift:['Winter fat','The whole colony eats 20% less.','larva'],
    amber:['Amber vaults','Stores stay fresh three times longer.','meat']
  };
  const sum=(keys,f)=>keys.reduce((total,k)=>total+f(k),0);
  const names=['Pip','Fern','Ash','Lark','Clover','Moth','Flint','Ivy','Thyme','Bracken','Rye','Sage'];
  function found(random){
    const units=Object.fromEntries(Object.keys(roster).map(k=>[k,0]));
    Object.assign(units,{drone:12,hatchery:1,swarmling:2});
    return {time:0,day:1,hp:100,morale:95,drill:0,meat:140,larvae:14,stale:0,
      units,progress:{},scouts:[],serial:0,weights:{},credit:{},reserve:10,
      growth:true,world:trails.create(random),climate:seasons.create(random),
      traits:[],draft:[],wins:[],win:null,lost:null,started:false,
      log:[
        {day:1,text:'The brood has settled beneath the old oak.',icon:'leaf'},
        {day:1,text:'Two swarmlings stand watch.',icon:'flag'},
        {day:1,text:'Hatch a scout in Field to explore the forest.',icon:'map'}
      ]};
  }
  class Game {
    constructor(state,random=Math.random){
      this.random=random;this.s=state??found(random);
      this.s.upgrades??={};
    }
    get army(){return army;}
    log(text,icon='leaf'){
      this.s.log.push({text,icon,day:this.s.day});
      if(this.s.log.length>200)this.s.log.shift();
    }
    get paused(){return !!(this.s.lost||this.s.win||this.s.draft.length);}
    has(k){return this.s.traits.includes(k);}
    get pop(){return sum(Object.keys(roster),k=>structures.includes(k)?0:this.s.units[k]);}
    get census(){
      return Object.keys(roster).map(key=>{
        const total=this.s.units[key],home=this.home(key);
        const group=structures.includes(key)?'Structures':army.includes(key)?'Soldiers':
          key==='scout'||key==='messenger'?'Field':'Brood';
        return {key,total,home,away:total-home,group};
      });
    }
    get land(){return this.s.world.sites.filter(a=>a.owned).length;}
    get allies(){return this.s.world.sites.filter(a=>a.allied).length;}
    home(k){
      const away=sum(this.s.world.missions,m=>k==='scout'?1:m.party[k]||0);
      return this.s.units[k]-away;
    }
    output(k){
      return upgrades[k]?.yields?.[this.s.upgrades[k]??0]??0;
    }
    hatchYield(k){return twins[k]?this.output(twins[k]):1;}
    get landBonus(){return .16*(this.land-1)+this.output('expansion');}
    broodRate(k){
      return this.s.units[k]*this.output(k)/roster[k].seconds;
    }
    // Estimate at current rates only. Do not assume future orders, missions or land claims.
    upgradeWait(k,missing,meatRate){
      if(k==='meat')return meatRate>0?missing/meatRate:Infinity;
      if(k==='larvae')return missing/this.larvaRate;
      const parent=chain.find(p=>roster[p].child===k);
      if(!parent||!this.s.growth||!this.s.meat||!this.s.units[parent])return Infinity;
      if(this.s.units[k]+missing>Math.ceil(this.range/roster[parent].limit))return Infinity;
      return (missing-(this.s.progress[parent]||0))/this.broodRate(parent);
    }
    quote(id,meatRate=this.meatRate){
      const {name,unit=id,yields,costs}=upgrades[id];
      const level=this.s.upgrades[id]??0,max=costs.length;
      const current=effect(id,yields[level]),next=level===max?'Max':effect(id,yields[level+1]);
      const cost={...costs[level]};
      const info={id,unit,name,level,max,current,next,cost};
      if(level===max)return {...info,block:'Max level.',progress:1,eta:null};

      // Ownership, territory and the last forager are prerequisites, never payments.
      const needs={...cost};
      if(id===unit)needs[unit]=1;
      if(id==='expansion')needs.land=level+2;
      if(cost.drone)needs.drone++;
      const reasons=[];
      let progress=1,wait=0;
      for(const [k,n] of Object.entries(needs)){
        const have=k==='land'?this.land:k==='meat'||k==='larvae'?this.s[k]:this.home(k);
        if(have>=n)continue;
        progress=Math.min(progress,have/n);
        const storage=k==='meat'&&n>this.meatMax||k==='larvae'&&n>this.larvaMax;
        const label=roster[k]?unitName(k,n).toLowerCase():k;
        const note=k==='drone'&&cost.drone?' (keep 1)':army.includes(k)?' at home':'';
        reasons.push(storage?`${k} storage`:`${n} ${label}${note}`);
        wait=storage?Infinity:Math.max(wait,this.upgradeWait(k,n-have,meatRate));
      }
      const block=this.paused?'Resolve the current event.':reasons.length?`Need ${reasons.join(', ')}.`:'';
      const depleted=meatRate<0&&this.s.meat+meatRate*Math.ceil(wait)<cost.meat;
      const eta=this.paused||depleted||!Number.isFinite(wait)?null:Math.ceil(wait);
      return {...info,block,progress,eta};
    }
    get upgrades(){
      const rate=this.meatRate;
      return Object.keys(upgrades).map(id=>this.quote(id,rate));
    }
    upgrade(id){
      if(typeof id!=='string'||!Object.hasOwn(upgrades,id))return false;
      const {block,cost,level,name,next}=this.quote(id);
      if(block)return false;
      const s=this.s;
      for(const [k,n] of Object.entries(cost)){
        if(k==='meat'||k==='larvae')s[k]-=n;
        else s.units[k]-=n;
      }
      s.upgrades[id]=level+1;s.stale=0;
      this.log(`${name} ${level+1}: ${next}.`,'egg');
      return true;
    }
    get training(){return 1+Math.floor(this.s.drill/20)*.06;}
    fieldPower(party){
      return Math.floor(sum(army,k=>(party[k]||0)*roster[k].field)*this.training*(this.has('scent')?1.25:1));
    }
    get defense(){
      return Math.floor(sum(army,k=>this.home(k)*roster[k].post)*this.training*(this.has('resin')?1.25:1))+this.allies*12;
    }
    get weather(){return seasons.status(this);}
    get demand(){
      const enemies=this.s.world.sites.filter(a=>a.known&&!a.owned&&a.bond<0).length;
      return Math.ceil(this.pop*.18+this.land+enemies*6+this.weather.danger*.4);
    }
    get meatMax(){return 140+this.land*140+this.s.units.hatchery*280;}
    get larvaMax(){return 24+this.s.units.hatchery*12+this.land*4;}
    get staleLimit(){return this.has('amber')?180:60;}
    get spoiled(){return this.s.stale>=this.staleLimit;}
    get larvaRate(){
      return this.output('hatchery')*this.s.units.hatchery*(1+this.landBonus)*this.weather.larvae*
        (this.has('silk')?1.3:1)*(this.spoiled?.55:1);
    }
    get range(){return 55+this.land*95+this.s.units.hatchery*24;}
    get income(){
      const workers=this.s.units.drone,range=this.range;
      const effective=workers<=range?workers:range+Math.sqrt(workers-range);
      return effective*this.output('drone')*(.45+.0055*this.s.morale)*this.weather.income*(this.has('harvest')?1.15:1);
    }
    get upkeep(){
      const extra=sum(army,k=>this.s.units[k]*roster[k].cost*.00065);
      return (.18+this.pop*.044+extra+this.s.units.hatchery*.05)*this.weather.upkeep*(this.has('thrift')?.8:1);
    }
    get meatRate(){return this.income-this.upkeep;}
    get moodTarget(){
      const safety=Math.min(1,this.defense/this.demand);
      const stress=Math.max(0,this.pop/this.range-1)*35;
      return Math.max(0,Math.round(35+65*safety-stress-(this.spoiled?12:0)-(this.s.meat<1?30:0)));
    }
    get drillRate(){
      const strength=sum(army,k=>this.home(k)*roster[k].post);
      return strength?Math.min(.125,.04+strength*.0015):0;
    }
    train(){
      const s=this.s;
      if(this.paused||s.drill>=100||!this.drillRate||s.meat<60||s.time<(s.nextDrill||0))return false;
      s.meat-=60;s.stale=0;s.drill=Math.min(100,s.drill+5);s.nextDrill=s.time+60;
      this.log('The home guard completed a drill. +5 training.','flag');return true;
    }
    room(k){
      const n=this.s.units[k];
      if(k==='hatchery')return 1+2*this.land-n;
      if(k==='scout')return 12-n;
      if(k==='messenger')return 1-n;
      return Infinity;
    }
    block(k,n=1){
      const u=roster[k],s=this.s;
      if(this.paused)return 'Resolve the current event.';
      if(!Object.hasOwn(roster,k)||!Number.isSafeInteger(n)||n<1)return 'Invalid quantity.';
      if(s.drill<u.rank)return `Requires ${u.rank} training. Keep guards at home or drill.`;
      if(this.room(k)<n)return k==='hatchery'?'Claim land for more hatchery sites.':'No more roles available.';
      if(u.child&&s.units[u.child]<n*u.need+(u.child==='drone'?1:0))
        return `Need ${n*u.need} ${unitName(u.child,n*u.need)}${u.child==='drone'?' and one remaining forager':''}.`;
      if(s.meat<u.cost*n)return this.meatMax<u.cost?'Build hatcheries or claim land to raise storage.':`Need ${n*u.cost} meat.`;
      if(s.larvae<u.larvae*n)return `Need ${n*u.larvae} larvae.`;
      return '';
    }
    max(k){
      const u=roster[k];
      if(this.block(k))return 0;
      const prior=u.child?Math.floor((this.s.units[u.child]-(u.child==='drone'?1:0))/u.need):Infinity;
      return Math.min(this.room(k),prior,Math.floor(this.s.meat/u.cost),Math.floor(this.s.larvae/u.larvae));
    }
    hatch(k,n=1,automatic=false){
      if(this.block(k,n))return false;
      const s=this.s,u=roster[k];
      s.meat-=n*u.cost;s.larvae-=n*u.larvae;s.stale=0;
      if(u.child)s.units[u.child]-=n*u.need;
      const born=n*this.hatchYield(k);
      s.units[k]+=born;
      if(k==='scout')for(let i=0;i<n;i++){
        const id=++s.serial;
        s.scouts.push({id,name:names[(id-1)%12]+(id>12?` ${Math.ceil(id/12)}`:''),xp:0,history:[]});
      }
      if(!automatic)this.log(`${u.name} ×${born} joined the colony.`,'egg');
      return true;
    }
    allocate(k,weight){
      if(this.paused||!Object.hasOwn(roster,k)||!Number.isInteger(weight)||weight<0||weight>10)return false;
      this.s.weights[k]=weight;this.s.credit={};return true;
    }
    autoHatch(){
      const {weights,credit,meat,reserve}=this.s;
      const eligible=Object.keys(weights).filter(k=>weights[k]&&!this.block(k)&&
        meat-roster[k].cost>=this.meatMax*reserve/100);
      if(!eligible.length)return;
      // Weighted fair turns; an unaffordable brood never stalls the queue.
      for(const k of eligible)credit[k]=(credit[k]||0)+weights[k];
      const next=eligible.reduce((a,b)=>credit[a]>=credit[b]?a:b);
      credit[next]-=sum(eligible,k=>weights[k]);
      this.hatch(next,1,true);
    }
    brood(){
      const {units,progress}=this.s;
      if(!this.s.growth||this.s.meat<=0)return;
      // Work from the bottom up: newborn producers start work on the next tick.
      for(const k of chain){
        const {child,limit}=roster[k];
        const room=Math.ceil(this.range/limit)-units[child];
        if(!units[k]||room<=0)continue;
        const work=(progress[k]||0)+this.broodRate(k);
        const born=Math.floor(work+1e-9);
        units[child]+=Math.min(room,born);progress[k]=Math.max(0,work-born);
      }
    }
    evolve(k){
      const s=this.s;
      if(!s.draft.includes(k))return;
      s.traits.push(k);s.draft=[];
      this.log(`Mutation inherited: ${traits[k][0]}.`,'leaf');
    }
    get paths(){
      const courts=this.s.world.sites.filter(a=>a.ruler);
      return {
        Dominion:courts.every(a=>a.owned)&&this.land>=6,
        Federation:courts.every(a=>a.allied),
        Evolution:this.s.units.hiveQueen>0&&this.s.traits.length>=3,
        Endurance:this.s.day>=33
      };
    }
    continueRun(){this.s.win=null;}
    check(){
      const s=this.s;
      if(s.hp<=0){
        s.hp=0;s.lost=s.meat<=0?'Starvation emptied the chambers.':`${this.weather.title} overwhelmed the last chambers.`;
        return;
      }
      for(const [path,ready] of Object.entries(this.paths)){
        if(!ready||s.wins.includes(path))continue;
        s.wins.push(path);s.win=path;
        this.log(`${path} achieved on day ${s.day}.`,'crown');break;
      }
    }
    tick(seconds=1){
      const s=this.s;
      for(let i=0;i<Math.floor(seconds)&&!this.paused;i++){
        s.time++;s.day=1+Math.floor(s.time/60);
        trails.step(this);seasons.step(this);
        if(s.hp<=0){this.check();break;}
        const before=this.spoiled;
        s.stale=s.meat>=.85*this.meatMax?s.stale+1:0;
        if(!before&&this.spoiled)this.log('Stale stores slow the nursery. Spend meat to clear them.','leaf');
        s.morale+=Math.sign(this.moodTarget-s.morale)*Math.min(1,Math.abs(this.moodTarget-s.morale));
        const previous=s.drill;
        s.drill=Math.min(100,s.drill+this.drillRate);
        for(const k of army)if(previous<roster[k].rank&&s.drill>=roster[k].rank)
          this.log(`${roster[k].name} training unlocked.`,'flag');
        s.meat=Math.max(0,Math.min(this.meatMax,s.meat+this.meatRate));
        s.larvae=Math.min(this.larvaMax,s.larvae+this.larvaRate);
        if(!s.meat)s.hp=Math.max(0,s.hp-1.2);
        else if(!this.weather.active&&s.morale>=70)s.hp=Math.min(100,s.hp+.035);
        if(!s.hp){this.check();break;}
        this.brood();
        if(s.time%3===0)this.autoHatch();
        if(s.time%60===0){
          // Workers age out; a larger colony needs a functioning replacement chain.
          if(s.units.drone>20)s.units.drone-=Math.floor(s.units.drone*.04);
          if(s.time%300===0&&s.traits.length<Object.keys(traits).length){
            const pool=Object.keys(traits).filter(k=>!this.has(k));
            while(pool.length&&s.draft.length<3)s.draft.push(pool.splice(Math.floor(this.random()*pool.length),1)[0]);
          }
        }
        this.check();
      }
    }
  }
  return {Game,roster,army,chain,traits,unitName};
})(typeof module==='undefined'?Trails:require('./trails'),typeof module==='undefined'?Seasons:require('./seasons'));
if(typeof module!=='undefined')module.exports=Broodfall;
