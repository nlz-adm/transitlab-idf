import index from '../assets/prim-stations.json' with {type:'json'};
export {RailFeed} from './rail-feed.mjs';
const areas=new Set(Object.values(index));
const time=value=>typeof value==='string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;
function departures(data,tracking){
  const now=Date.now();
  const deliveries=data?.Siri?.ServiceDelivery?.StopMonitoringDelivery;
  if(!Array.isArray(deliveries)||!deliveries.length)return null;
  if(deliveries.some(d=>d.ErrorCondition || d.Status===false))return false;
  return deliveries.flatMap(d=>d.MonitoredStopVisit||[]).flatMap(visit=>{
    const j=visit.MonitoredVehicleJourney,call=j?.MonitoredCall;
    if(!call || [call.DepartureStatus,call.ArrivalStatus].includes('cancelled'))return [];
    const expected=time(call.ExpectedDepartureTime)||time(call.ExpectedArrivalTime);
    const at=expected||time(call.AimedDepartureTime)||time(call.AimedArrivalTime);
    if(!at || Date.parse(at)<now || call.DepartureStatus==='departed')return [];
    const dest=j.DestinationName?.[0]?.value || j.DirectionName?.[0]?.value;
    if(tracking){
      const line=/^STIF:Line::(C\d{5}):?$/.exec(j.LineRef?.value)?.[1];
      if(!line || !expected || j.Monitored===false || typeof dest!=='string')return [];
      const aimedAt=time(call.ExpectedDepartureTime?call.AimedDepartureTime:call.AimedArrivalTime);
      return [{line,destination:dest.slice(0,100),at,aimedAt,arrival:!time(call.ExpectedDepartureTime)}];
    }
    return [{at,expected:!!expected,destination:typeof dest==='string'?dest.slice(0,100):''}];
  }).sort((a,b)=>a.at.localeCompare(b.at)).slice(0,tracking?80:8);
}

export default {
  async fetch(request,env){
    const url=new URL(request.url), origin=request.headers.get('Origin');
    const headers={'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
    const json=(body,status=200)=>Response.json(body,{status,headers});
    const fail=(status,reason)=>json({error:status,reason},status);
    if(!origin || origin!==env.SITE_ORIGIN)return fail(403);
    headers['Access-Control-Allow-Origin']=origin;
    if(request.method!=='GET')return fail(405);
    if(url.search)return fail(400);
    const maps=env.TOMTOM_API_KEY?.trim() || env.TomTom?.trim();
    const prim=env.PRIM_API_KEY?.trim();
    if(url.pathname==='/v1/status')return json({tiles:!!maps,passages:!!prim});
    if(url.pathname==='/v1/reseau'){
      const ip=request.headers.get('CF-Connecting-IP');
      if(!ip||!env.PASSAGES||!env.RAIL||!prim)return fail(503);
      try{
        if(!(await env.PASSAGES.limit({key:ip})).success)return fail(429);
        const feed=env.RAIL.get(env.RAIL.idFromName('idf'));
        const r=await feed.fetch('https://rail.internal/current');
        return new Response(r.body,{status:r.status,headers:{...headers,'Content-Type':'application/json'}});
      }catch{return fail(503)}
    }
    const tile=/^\/v1\/tiles\/(\d{1,2})\/(\d{1,6})\/(\d{1,6})\.png$/.exec(url.pathname);
    const tracking=url.pathname.startsWith('/v1/rames/');
    const area=/^\/v1\/(?:passages|rames)\/([1-9]\d{0,8})$/.exec(url.pathname);
    if(!tile && !area)return fail(404);
    const secret=tile?maps:prim;
    if(!secret)return fail(503);
    if(!/^[!-~]+$/.test(secret))return fail(503,'configuration');
    // Ne suivre aucune redirection, y compris avec les dates de compatibilité antérieures à décembre 2026.
    const options={redirect:'manual',signal:AbortSignal.timeout(8000)};
    let upstream;
    if(tile){
      const [,z,x,y]=tile.map(Number), n=2**z;
      // Bounding box of Île-de-France and neighbouring services, with edge tiles.
      if(z<8 || z>19 || x<Math.floor(n*179/360) || x>Math.floor(n*186/360)
          || y<Math.floor(n*.33) || y>Math.floor(n*.36))return fail(400);
      upstream=new URL('https://api.tomtom.com/map/1/tile/basic/main/'+z+'/'+x+'/'+y+'.png');
      upstream.search=new URLSearchParams({tileSize:'256',language:'fr-FR',key:secret});
    }else{
      if(!areas.has(Number(area[1])))return fail(404);
      upstream=new URL('https://prim.iledefrance-mobilites.fr/marketplace/stop-monitoring');
      upstream.searchParams.set('MonitoringRef','STIF:StopArea:SP:'+area[1]+':');
      options.headers={apikey:secret,Accept:'application/json'};
    }
    try{
      const limiter=tile?env.TILES:env.PASSAGES;
      const ip=request.headers.get('CF-Connecting-IP');
      if(!limiter || !ip)return fail(503);
      if(!(await limiter.limit({key:ip})).success)return fail(429);
      const response=await fetch(upstream,options);
      // Catégories fixes uniquement. Ne relayer ni corps d’erreur, ni URL, ni en-têtes.
      if(response.status>=300 && response.status<400)return fail(502,'redirect');
      if(response.status===429)return fail(429);
      if(!response.ok){
        const reason=({400:'request',401:'authentication',403:'access',404:'not_found'})[response.status];
        return fail(502,reason||'upstream');
      }
      const type=response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
      if(tile){
        if(type!=='image/png')return fail(502,'image');
        return new Response(response.body,{headers:{...headers,'Content-Type':'image/png'}});
      }
      if(type!=='application/json' && !type?.endsWith('+json'))return fail(502,'format');
      const data=await response.json().catch(()=>null);
      const result=departures(data,tracking);
      if(result===null)return fail(502,'structure');
      if(result===false)return fail(502,'siri');
      if(JSON.stringify(result).includes(secret))return fail(502);
      return json({departures:result});
    }catch{return fail(502);}
  }
};
