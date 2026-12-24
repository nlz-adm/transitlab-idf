// Les secondes GTFS sont comptées depuis le midi local moins douze heures.
const paris=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',dateStyle:'short',timeStyle:'medium',hourCycle:'h23'});
export function clock(ms){
  const [date,time]=paris.format(ms).split(' ');
  return {day:Date.parse(date+'T00:00:00Z')/86400000,seconds:time.split(':').reduce((n,x)=>n*60+Number(x),0)};
}
export function epoch(day){
  const noon=(day*86400+43200)*1000;
  return noon/1000-clock(noon).seconds;
}
export function hhmm(t){
  return paris.format(t*1000).slice(-8,-3);
}
export async function decode(text){
  const bytes=Uint8Array.from(atob(text.trim()),c=>c.charCodeAt(0));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}
export function prepare(data){
  const paths=data.paths.map(d=>{
    let x=0,y=0,m=0;
    const points=[];
    for(let i=0;i<d.length;i+=2){
      if(i && !d[i] && !d[i+1])continue;
      x+=d[i];y+=d[i+1];
      if(i)m+=Math.hypot(d[i]*.73,d[i+1]*1.11);
      points.push({x,y,m});
    }
    return points;
  });
  const memo=new Map();
  const patterns=data.patterns.map(([id,path,...st])=>{
    const route=paths[path],calls=[],key=[path,...st.filter((_,i)=>!(i%3))].join('/');
    const cached=memo.get(key);
    let at=0;
    for(let i=0;i<st.length;i+=3){
      const [name,x,y,zone,stop]=data.stations[st[i]];
      if(cached)at=cached[i/3].at;
      else {
        // Projeter dans le sens de marche. Aux boucles, préférer le premier passage.
        let min=Infinity,best=at;
        for(let j=at;j<route.length;j++){
          const distance=Math.hypot((route[j].x-x)*.73,(route[j].y-y)*1.11);
          if(distance+2<min){min=distance;best=j}
          if(min<30 && route[j].m-route[best].m>400)break;
        }
        at=best;
      }
      calls.push({name,zone,stop,x,y,at,m:route[at].m,a:st[i+1],d:st[i+2]});
    }
    memo.set(key,calls);
    return {id,route,calls,terminal:calls.at(-1).name};
  });
  return {patterns,paths,runs:data.runs,periods:data.periods};
}
export function services(data,day){
  const trips=[];
  for(const date of [day-1,day]){
    const active=data.periods.map(p=>p.includes(date)),base=epoch(date);
    data.runs.forEach(([start,service,index],i)=>{
      if(!active[service])return;
      const pattern=data.patterns[index],end=pattern.calls.at(-1).a;
      if(date<day && start+end<85500)return;
      trips.push({key:date+'-'+i,pattern,start:base+start,end:base+start+end});
    });
  }
  return trips;
}
function location(route,m){
  let a=0,b=route.length-1;
  while(b-a>1){
    const mid=(a+b)>>1;
    if(route[mid].m<=m)a=mid;else b=mid;
  }
  const u=route[a],v=route[b],t=Math.min(1,Math.max(0,(m-u.m)/(v.m-u.m||1)));
  return {lat:(u.y+(v.y-u.y)*t)/1e5,lng:(u.x+(v.x-u.x)*t)/1e5,angle:Math.atan2((u.y-v.y)*1.11,(v.x-u.x)*.73)};
}
// Raccorder deux prévisions par les temps GTFS intermédiaires, en gardant
// distincts le temps de parcours, le temps à quai et le départ du quai.
function timeline(trip,points,seen,expires){
  const calls=trip.pattern.calls,rows=[],anchors=[...points].sort((a,b)=>a[0]-b[0]);
  let cursor=0;
  for(let i=0;i<calls.length;i++){
    const c=calls[i],scheduled=trip.start+c.a,stop=Math.max(0,c.d-c.a);
    while(cursor<anchors.length-1&&anchors[cursor][0]<i)cursor++;
    const [right,r]=anchors[cursor],[left,l]=anchors[Math.max(0,cursor-1)];
    let a,d;
    if(points.has(i)){
      const p=points.get(i);
      // Lorsque les deux champs sont égaux, PRIM indique un passage unique.
      d=p.d||p.a+stop;
      a=p.a&&p.a!==p.d?p.a:d-stop;
    }else{
      const k=Math.max(0,Math.min(1,(c.a-calls[left].a)/Math.max(1,calls[right].a-calls[left].a)));
      const shift=i>=right?r.shift:l.shift+(r.shift-l.shift)*k;
      a=scheduled+shift;d=a+stop;
    }
    const last=rows.at(-1);
    if(last&&a<last.d+1){
      if(d<=last.d+1)return null;
      a=last.d+1;
    }
    rows.push({a,d:Math.max(a,d)});
  }
  return {rows,points,seen,expires,shift:anchors[0][1].shift};
}
export function position(trip,now){
  const {route,calls}=trip.pattern;
  const fix=trip.fix;
  const active=fix&&now>=fix.seen&&now<=fix.expires?fix:null;
  const rows=active?.rows;
  if(now<(rows?.[0].d??trip.start)||now>(rows?.at(-1).a??trip.end))return null;
  let i=0;
  while(i<calls.length-2&&now>=(rows?.[i+1].a??trip.start+calls[i+1].a))i++;
  const prev=calls[i],next=calls[i+1];
  const departure=rows?.[i].d??trip.start+prev.d,eta=rows?.[i+1].a??trip.start+next.a;
  const duration=Math.max(1,eta-departure),dwell=now<departure;
  const x=Math.min(1,Math.max(0,(now-departure)/duration));
  const ramp=Math.min(.18,10/duration);
  const f=(x<ramp?x*x/(2*ramp):x>1-ramp?1-ramp-(1-x)**2/(2*ramp):x-ramp/2)/(1-ramp);
  const m=prev.m+(next.m-prev.m)*f;
  return {...location(route,m),m,trip,live:!!active,shift:eta-trip.start-next.a,dwell,prev,next,eta,departure,
    announced:!!active?.points.has(i+1),observations:active?.points.size||0};
}
// Variantes observées dans les libellés PRIM et GTFS. Éviter les similitudes
// partielles qui confondraient deux branches ou deux gares voisines.
const names=new Map([
  ['parisgaredunord','garedunord'],['parisgaredelyon','garedelyon'],
  ['parissaintlazare','garesaintlazare'],['parisest','garedelest'],
  ['creteilpointedulac','pointedulac'],['portedauphineavenuefoch','portedauphine'],
  ['pontdugariglianohopitaleuropeengpompidou','pontdugarigliano'],
  ['gargessarcellesrer','gargessarcelles'],['hopitalmontfer','hopitaldemontfermeil'],
  ['parismontparnasse','garemontparnasse']
]);
function normalize(name){
  const key=name.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/\([^)]*\)/g,'').replace(/[^a-z0-9]/g,'');
  return names.get(key)||key;
}
function prediction(c,trip,a,d,aimedA,aimedD){
  const ref=d||a,plan=trip.start+(d?c.d:c.a),aimed=d?aimedD:aimedA;
  const gap=Math.abs((aimed||ref)-plan);
  if(!ref||!Number.isFinite(ref)||gap>(aimed?35:100)||Math.abs(ref-plan)>900||a&&d&&a>d)return null;
  return {gap,shift:ref-plan,a,d,aimed:!!aimed};
}
// L'index est local à une ligne. Le temps de calcul reste proportionnel au
// nombre de courses proches du moment observé et non au produit des deux flux.
export function applyFeed(trips,journeys,seen,recent=[]){
  const index=new Map(),best=new Map(),byStop=new Map(),used=new Set();
  for(const trip of trips){
    if(trip.end<seen-1000||trip.start>seen+1000)continue;
    const {calls,terminal}=trip.pattern;
    for(let i=0;i<calls.length;i++){
      const c=calls[i];
      if(!c.stop||trip.start+c.d<seen-1450||trip.start+c.a>seen+1400)continue;
      if(!index.has(c.stop))index.set(c.stop,[]);
      index.get(c.stop).push({trip,i,c,terminal:normalize(terminal)});
    }
  }
  for(const [id,dest,events] of journeys){
    const target=normalize(dest),candidates=new Map();
    for(const [stop,a,d,aa,ad] of events){
      const event=id+'/'+stop+'/'+(d||a);
      const options=[];
      for(const row of index.get(stop)||[]){
        const {trip,i,c,terminal}=row;
        if(trip.pattern.id!==id)continue;
        const p=prediction(c,trip,a,d,aa,ad);
        if(!p)continue;
        p.event=event;
        if(target&&target===terminal)options.push({trip,i,p});
        if(!candidates.has(trip))candidates.set(trip,{trip,points:new Map(),same:target&&target===terminal});
        candidates.get(trip).points.set(i,p);
      }
      // Les annonces à un quai ne sont pas toujours regroupées par rame.
      // Garder uniquement une course nettement plus proche que la suivante.
      options.sort((a,b)=>a.p.gap-b.p.gap);
      const pick=options[0];
      if(!pick||pick.p.gap>(pick.p.aimed?30:70)||options[1]&&options[1].p.gap-pick.p.gap<20)continue;
      if(!byStop.has(pick.trip))byStop.set(pick.trip,new Map());
      const stops=byStop.get(pick.trip);
      const prior=stops.get(pick.i);
      if(!prior||prior.gap>pick.p.gap)stops.set(pick.i,pick.p);
    }
    const ranked=[];
    for(const v of candidates.values()){
      const ps=[...v.points.values()];
      if(!v.same&&ps.length<2&&!ps.some(p=>p.aimed))continue;
      if(!v.same&&ps.length===1&&target)continue;
      const score=ps.reduce((s,p)=>s+p.gap,0)/ps.length-Math.min(5,ps.length)*22-(v.same?30:0);
      ranked.push({...v,score});
    }
    ranked.sort((a,b)=>a.score-b.score);
    if(!ranked.length||ranked[1]&&ranked[1].score-ranked[0].score<14)continue;
    const winner=ranked[0],prior=best.get(winner.trip);
    if(!prior||prior.score>winner.score)best.set(winner.trip,winner);
  }
  for(const {trip,points} of [...best.values()].sort((a,b)=>a.score-b.score)){
    if([...points.values()].some(p=>used.has(p.event)))continue;
    const fix=timeline(trip,points,seen,seen+165);
    if(fix&&(!trip.fix||trip.fix.seen<=seen)){
      trip.fix=fix;
      for(const p of points.values())used.add(p.event);
    }
  }
  for(const [trip,stops] of byStop){
    if(trip.fix?.seen>=seen)continue;
    const calls=trip.pattern.calls,rows=[...stops].filter(([,p])=>!used.has(p.event)).sort(([i],[j])=>i-j);
    // Deux quais distincts doivent confirmer le même décalage. Un horaire
    // de référence explicite peut identifier à lui seul un passage unique.
    let chain=[];
    for(const entry of rows){
      const [,p]=entry;
      const group=rows.filter(([,q])=>q.shift>=p.shift&&q.shift<=p.shift+30);
      if(group.length<=chain.length||new Set(group.map(([k])=>calls[k].stop)).size!==group.length)continue;
      if(group.every(([,q],k)=>!k||(q.d||q.a)>(group[k-1][1].d||group[k-1][1].a)))chain=group;
    }
    if(!chain.length||chain.length<2&&!chain[0][1].aimed)continue;
    const points=new Map(chain);
    const fix=timeline(trip,points,seen,seen+165);
    if(fix){
      trip.fix=fix;
      for(const p of points.values())used.add(p.event);
    }
  }
  // Certains services cadencés publient les attentes quai par quai sans
  // heure théorique. Chercher une séquence de décalages concordants, avec
  // une marge de 20 s entre les deux meilleures courses encore libres.
  // Départager deux créneaux par les autres passages déjà attribués, sans
  // dépasser une rame sur le même quai ni dupliquer une annonce voisine.
  const groups=new Map();
  for(const [id,dest,events] of journeys){
    const target=normalize(dest);
    if(!target)continue;
    for(const [stop,a,d,aa,ad] of events){
      const ref=d||a,event=id+'/'+stop+'/'+ref;
      if(used.has(event)||!Number.isFinite(ref)||ref<seen-150||ref>seen+900||a&&d&&a>d||aa||ad)continue;
      const options=[],known=[];
      for(const row of index.get(stop)||[]){
        const {trip,i,c,terminal}=row;
        if(trip.pattern.id!==id||terminal!==target)continue;
        const shift=ref-trip.start-(d?c.d:c.a);
        if(trip.fix?.seen===seen)known.push({planned:ref-shift,time:d?trip.fix.rows[i].d:trip.fix.rows[i].a});
        else options.push({trip,i,shift,gap:Math.abs(shift)});
      }
      options.sort((a,b)=>a.gap-b.gap);
      const pick=options[0];
      if(!pick||pick.gap>240||pick.trip.fix?.seen>=seen||options[1]&&options[1].gap-pick.gap<20)continue;
      const {trip,i,shift,gap}=pick;
      if(known.some(k=>(ref-shift-k.planned)*(ref-k.time)<=0||Math.abs(ref-k.time)<55))continue;
      if(!groups.has(trip))groups.set(trip,new Map());
      groups.get(trip).set(event,[i,{a,d,event,shift,gap}]);
    }
  }
  for(const [trip,events] of groups){
    const calls=trip.pattern.calls,rows=[...events.values()].sort(([i],[j])=>i-j);
    let best=[],ambiguous=false;
    for(const [,p] of rows){
      const group=rows.filter(([,q])=>q.shift>=p.shift&&q.shift<=p.shift+45);
      if(group.length<2||group.length<best.length||new Set(group.map(([k])=>calls[k].stop)).size!==group.length)continue;
      if(!group.some(([,q])=>(q.d||q.a)>=seen))continue;
      if(group.some(([,q],k)=>k&&(q.a||q.d)<=(group[k-1][1].d||group[k-1][1].a)))continue;
      if(group.length===best.length){
        if(!group.some(entry=>best.includes(entry)))ambiguous=true;
        continue;
      }
      best=group;ambiguous=false;
    }
    if(!best.length||ambiguous||best.some(([,p])=>used.has(p.event)))continue;
    const fix=timeline(trip,new Map(best),seen,seen+165);
    if(fix){
      trip.fix=fix;
      for(const [,p] of best)used.add(p.event);
    }
  }
  // Certains tramways ne donnent pas d'arrivée au terminus. Dans ce cas
  // on peut encore ancrer le dernier tronçon sur le quai précédent.
  if(trips.some(t=>cityTrams.has(t.pattern.id))){
    lastLeg(index,journeys,seen,used,recent);
  }
}
const cityTrams=new Set(['C01389','C01390','C01391','C01679','C01684','C01794','C01774','C01795']);
function lastLeg(index,journeys,seen,used,recent){
  const proposals=new Map();
  for(const [id,dest,events] of journeys.concat(recent)){
    if(!cityTrams.has(id)||!dest)continue;
    const target=normalize(dest);
    for(const [stop,a,d,aa,ad] of events){
      if(!Number.isFinite(d)||d<seen-120||d>seen+120||a>d||aa||ad)continue;
      const event=id+'/'+stop+'/'+d;
      if(used.has(event))continue;
      const neighbors=(index.get(stop)||[]).filter(r=>r.trip.pattern.id===id&&r.terminal===target);
      for(const row of neighbors){
        const {trip,i,c}=row,calls=trip.pattern.calls;
        if(trip.fix?.seen>=seen||i<1||i!==calls.length-2||trip.start>seen||trip.end<seen-120)continue;
        const shift=d-trip.start-c.d,gap=Math.abs(shift);
        if(gap>120||trip.end+shift<=seen||calls[i+1].a-c.d>210)continue;
        // Aucun autre passage proche, même si sa course est déjà ajustée.
        if(neighbors.some(r=>{
          if(r===row)return false;
          const time=r.trip.fix?.seen===seen?r.trip.fix.rows[r.i].d:r.trip.start+r.c.d;
          return Math.abs(time-d)<Math.max(100,gap+55);
        }))continue;
        if(!proposals.has(trip))proposals.set(trip,new Map());
        proposals.get(trip).set(event,{i,p:{a,d,event,shift,gap}});
      }
    }
  }
  for(const [trip,options] of proposals){
    if(options.size!==1)continue;
    const [{i,p}]=options.values();
    if(used.has(p.event))continue;
    const fix=timeline(trip,new Map([[i,p]]),seen,seen+165);
    if(!fix)continue;
    trip.fix=fix;used.add(p.event);
  }
}
export function match(trips,zone,departures,now){
  const proposals=new Map();
  for(const dep of departures){
    const at=Date.parse(dep.at)/1000,aimed=Date.parse(dep.aimedAt)/1000;
    const reference=Number.isFinite(aimed)?aimed:at;
    if(!Number.isFinite(at)||at<now||at>now+720||Math.abs(at-reference)>600)continue;
    const candidates=[];
    for(const trip of trips){
      const {id,terminal,calls}=trip.pattern;
      if(id!==dep.line || reference<trip.start-90 || reference>trip.end+90 || normalize(terminal)!==normalize(dep.destination))continue;
      calls.forEach((c,i)=>{
        if(!zone||c.zone!==zone)return;
        const p=prediction(c,trip,dep.arrival?at:0,dep.arrival?0:at,aimed,aimed);
        if(p&&p.gap<=(aimed?30:75))candidates.push({trip,p,i});
      });
    }
    if(candidates.length!==1)continue;
    const {trip,p,i}=candidates[0];
    proposals.set(trip,proposals.has(trip)?null:{i,p,at});
  }
  for(const [trip,row] of proposals){
    if(!row)continue;
    const {i,p,at}=row;
    const old=trip.fix&&trip.fix.expires>=now?trip.fix:null;
    const points=new Map(old?.points);
    if(old?.points.size>1&&points.has(i))continue;
    if(points.get(i)?.a&&points.get(i)?.d&&points.get(i).a!==points.get(i).d)continue;
    points.set(i,p);
    const expiry=Math.min(now+100,at+45);
    const fix=timeline(trip,points,now,old?old.expires:expiry);
    if(fix)trip.fix=fix;
  }
}

// Les limites des caisses sont échantillonnées sur le parcours. Chaque paire
// de voitures partage un pivot, y compris au passage d'un sommet de la voie.
export function articulation(v,count,size,zoom){
  const route=v.trip.pattern.route;
  const unit=Math.min(8,156543.03392*Math.cos(v.lat*Math.PI/180)/2**zoom);
  const lengths=Array.isArray(count)?count:Array(count).fill(1);
  const total=lengths.reduce((sum,n)=>sum+n,0);
  const step=size*unit/total;
  function sample(m){
    const clamped=Math.max(0,Math.min(m,route.at(-1).m));
    const p=location(route,clamped);
    return {x:((p.lng-v.lng)*73000+(m-clamped)*Math.cos(p.angle))/unit,
            y:((v.lat-p.lat)*111000+(m-clamped)*Math.sin(p.angle))/unit};
  }
  const joints=[];
  let distance=-total/2;
  for(let i=0;i<=lengths.length;i++){
    const m=v.m+distance*step;
    const radius=(lengths[i]||lengths[i-1])*step*.22;
    const a=sample(m-radius),b=sample(m),c=sample(m+radius);
    distance+=lengths[i]||0;
    joints.push({x:(a.x+2*b.x+c.x)/4,y:(a.y+2*b.y+c.y)/4});
  }
  return joints;
}
