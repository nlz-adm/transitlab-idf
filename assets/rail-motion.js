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
      const [name,x,y,zone]=data.stations[st[i]];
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
      calls.push({name,zone,x,y,at,m:route[at].m,a:st[i+1],d:st[i+2]});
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
export function position(trip,now){
  const {route,calls}=trip.pattern;
  const live=trip.fix && now>=trip.fix.seen && now<=trip.fix.expires;
  const shift=live?trip.fix.shift:0,elapsed=now-trip.start-shift;
  if(elapsed<0||elapsed>calls.at(-1).a)return null;
  let i=0;
  while(i<calls.length-2 && elapsed>=calls[i+1].a)i++;
  const prev=calls[i],next=calls[i+1],dwell=elapsed<prev.d;
  const f=dwell?0:Math.min(1,(elapsed-prev.d)/Math.max(1,next.a-prev.d));
  return {...location(route,prev.m+(next.m-prev.m)*f),trip,live:!!live,shift,dwell,prev,next,eta:trip.start+shift+next.a};
}
const normalize=name=>name.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
// Un passage ne peut corriger qu'une seule course. Jamais de propagation à la ligne entière.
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
      for(const call of calls){
        if(!zone||call.zone!==zone)continue;
        const planned=trip.start+(dep.arrival?call.a:call.d);
        if(Math.abs(reference-planned)<=(Number.isFinite(aimed)?30:75))candidates.push({trip,planned});
      }
    }
    if(candidates.length!==1)continue;
    const {trip,planned}=candidates[0];
    proposals.set(trip,proposals.has(trip)?null:{shift:at-planned,seen:now,expires:Math.min(now+100,at+45),at,zone});
  }
  for(const [trip,fix] of proposals){
    if(fix&&(!trip.fix||trip.fix.seen<now-5||trip.fix.at>fix.at))trip.fix=fix;
  }
}
