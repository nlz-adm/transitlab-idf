// Moteur générique de recherche sur horaires. Secondes du jour de service, y compris après minuit.
// Les arcs de rabattement et de sortie sont orientés. Un changement respecte une règle explicite.
export function timetable({size, runs, events, transfers, sameStopSeconds}) {
  if(![size,runs,sameStopSeconds].every(n=>Number.isSafeInteger(n)&&n>0)||events.length%6)
    throw Error('Dimensions ou profil incomplets');
  const valid=i=>Number.isInteger(i)&&i>=0&&i<size;
  const links=Array.from({length:size},()=>[]);
  const self=new Int32Array(size).fill(sameStopSeconds);
  for(const [u,v,t] of transfers){
    if(!valid(u)||!valid(v)||!Number.isSafeInteger(t)||t<1)throw Error('Correspondance invalide');
    if(u===v)self[u]=t;
    else links[u].push([v,t]);
  }
  let previous=-1;
  const last=new Map();
  for(let i=0;i<events.length;i+=6){
    const t=events[i],a=events[i+1],u=events[i+2],v=events[i+3],r=events[i+4],flags=events[i+5];
    if(!valid(u)||!valid(v)||!Number.isInteger(r)||r>=runs||r<0||!Number.isInteger(flags)||flags<0||flags>7||
       !Number.isSafeInteger(t)||!Number.isSafeInteger(a)||t<0||a<t||t<previous)throw Error('Séquence horaire invalide');
    const before=last.get(r);
    if(before && (before.v!==u||before.a>t||before.bus!==(flags&4)))throw Error('Mission discontinue');
    previous=t;
    last.set(r,{v,a,bus:flags&4});
  }
  return {size,runs,events,links,self};
}

export function scan(network, access, departure, limit, allowBus=true) {
  const {size,runs,events,links,self}=network;
  if(!Number.isInteger(departure)||!Number.isInteger(limit)||departure<0||limit<=0)throw Error('Fenêtre invalide');
  // Une étiquette prête à monter et une étiquette à la descente par arrêt.
  // Une étiquette immuable à bord par mission. On ne remonte pas dans un véhicule pour y rester.
  const boarding=new Array(size),alighted=new Array(size),onboard=new Array(runs);
  const end=departure+limit;
  for(const [u,walk] of access) {
    if(!Number.isInteger(u)||u<0||u>=size||!Number.isInteger(walk)||walk<0)throw Error('Accès invalide');
    const time=departure+walk;
    if(time<=end && (!boarding[u]||boarding[u].time>time))
      boarding[u]={time,walk,transfer:0,previous:null,count:0};
  }
  for(let i=0;i<events.length;i+=6){
    const dep=events[i];
    if(dep<departure)continue;
    if(dep>end)break;
    const flags=events[i+5],bus=!!(flags&4);
    if(bus&&!allowBus)continue;
    const arr=events[i+1],u=events[i+2],v=events[i+3],run=events[i+4];
    if(arr>end)continue;
    let trip=onboard[run];
    if(flags&1){
      const b=boarding[u];
      if(b && b.time<=dep && (!trip||b.count+1<trip.count))
        trip=onboard[run]={run,dep,u,bus,count:b.count+1,source:b};
    }
    if(!trip||!(flags&2))continue;
    const old=alighted[v];
    if(old && (old.time<arr||old.time===arr&&old.trip.count<=trip.count))continue;
    const leg=alighted[v]={time:arr,trip,v};
    // Pas de propagation gratuite d’un transfert à un autre sans nouvel embarquement.
    function change(target,seconds){
      const t=arr+seconds,prev=boarding[target];
      if(t<=end&&(!prev||prev.time>t||prev.time===t&&prev.count>trip.count))
        boarding[target]={time:t,walk:0,transfer:seconds,previous:leg,count:trip.count};
    }
    change(v,self[v]);
    for(const [to,seconds] of links[v])change(to,seconds);
  }
  return function destination(egress,direct=null){
    if(direct!=null&&(!Number.isFinite(direct)||direct<0))throw Error('Marche invalide');
    let best=direct!=null&&direct<=limit?direct:Infinity,last=null,exit=0;
    for(const [v,walk] of egress) {
      if(!Number.isInteger(v)||v<0||v>=size||!Number.isInteger(walk)||walk<0)throw Error('Sortie invalide');
      const leg=alighted[v];
      if(!leg)continue;
      const duration=leg.time+walk-departure;
      if(duration<=limit && (duration<best || duration===best&&last&&leg.trip.count<last.trip.count)){
        best=duration;last=leg;exit=walk;
      }
    }
    if(!Number.isFinite(best))return null;
    const steps=[];
    let walk=last?exit:best,wait=0,ride=0,transfer=0;
    for(let leg=last;leg;leg=leg.trip.source.previous){
      const {trip,time,v}=leg,{run,dep,u,bus,source}=trip;
      walk+=source.walk;
      wait+=dep-source.time;
      transfer+=source.transfer;
      ride+=time-dep;
      steps.push({run,bus,from:u,to:v,dep,arr:time});
    }
    steps.reverse();
    if(walk+wait+ride+transfer!==best)throw Error('Temps incohérents');
    const firstRail=steps.findIndex(s=>!s.bus), rail=steps.filter(s=>!s.bus);
    return {duration:best,walk,wait,transfer,ride,changes:Math.max(0,steps.length-1),
      feeder:firstRail>0,firstRail:rail[0]?.from??null,lastRail:rail.at(-1)?.to??null,
      bus:steps.some(s=>s.bus),steps,kind:'simulated'};
  };
}
