export const types={surface:'Surface',air:'Aérien',tunnel:'Souterrain'};
// Scénarios de travail en M€ HT, et non prix contractuels. Voir docs/BETA_ETUDES.md.
export function assumptions(mode) {
  const rates=mode==='Tramway'?[[32,4],[65,14],[130,42]]:
    mode==='Metro'?[[50,18],[85,32],[175,75]]:[[55,24],[100,45],[210,105]];
  return {rates:Object.fromEntries(Object.keys(types).map((k,i)=>[k,rates[i]])),
    lengthFactor:110,spread:35,age:93,capture:mode==='Tramway'?20:30,overlap:50,other:0};
}
export function budget(length,stations,type,settings) {
  const [perKm,perStop]=settings.rates[type];
  const track=length/1000*settings.lengthFactor/100*perKm;
  const platforms=stations*perStop;
  const mid=track+platforms;
  return {mid,track,platforms,low:mid*(1-settings.spread/100),high:mid*(1+settings.spread/100)};
}
// Déplacements en transports collectifs par jour de semaine pour les 6 ans et plus, EGT H2020.
export function mobility(code) {
  const dept=String(code).slice(0,2);
  if(dept==='75') return 1.36;
  if(['92','93','94'].includes(dept)) return .89;
  return ['77','78','91','95'].includes(dept) ? .53 : null;
}
export function demand({trips,coverage,unlocated},s) {
  if(!trips || coverage<.95 || unlocated || trips.unknown) return null;
  const pool=(trips.fresh+trips.shared*s.overlap/100)*s.age/100;
  const estimate=ratio=>pool*Math.min(100,s.capture*ratio)/100+s.other;
  return {low:estimate(.5),mid:estimate(1),high:estimate(1.5)};
}

export function variants({length,stops,segments},options,cfg) {
  const choice=options.every(o=>o.type) && new Set(options.map(o=>o.type)).size>1?'mix':null;
  const estimates={};
  for(const k of Object.keys(types)) estimates[k]=budget(length,stops.length,k,cfg);
  if(choice==='mix') {
    const mixed={track:0,platforms:0,mid:0,low:0,high:0};
    const destinations=new Set(), key=p=>p.lat+','+p.lng;
    const stationKeys=new Set(stops.map(key));
    for(const [i,s] of segments.entries()) {
      const keyB=key(s.b);
      const count=stationKeys.has(keyB) && !destinations.has(keyB)?1:0;
      if(count) destinations.add(keyB);
      const cost=budget(s.size,count,options[i].type,cfg);
      for(const field of Object.keys(mixed)) mixed[field]+=cost[field];
    }
    const first=budget(0,stops.length-destinations.size,options[0].type,cfg);
    for(const field of Object.keys(mixed)) mixed[field]+=first[field];
    estimates.mix=mixed;
  }
  return estimates;
}
