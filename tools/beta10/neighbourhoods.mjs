// Sensibilité spatiale indépendante des parts de mode et des comptages de gare.
// Toutes les origines IRIS habitées, mêmes destinations et même offre à 8 h.
import {inputs,read,write,binary} from './io.mjs';
import {adjacency,footpaths} from './walk.mjs';
import {scan,timetable} from '../../assets/beta-mobility-engine.js';
const {dir,cfg}=inputs();
const zones=read(dir,'zones.json'),iris=read(dir,'iris.json');
const walk=read(dir,'walk.json'),offer=read(dir,'offer.json'),events=binary(dir,'events.bin');
const graph=adjacency(read(dir,'osm-stats.json').vertices,binary(dir,'edges.bin'));
const paths=footpaths(zones,read(dir,'snap.json').entries,cfg,graph,null,iris);
const network=timetable({size:offer.points.length,runs:offer.runRoutes.length,events,
  transfers:offer.transfers,sameStopSeconds:cfg.sameStopSeconds});
const rail=offer.points.map(([,types])=>types.some(t=>cfg.railTypes.includes(t)));
const focus=cfg.departures[1],dest=Object.entries(walk),rows=[];
function measure(origin,zone){
  if(!origin||(!origin.out.length&&!Object.keys(origin.direct).length))return null;
  const search=scan(network,origin.out,focus,2700);
  let jobs=0;
  for(const [b,path] of dest){
    if(zone===b)continue;
    if(search(path.in,origin.direct[b]))jobs+=zones[b].jobs;
  }
  return Math.round(jobs);
}
const centres={};
for(const [zone,path] of dest)centres[zone]=measure(path,zone);
let n=0;
for(const [id,{zone,population,snap}] of Object.entries(iris)){
  const path=paths[id];
  const nearest=mode=>path?.out.reduce((t,[i,w])=>rail[i]===mode&&(t===null||w<t)?w:t,null)??null;
  rows.push([id,zone,population,snap?.[1]??null,nearest(false),nearest(true),measure(path,zone)]);
  if(++n%1000===0)console.log(n);
}
write(dir,'neighbourhoods.json',{centres,rows});
console.log(rows.length);
