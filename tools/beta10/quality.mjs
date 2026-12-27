// Contrôles de couverture, conservation des unités et cohérence des scénarios.
import {median,percentile,round,sum,mean,unique} from './models.mjs';

export function quality(data,neighbourhoods,cfg){
  if(data.kind!=='simulated'||data.profile!==cfg.id||data.date!==cfg.date||
     neighbourhoods.profile!==cfg.id||neighbourhoods.date!==cfg.date)
    throw Error('Couche incompatible');
  for(const block of [data,neighbourhoods]){
    if(block.format!==1||block.kind!=='simulated'||block.departures?.join()!==cfg.departures.join()||
        !['walkingMps','maxSnapM','accessM','directM','sameStopSeconds','limit','minWorkers']
           .every(k=>block.assumptions?.[k]===cfg[k]))throw Error('Profil de calcul différent');
  }
  const {zones,pairs}=data,ids=Object.keys(zones),iris=neighbourhoods.rows;
  const seen=new Set(),mun={};
  for(const [id,key,pop,offset,bus,rail,jobs] of iris){
    if(!zones[key]||!Number.isInteger(pop)||pop<=0||seen.has(id)||[offset,bus,rail,jobs].some(v=>v!==null&&(!Number.isSafeInteger(v)||v<0))||offset>cfg.maxSnapM*100)
      throw Error('IRIS incohérent');
    if(offset==null&&[bus,rail,jobs].some(x=>x!=null))throw Error('Accès sans raccordement');
    seen.add(id);
    const m=mun[key]??={total:0,served:0,weighted:0};
    m.total+=pop;
    if(jobs!=null){m.served+=pop;m.weighted+=pop*jobs;}
  }
  for(const [key,z] of Object.entries(zones)){
    if(!Number.isFinite(z.jobs)||z.jobs<0)throw Error('Volume au lieu de travail invalide');
    if(z.population!==(mun[key]?.total??0))throw Error('Population non conservée');
    if(!z.access)continue;
    if(z.snapCm==null||z.snapCm>cfg.maxSnapM*100)throw Error('Zone non raccordée');
    for(const mode of ['rail','all']){
      const r=z.access[mode];
      for(const [i,t] of r.entries())for(const [j,n] of t.entries()){
        if(n<0||!Number.isFinite(n)||j&&n<t[j-1]||i&&n<r[i-1][j]||n<z.access.rail[i][j])
          throw Error('Accessibilité non monotone');
      }
    }
  }
  const directed=new Set();
  for(const r of pairs){
    const id=r.a+'>'+r.b;
    if(directed.has(id)||!zones[r.a]||!zones[r.b]||r.a===r.b||!Number.isFinite(r.workers)||r.workers<cfg.minWorkers||
       r.base!==null&&(!Number.isFinite(r.base)||r.base<0||r.base>cfg.limit))
      throw Error('Relation invalide');
    directed.add(id);
    for(const m of ['rail','all']){
      const seq=r[m]||[];
      if(unique(seq.map(t=>t[0])).length!==seq.length)throw Error('Départ dupliqué');
      for(const t of seq){
        const [i,elapsed,walk,wait,transfer,ride,changes,mode]=t;
        if(t.length!==8||t.some(v=>!Number.isInteger(v)||v<0)||i>2||elapsed>cfg.limit||
           elapsed!==walk+wait+transfer+ride||mode>3||m==='rail'&&mode>1||
           mode===3&&!changes||!changes&&transfer)throw Error('Trajet incohérent');
        if(m==='rail'&&!(r.all?.find(a=>a[0]===i)?.[1]<=elapsed))throw Error('Option bus dégradante');
      }
    }
  }
  const weight=rows=>sum(rows.map(r=>r[2]));
  const stats=dept=>{
    const inScope=k=>!dept||k.startsWith(dept);
    const keys=ids.filter(inScope),z=keys.map(k=>zones[k]),p=pairs.filter(r=>inScope(r.a));
    const local=iris.filter(r=>inScope(r[1]));
    const all=p.filter(r=>r.all?.length===3);
    const walk=p.filter(r=>r.rail?.length===3);
    const paired=walk.filter(r=>r.base!=null);
    const jobs=z.filter(r=>r.access).map(r=>r.access);
    const complete=keys.filter(k=>mun[k]?.served===mun[k]?.total&&mun[k]?.total>0&&neighbourhoods.centres[k]!=null&&
      local.filter(r=>r[1]===k).length>=2);
    const deviations=complete.map(k=>Math.abs(mun[k].weighted/mun[k].served-neighbourhoods.centres[k]));
    const delays=all.map(r=>Math.max(...r.all.map(t=>t[1]))-Math.min(...r.all.map(t=>t[1])));
    const routed=all.flatMap(r=>r.all);
    const fullOD=sum(p.map(r=>r.workers));
    return {zones:z.length,anchored:z.filter(r=>r.snapCm!=null).length,both:z.filter(r=>r.inbound&&r.outbound).length,
      originsCalculated:jobs.length,eligibleOD:p.length,v9:p.filter(r=>r.base!=null).length,rail:walk.length,all:all.length,
      common:paired.length,withoutV9:all.filter(r=>r.base==null).length,shorterWithBus:walk.filter(r=>
        median(r.all.map(t=>t[1]))<median(r.rail.map(t=>t[1]))).length,
      transitOrWalk:routed.length,walkingOnly:routed.filter(t=>!t[7]).length,
      busUsed:routed.filter(t=>t[7]>=2).length,feeder:routed.filter(t=>t[7]===3).length,
      changes:routed.filter(t=>t[6]>0).length,
      medianSpanSeconds:median(delays),p90SpanSeconds:delays.length?percentile(delays,.9):null,
      workers:round(fullOD),workersMatchedPct:fullOD?round(100*sum(paired.map(r=>r.workers))/fullOD):null,
      employment:round(sum(z.map(r=>r.jobs))),jobsAtLinked:round(sum(z.filter(r=>r.snapCm!=null).map(r=>r.jobs))),
      jobsAtEgress:round(sum(z.filter(r=>r.inbound).map(r=>r.jobs))),
      jobs45GainMedian:median(jobs.map(x=>x.all[1][1]-x.rail[1][1])),
      jobs45GainPositive:jobs.filter(x=>x.all[1][1]>x.rail[1][1]).length,
      inhabited:local.length,population:weight(local),linkedResidents:weight(local.filter(t=>t[3]!=null)),
      bus10:weight(local.filter(t=>t[4]!=null&&t[4]<=600)),rail10:weight(local.filter(t=>t[5]!=null&&t[5]<=600)),
      measuredResidents:weight(local.filter(t=>t[6]!=null)),completeZones:complete.length,
      absJobs45SpatialMedian:round(median(deviations)),absJobs45SpatialMean:round(mean(deviations))};
  };
  return {region:stats(),departments:Object.fromEntries(cfg.departments.map(k=>[k,stats(k)]))};
}
