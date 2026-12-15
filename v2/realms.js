// Classic script: the host owns navigation, the game clock and all dialog actions.
const Realms=(()=>{
  const action=(key,label,glyph,main=false)=>`<button type="button" data-action="${key}"${main?' class="realm-gold"':''}>${icon(glyph)}<span>${label}</span></button>`;
  const find=(root,selector)=>root.querySelector(selector);
  function write(root,selector,value){
    const node=find(root,selector);
    if(node.textContent!==value)node.textContent=value;
  }

  // Two stills from the oak: a flooded clearing and the deep amber nursery.
  // Paint only on entry; neither the backdrop nor its lights depend on world sites.
  function landscape(canvas,forest){
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    function box(x,y,w,h,fill){
      ctx.fillStyle=fill;
      ctx.fillRect(Math.round(x),Math.round(y),w,h);
    }
    function glow(x,y,r,tint){
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,tint);g.addColorStop(1,'transparent');
      box(x-r,y-r,r*2,r*2,g);
    }
    if(forest){
      ctx.drawImage(base,64,0,352,86,0,0,384,165);
      for(let y=165;y<216;y++){
        const ripple=Math.round(Math.sin(y*1.7)*3+Math.cos(y*.5)*2);
        ctx.drawImage(canvas,0,329-y,384,1,ripple,y,384,1);
        box((y*79)%380,y,3+y%13,1,'#8bf1e990');
      }
      box(0,165,384,51,'#071f37a8');
      box(0,0,384,216,'#07182876');
      // A pair of long, fork-tailed standards against the trees.
      for(const x of [39,345]){
        for(let i=-12;i<=12;i++){
          const edge=Math.abs(i),h=102+edge;
          box(x+i,0,1,h,edge===11?'#c18b43':i%5===0?'#285359':'#1a4449');
          box(x+i,h-4,1,2,'#d89f52');
          box(x+i,70+edge,1,1,'#cf9552');
          box(x+i,70-edge,1,1,'#cf9552');
          if(edge<4)box(x+i,65+edge,1,11-edge*2,'#ffda8d');
        }
        box(x-15,31,31,2,'#87552f');box(x-16,30,33,1,'#efc370');
      }
    }else{
      ctx.drawImage(base,146,123,188,106,0,0,384,216);
      box(0,0,384,216,'#140f23a6');
      // Amber drops cling to the roots along both walls of the chamber.
      for(const [x,y,r] of [[22,95,7],[49,71,4],[68,50,3],[304,54,3],[329,84,6],[352,72,3],[370,123,8]]){
        box(x-1,0,2,y,'#35202a');box(x,0,1,y,'#9c5838');
        glow(x,y,6*r,'#ff7d2280');
        for(let i=-r;i<=r;i++){
          const h=Math.round(Math.sqrt(r*r-i*i));
          box(x+i,y-h*2,1,3*h+1,i<0?'#efa232':'#b95827');
          if(h>2)box(x+i,y-h,1,h,i<-1?'#ffe692':'#ffbd46');
        }
        box(x-2,y-r,2,3,'#fff7ba');
      }
    }
    for(let i=1;i<=88;i++){
      const x=i*149%384,y=(i*i*13+i*19)%158+12;
      glow(x,y,3+i%5,forest?'#98f8b05c':'#ff9b3a61');
      box(x,y,1,1,i%3?'#ffea989c':'#fffbcd');
    }
  }

  function diplomacy(){
    return `<p class="realm-intro">A messenger can win the trust of other courts. Each ally adds 12 home defense.</p>
      <div class="realm-silence">
        <div class="realm-compass" aria-hidden="true">
          <svg viewBox="0 0 320 150" fill="none" stroke="currentColor">
            <circle cx="160" cy="75" r="65" stroke-dasharray="1 5.38" stroke-width="5"/>
            <circle cx="160" cy="75" r="59"/>
            <path d="M7 75h94m118 0h94M160 2v22m0 102v22M83 75l8-4 8 4-8 4zM221 75l8-4 8 4-8 4z"/>
            <path d="M12 116Q42 85 64 95T123 110M200 44Q242 67 262 41T310 27" stroke-dasharray="3 5" stroke-width="2"/>
          </svg>${art('messenger')}
        </div>
        <h3>No courts in sight</h3>
        <p>Send a scout beyond the scent marks to find a neighboring colony.</p>
      </div>
      <div class="realm-courts"></div>
      <div class="realm-actions">
        ${action('party:-1','Explore','leaf',true)}
        ${action('field','Hatch a scout','egg')}
        ${action('unit:messenger','Hatch a messenger','flag')}
        ${action('territory','Territory','nest')}
        ${action('journal','Scout journal','book')}
      </div>`;
  }

  const portraits={friendly:'queen',hostile:'titan',ambitious:'hiveQueen'};
  function addCourt(list,site,index){
    const court=document.createElement('article');
    court.className='realm-court';
    court.dataset.site=index;
    court.dataset.temper=site.personality;
    court.innerHTML=`<div class="realm-seal">${art(portraits[site.personality]||'messenger')}</div>
      <small></small><h3></h3><b></b><p></p>
      ${action('site:'+index,'Visit court','right')}`;
    list.append(court);paint(court);
    return court;
  }
  function refreshCourts(root,s){
    const {sites,missions}=s.world,list=find(root,'.realm-courts');
    for(const el of [...list.children]){
      const site=sites[el.dataset.site];
      if(!site?.known||!site.ruler)el.remove();
    }
    sites.forEach((site,i)=>{
      if(!site.known||!site.ruler)return;
      const court=find(list,`[data-site="${i}"]`)||addCourt(list,site,i);
      const mission=missions.find(m=>m.i===i);
      const status=site.owned?'Conquered':site.allied?'Allied':`Trust ${site.bond}/2`;
      const visit=mission?`On trail · ${mission.until-s.time}s`:site.owned?'Scavenge':
        site.allied?(site.sent===s.day?'Supplies sent · Visit':'Request supplies'):'Visit court';
      court.classList.toggle('realm-allied',site.allied);
      write(court,'small',site.name);
      write(court,'h3',site.ruler);
      write(court,'b',`${site.personality} · ${status}`);
      write(court,'p',`Ambition: ${site.ambition}.`);
      write(court,'button span',visit);
    });
    const empty=!list.childElementCount;
    list.hidden=empty;
    find(root,'.realm-silence').hidden=!empty;
    find(root,'[data-action="field"]').hidden=!!s.units.scout;
    find(root,'[data-action="unit:messenger"]').hidden=empty||!!s.units.messenger;
    const explore=find(root,'[data-action="party:-1"]');
    explore.hidden=!sites.some((a,i)=>!a.known&&!a.missing&&!missions.some(m=>m.i===i));
    const journal=find(root,'[data-action="journal"]');
    journal.hidden=!s.units.scout;
    write(journal,'span',missions.length?`Scout journal · ${missions.length} away`:'Scout journal');
  }

  function mutations(){
    return `<p class="realm-intro">Every five days, choose a trait for the brood to keep.</p>
      <div class="realm-cycle">
        <div><b></b><span></span></div>
        <progress max="300" value="0" aria-label="Progress to next inheritance"></progress>
      </div>
      <div class="realm-tree">
        <div class="realm-heart" aria-hidden="true">
          <svg viewBox="0 0 200 300" preserveAspectRatio="none" fill="none" stroke="currentColor">
            <path d="M0 50C68 50 36 150 100 150S132 50 200 50M0 150H200M0 250C68 250 36 150 100 150S132 250 200 250"/>
            <path d="M0 44C65 44 51 102 100 102S135 44 200 44M0 256C65 256 51 198 100 198S135 256 200 256" opacity=".45"/>
            <path d="M100 4L94 20L100 36L106 20ZM100 296L94 280L100 264L106 280ZM100 36V264"/>
          </svg>
          <div class="realm-amber">${art('larva')}</div>
        </div>
        ${Object.entries(traits).map(([key,[name,effect,pic]])=>`
          <article data-trait="${key}">
            <div class="realm-seal">${art(pic)}</div>
            <div><small></small><h3>${name}</h3><p>${effect}</p></div>
          </article>`).join('')}
      </div>
      <div class="realm-actions">${action('goals','Paths to victory','crown')}</div>`;
  }
  function refreshLineage(root,s){
    const total=Object.keys(traits).length,full=s.traits.length===total;
    const ready=!!s.draft.length,elapsed=s.time%300;
    const day=s.day+5-(s.day-1)%5;
    write(root,'.realm-cycle b',full?'Lineage complete':ready?'Choose a mutation':`Next inheritance · Day ${day}`);
    write(root,'.realm-cycle span',`${s.traits.length} / ${total} inherited`);
    find(root,'progress').value=ready||full?300:elapsed;
    for(const node of root.querySelectorAll('[data-trait]')){
      const key=node.dataset.trait,rank=s.traits.indexOf(key);
      node.classList.toggle('realm-inherited',rank!==-1);
      write(node,'small',rank!==-1?`Active · Generation ${rank+1}`:s.draft.includes(key)?'Offered':'Dormant');
    }
  }

  function refresh(){
    const root=find($('other'),'.realm');
    if(!root)return;
    if(root.dataset.realm==='diplomacy')refreshCourts(root,game.s);
    else refreshLineage(root,game.s);
  }
  function open(v){
    const host=$('other'),forest=v==='diplomacy';
    // Mission returns and dialog choices can reopen the current realm.
    if(find(host,'.realm')?.dataset.realm===v)return refresh();
    host.innerHTML=`<section class="realm" data-realm="${v}" aria-labelledby="realm-heading">
      <canvas class="realm-scene" width="384" height="216" aria-hidden="true"></canvas>
      <div class="realm-scroll" tabindex="0"><div class="realm-content">
        <h2 id="realm-heading">${forest?'Diplomacy':'Mutations'}</h2>
        ${forest?diplomacy():mutations()}
      </div></div>
    </section>`;
    landscape(find(host,'.realm-scene'),forest);
    paint(host);refresh();
  }
  return {open,refresh};
})();
