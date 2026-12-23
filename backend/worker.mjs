import index from '../assets/prim-stations.json' with {type:'json'};
const areas=new Set(Object.values(index));
const time=value=>typeof value==='string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;
function departures(data){
  const deliveries=data?.Siri?.ServiceDelivery?.StopMonitoringDelivery;
  if(!Array.isArray(deliveries)||!deliveries.length||deliveries.some(d=>d.ErrorCondition || d.Status===false))throw Error();
  return deliveries.flatMap(d=>d.MonitoredStopVisit||[]).flatMap(visit=>{
    const j=visit.MonitoredVehicleJourney,call=j?.MonitoredCall;
    if(!call || [call.DepartureStatus,call.ArrivalStatus].includes('cancelled'))return [];
    const expected=time(call.ExpectedDepartureTime)||time(call.ExpectedArrivalTime);
    const at=expected||time(call.AimedDepartureTime)||time(call.AimedArrivalTime);
    if(!at)return [];
    const dest=j.DestinationName?.[0]?.value || j.DirectionName?.[0]?.value;
    return [{at,expected:!!expected,destination:typeof dest==='string'?dest.slice(0,100):''}];
  }).sort((a,b)=>a.at.localeCompare(b.at)).slice(0,8);
}

export default {
  async fetch(request,env){
    const url=new URL(request.url), origin=request.headers.get('Origin');
    const headers={'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
    const json=(body,status=200)=>Response.json(body,{status,headers});
    const fail=status=>json({error:status},status);
    if(!origin || origin!==env.SITE_ORIGIN)return fail(403);
    headers['Access-Control-Allow-Origin']=origin;
    if(request.method!=='GET')return fail(405);
    if(url.search)return fail(400);
    if(url.pathname==='/v1/status')return json({tiles:!!env.TOMTOM_API_KEY,passages:!!env.PRIM_API_KEY});
    const tile=/^\/v1\/tiles\/(\d{1,2})\/(\d{1,6})\/(\d{1,6})\.png$/.exec(url.pathname);
    const area=/^\/v1\/passages\/([1-9]\d{0,8})$/.exec(url.pathname);
    if(!tile && !area)return fail(404);
    const secret=tile?env.TOMTOM_API_KEY:env.PRIM_API_KEY;
    if(!secret)return fail(503);
    const options={redirect:'error',signal:AbortSignal.timeout(8000)};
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
      if(!response.ok)return fail(response.status===429?429:502);
      const type=response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
      if(tile){
        if(type!=='image/png')return fail(502);
        return new Response(response.body,{headers:{...headers,'Content-Type':'image/png'}});
      }
      if(type!=='application/json')return fail(502);
      const result=departures(await response.json());
      if(JSON.stringify(result).includes(secret))return fail(502);
      return json({departures:result});
    }catch{return fail(502);}
  }
};
