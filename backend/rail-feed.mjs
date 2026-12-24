// Les réponses SIRI-ET peuvent dépasser la mémoire d'un Worker.
// Extraire une mission à la fois, sans matérialiser le document complet.
const rail=/^C(?:013(?:7\d|8\d|9[01])|016(?:79|84)|017(?:2[789]|3[016789]|4[0123]|74|94|95)|01843|01999|02317|02344|0252[89]|02711|02732|00563)$/;
const seconds=t=>Math.floor(Date.parse(t)/1000)||0;
const ref=x=>x?.value??x;
import platforms from './quais-idfm.json' with {type:'json'};
const cityTrams=new Set(['C01389','C01390','C01391','C01679','C01684','C01794','C01774','C01795']);
function compact(j,now,coverage,recent){
  const line=/^STIF:Line::(C\d{5}):?$/.exec(ref(j.LineRef))?.[1];
  if(!rail.test(line))return null;
  const item=coverage[line]??={received:0,tracked:0,stops:0,matched:0};
  item.received++;
  if(j.Monitored===false||j.Cancellation===true)return null;
  item.tracked++;
  const calls=j.EstimatedCalls?.EstimatedCall;
  if(!Array.isArray(calls))return null;
  const list=[];
  for(const c of calls){
    item.stops++;
    const stop=/^STIF:(?:StopPoint|StopArea):(Q|SP|ZDE|BP):(\d+):?$/.exec(ref(c.StopPointRef));
    if(/cancel/i.test(c.DepartureStatus+' '+c.ArrivalStatus)){item.cancelled=(item.cancelled||0)+1;continue}
    if(!stop){
      item.unknown=(item.unknown||0)+1;
      continue;
    }
    item.matched++;
    const a=seconds(c.ExpectedArrivalTime),d=seconds(c.ExpectedDepartureTime);
    if(!(a||d)||(d||a)<now-480||(a||d)>now+1080)continue;
    list.push([(stop[1]==='Q'&&platforms[stop[2]]||Number(stop[2])),a,d,seconds(c.AimedArrivalTime),seconds(c.AimedDepartureTime)]);
  }
  if(!list.length)return null;
  const dest=ref(j.DestinationName?.[0])||ref(j.DirectionName?.[0]);
  if(!list.some(c=>(c[2]||c[1])>=now-30)){
    // Isoler les départs très récents. Seul le calcul du dernier tronçon
    // peut en faire usage si l'avant-dernier quai est identifié.
    if(cityTrams.has(line)&&typeof dest==='string'){
      const calls=list.filter(([,a,d,aa,ad])=>d>=now-120&&!aa&&!ad);
      if(calls.length)recent.push([line,dest.slice(0,100),calls]);
    }
    return null;
  }
  return [line,typeof dest==='string'?dest.slice(0,100):'',list];
}
export async function collect(stream,now){
  let pending='',depth=0,inside=false,bytes=0,total=0;
  const journeys=[],coverage={},recent=[];
  const tokens=/"(?:[^"\\]|\\.)*"|"(?:[^"\\]|\\.)*$|[{}\]]/g;
  const decoder=new TextDecoder();
  for await(const chunk of stream){
    bytes+=chunk.byteLength;
    if(bytes>450e6)throw Error('volume');
    pending+=decoder.decode(chunk,{stream:true});
    while(true){
      if(!inside){
        const open=/"EstimatedVehicleJourney"\s*:\s*\[/.exec(pending);
        if(!open){pending=pending.slice(-64);break}
        pending=pending.slice(open.index+open[0].length);inside=true;
      }
      tokens.lastIndex=0;
      let start=0,cut=0,token;
      depth=0;
      while((token=tokens.exec(pending))){
        const ch=token[0];
        if(ch==='{'){if(!depth)start=token.index;depth++}
        if(ch==='}'&&--depth===0){
          cut=tokens.lastIndex;
          const part=pending.slice(start,cut);
          total++;
          if(!rail.test(/STIF:Line::(C\d{5}):?/.exec(part)?.[1]))continue;
          const out=compact(JSON.parse(part),now,coverage,recent);
          if(out)journeys.push(out);
        }
        if(ch===']'&&!depth){inside=false;cut=tokens.lastIndex;break}
      }
      pending=pending.slice(cut);
      if(pending.length>3000000)throw Error('format');
      if(inside)break;
    }
  }
  if(inside||!total||!journeys.length)throw Error('vide');
  return {at:now,journeys,coverage,recent};
}

// Une instance nommée pour toutes les consultations, même depuis plusieurs régions.
export class RailFeed{
  constructor(ctx,env){this.storage=ctx.storage;this.env=env}
  async fetch(){
    if(!this.pending)this.pending=this.read().finally(()=>{this.pending=null});
    try{
      const cached=await this.pending;
      return new Response(cached.body,{status:cached.status,headers:{'Content-Type':'application/json'}});
    }catch{return Response.json({reason:'transient'},{status:503})}
  }
  async read(){
    const now=Math.floor(Date.now()/1000);
    const last=await this.storage.get('request')||0;
    if(now-last<=120){
      if(!this.cache)this.cache=await this.storage.get('snapshot');
      return this.cache?.at===last?this.cache:{body:'{"reason":"waiting"}',status:503};
    }
    await this.storage.put('request',now);
    const key=this.env.PRIM_API_KEY.trim();
    let status=503,body='{"reason":"transient"}';
    try{
      const r=await fetch('https://prim.iledefrance-mobilites.fr/marketplace/estimated-timetable?LineRef=ALL',{
        headers:{apikey:key,Accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(45000)
      });
      if(!r.ok){
        status=r.status===429?429:502;
        body=JSON.stringify({reason:({401:'authentication',403:'access',429:'quota'})[r.status]||'provider'});
      }else if(/json/i.test(r.headers.get('Content-Type'))){
        const data=await collect(r.body,now);
        const out=JSON.stringify(data);
        if(out.length<1600000&&!out.includes(key)){status=200;body=out}
        else body='{"reason":"size"}';
      }else body='{"reason":"format"}';
    }catch(e){
      if(['volume','vide','format'].includes(e.message))body=JSON.stringify({reason:e.message});
    }
    this.cache={at:now,status,body};
    await this.storage.put('snapshot',this.cache);
    return this.cache;
  }
}
