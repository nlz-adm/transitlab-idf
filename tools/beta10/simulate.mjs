// Affectation exploratoire de flux agrégés. Aucun accès au fichier de parts modales.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {inputs,read,write,binary} from './io.mjs';
import {timetable,scan} from '../../assets/beta-mobility-engine.js';
import {buildNetwork,compare} from '../../assets/beta-routing.js';

const {dir,cfg}=inputs();
const zones=read(dir,'zones.json'),{od}=read(dir,'flows.json'),walk=read(dir,'walk.json');
const offer=read(dir,'offer.json'),events=binary(dir,'events.bin');
if(offer.date!==cfg.date||cfg.departures.length!==3||!cfg.departures.every((n,i,a)=>!i||n>a[i-1]))
  throw Error('Fenêtres incompatibles');
const network=timetable({size:offer.points.length,runs:offer.runRoutes.length,events,
  transfers:offer.transfers,sameStopSeconds:cfg.sameStopSeconds});
const v9url=new URL('../../assets/etudes/reseau.txt',import.meta.url);
const v9=buildNetwork(JSON.parse(gunzipSync(Buffer.from(readFileSync(v9url,'ascii'),'base64')))).real;
const point=k=>zones[k].ll?{lng:zones[k].ll[0],lat:zones[k].ll[1]}:null;
const summary={},pairs=[],market={};
const keys=Object.keys(zones).sort();
const round=n=>Math.round(n*100)/100;
const profiles=['rail','all'];
const opportunities=()=>cfg.departures.map(()=>[0,0,0]);
const median=a=>a.slice().sort((x,y)=>x-y)[1];
const dist=(a,b)=>Math.round(Math.hypot(a[0]-b[0],a[1]-b[1]));
const flags=r=>r.feeder?3:r.bus?2:r.steps.length?1:0;
const thresholds=[1800,2700,3600];
const offerByStop=Array.from({length:offer.points.length},()=>[]);
for(let i=0;i<events.length;i+=6)if(events[i]<cfg.departures.at(-1)&&events[i+5]&1)
  offerByStop[events[i+2]].push(events[i+4]);
let counter=0;
for(const a of keys){
  const from=walk[a],row=od[a]||{};
  const large=Object.keys(row).filter(b=>a!==b&&row[b]>=cfg.minWorkers).sort();
  const candidates=large.map(b=>point(b));
  const historic=large.length&&point(a)?compare(v9,v9,point(a),candidates):[];
  const observations={};
  for(const [i,b] of large.entries()){
    const seconds=historic[i]?.before?.minutes*60;
    const distance=zones[a].xy&&zones[b].xy?dist(zones[a].xy,zones[b].xy):null;
    const item={a,b,workers:round(row[b]),distance,base:seconds<=cfg.limit?round(seconds):null,rail:null,all:null};
    pairs.push(item);
    observations[b]=item;
  }
  if(!from||(!from.out.length&&!Object.keys(from.direct).length)){
    summary[a]=null;
    continue;
  }
  const lines=new Set(),runs=new Set();
  for(const [i] of from.out)for(const run of offerByStop[i]){
    runs.add(run);lines.add(offer.runRoutes[run]);
  }
  const accessibility={lines:lines.size,runs:runs.size};
  summary[a]=accessibility;
  for(const mode of profiles){
    const access=opportunities();
    const searches=cfg.departures.map(t=>scan(network,from.out,t,cfg.limit,mode==='all'));
    for(const b of keys){
      if(a===b||!walk[b])continue;
      const record=observations[b],entries=[];
      for(let j=0;j<searches.length;j++){
        const r=searches[j](walk[b].in,from.direct[b]);
        if(!r)continue;
        if(record)entries.push([j,r.duration,r.walk,r.wait,r.transfer,r.ride,r.changes,flags(r)]);
        for(let k=0;k<thresholds.length;k++)
          if(r.duration<=thresholds[k])access[j][k]+=zones[b].jobs;
        if(row[b]&&r.firstRail!=null){
          // Une relation ne reçoit au plus qu’un poids par extrémité et par départ.
          for(const node of new Set([r.firstRail,r.lastRail])){
            const id=offer.points[node][0];
            const m=market[id]??={rail:0,all:0,direct:0,feeder:0};
            const value=row[b]/searches.length;
            m[mode]+=value;
            if(mode==='all'){
              if(!r.changes)m.direct+=value;
              if(r.feeder&&node===r.firstRail)m.feeder+=value;
            }
          }
        }
      }
      if(record&&entries.length)record[mode]=entries;
    }
    accessibility[mode]=thresholds.map((_,k)=>{
      const values=access.map(r=>Math.round(r[k]));
      return [Math.min(...values),median(values),Math.max(...values)];
    });
  }
  if(++counter%100===0)console.log(counter);
}
for(const row of Object.values(market))for(const k in row)row[k]=round(row[k]);
write(dir,'simulation.json',{profile:cfg.id,date:cfg.date,kind:'simulated',summary,pairs,market});
console.log(pairs.length,'relations,',counter,'origines calculées');
