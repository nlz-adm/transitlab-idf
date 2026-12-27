// Diagnostic de variantes de service sur une relation. Aucune entrée observée dans le projet fictif.
import {readFileSync} from 'node:fs';
import {inputs,read,binary} from './io.mjs';
import {compareServices} from '../../assets/beta-mobility-engine.js';
const {dir,cfg}=inputs(),file=process.argv[4];
if(!file)throw Error('Fournir le chemin du scénario JSON après le profil');
const {origin,destination,addedAccess=[],addedExit=[],removeRoutes=[],...plan}=JSON.parse(readFileSync(file,'utf8'));
const walk=read(dir,'walk.json'),offer=read(dir,'offer.json'),events=binary(dir,'events.bin');
if(offer.date!==cfg.date||!walk[origin]||!walk[destination]||origin===destination)
  throw Error('Relation non simulable ou offre incompatible');
const a=walk[origin],b=walk[destination];
const removed=removeRoutes.map(name=>{
  const id=offer.routes.indexOf(name);
  if(id<0||!offer.runRoutes.includes(id))throw Error('Ligne absente de la fenêtre · '+name);
  return id;
});
const base={size:offer.points.length,runs:offer.runRoutes.length,events,transfers:offer.transfers,
  sameStopSeconds:cfg.sameStopSeconds};
const removedRuns=offer.runRoutes.flatMap((id,k)=>removed.includes(id)?[k]:[]);
const query={access:a.out,exit:b.in,direct:a.direct[destination]??null,addedAccess,addedExit,
  departures:cfg.departures,limit:cfg.limit};
const comparisons=compareServices(base,{...plan,removedRuns},query);
const point=i=>offer.points[i]?.[0]??'new:'+i;
for(const {before,after} of comparisons)for(const trip of [before,after]){
  if(trip)trip.steps=trip.steps.map(s=>({...s,from:point(s.from),to:point(s.to),
    route:offer.routes[offer.runRoutes[s.run]]??'new:'+(s.run-base.runs)}));
}
console.log(JSON.stringify({profile:cfg.id,date:offer.date,origin,destination,kind:'simulated',comparisons},null,2));
