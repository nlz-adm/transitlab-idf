// Forme stable consommée dans le worker, sans injecter de part modale ou de gain dans le bilan.
export function mobilityContext(data, neighbourhoods, codes){
  if(data?.format!==1||neighbourhoods?.format!==1||data.profile!==neighbourhoods.profile||
     data.date!==neighbourhoods.date||data.commuteYear!==neighbourhoods.commuteYear||
     !Array.isArray(data.departures)||data.departures.join()!==neighbourhoods.departures?.join()||
     JSON.stringify(data.assumptions)!==JSON.stringify(neighbourhoods.assumptions)||
     data.kind!=='simulated'||neighbourhoods.kind!=='simulated')
    throw Error('Millésimes de mobilité incompatibles');
  const requested=new Set(codes.filter(Boolean));
  const zones={};
  for(const key of requested){
    const z=data.zones[key];
    if(!z)continue;
    const complete=neighbourhoods.rows.filter(r=>r[1]===key&&r[6]!=null);
    const residents=complete.reduce((s,r)=>s+r[2],0);
    const weighted=complete.reduce((s,r)=>s+r[2]*r[6],0);
    zones[key]={name:z.name,point:z.point,access:z.access,snapCm:z.snapCm,
      atEight:{represented:residents,population:z.population,
        centreJobs45:neighbourhoods.centres[key]??null,
        weightedJobs45:residents===z.population&&residents>0?Math.round(weighted/residents):null}};
  }
  // Une relation orientée, même quand les deux extrémités font partie du projet.
  const pairs=data.pairs.filter(p=>requested.has(p.a)||requested.has(p.b));
  return {profile:data.profile,date:data.date,commuteYear:data.commuteYear,departures:data.departures,
    kind:'reference-only',classes:data.classes,sources:data.sources,assumptions:data.assumptions,
    journeyFields:data.journeyFields,jobThresholdMinutes:data.jobThresholdMinutes,zones,pairs,forecast:null};
}
