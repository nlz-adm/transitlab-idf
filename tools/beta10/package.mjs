// Les fichiers publics sont construits dans un dossier de calcul séparé.
// Déplacer uniquement les produits agrégés après contrôle. Aucune copie des microdonnées.
import {writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {join} from 'node:path';
import {inputs,read,write} from './io.mjs';
import {median,percentile,round,stats,signature} from './models.mjs';
const {dir,cfg}=inputs();
const products=join(dir,'products');
mkdirSync(products,{recursive:true});
const get=name=>read(dir,name+'.json');
const saved={};
function pack(name,data){
  const payload=JSON.stringify(data);
  saved[name]=signature(data);
  writeFileSync(join(products,name+'.txt'),gzipSync(payload,{level:9}).toString('base64')+'\n');
}
const {profile,date,pairs,summary,market}=get('simulation');
const offer=get('offer'),snap=get('snap'),zones=get('zones'),walk=get('walk');
const {od,incoming,outgoing}=get('flows');
if(profile!==cfg.id||date!==cfg.date||offer.date!==date)throw Error('Profil incohérent');
if(snap.unpaired.length)throw Error('IRIS sans territoire');
for(const [file,hash] of Object.entries(snap.inputs)){
  if(cfg.repositoryInputs[file]!==hash)throw Error('Millésime géographique différent');
}
const zoneData={};
for(const [id,{name,density,jobs,population,snap,ll}] of Object.entries(zones)){
  const row=walk[id];
  zoneData[id]={name,density,jobs,population,point:ll?.map(x=>round(x,6))??null,snapCm:snap?.[1]??null,
    inbound:row?.in.length??null,outbound:row?.out.length??null,access:summary[id]};
}
const territory=get('neighbourhoods');
const total=v=>Object.values(v).reduce((a,b)=>a+b,0);
const internal=Object.values(od).reduce((a,b)=>a+total(b),0);
const balance=Object.values(zones).reduce((s,z)=>s+z.jobs,0)-internal-total(incoming);
if(Math.abs(balance)>Object.keys(zones).length*.000051)throw Error('Total des emplois incohérent');
const productsMeta={format:1,profile,date,kind:'simulated',commuteYear:2023,departures:cfg.departures,
  sources:{walk:'© OpenStreetMap contributors · ODbL 1.0, Geofabrik 2026-01-01',
    timetable:'Île-de-France Mobilités · Licence Mobilité, 2026-12-23',
    zones:'Insee RP 2022 et 2023, contours IGN / Insee · Licence Ouverte 2.0'},
  classes:{workers:'observed',population:'observed',density:'derived',jobs:'derived',point:'estimated',
    distance:'derived',snapCm:'derived',inbound:'derived',outbound:'derived',lines:'derived',runs:'derived',
    access:'simulated',base:'simulated',rail:'simulated',all:'simulated',busSeconds:'estimated',
    railSeconds:'estimated',centreJobs45:'simulated',weightedJobs45:'simulated',irisJobs45:'simulated'},
  assumptions:{walkingMps:cfg.walkingMps,maxSnapM:cfg.maxSnapM,accessM:cfg.accessM,directM:cfg.directM,
    sameStopSeconds:cfg.sameStopSeconds,limit:cfg.limit,minWorkers:cfg.minWorkers},
  jobThresholdMinutes:[30,45,60],
  irisFields:['iris','zone','population','snapCm','busSeconds','railSeconds','irisJobs45'],
  journeyFields:['departureIndex','duration','walk','wait','transfer','ride','changes','modeFlag']};
pack('mobility',{...productsMeta,zones:zoneData,pairs});
pack('iris',{...productsMeta,...territory});
const {sample,tooFar,unsnapped,excluded}=get('path-check');
const ratio=sample.filter(s=>s[0]>=50).map(r=>r[1]/r[0]);
const pathCheck={tooFar,unsnapped,excluded,paired:sample.length,
  medianNetworkToStraight:round(median(ratio)),p90NetworkToStraight:round(percentile(ratio,.9)),
  eligibleRatio:ratio.length,proxy:stats(sample.map(r=>({pred:r[3],target:r[2]}))),
  walking:stats(sample.map(r=>({pred:r[4],target:r[2]})))};
const counts={osm:get('osm-stats'),timestamp:get('osm-time').timestamp,offer:offer.stats,
  snapping:snap.stats,iris:snap.iris,matching:get('matching'),pairs:Object.values(od).reduce((n,r)=>n+Object.keys(r).length,0),
  internal:round(internal),externalToRegion:round(total(incoming)),externalFromRegion:round(total(outgoing)),
  jobsResidual:round(balance),pathCheck};
pack('exposures',{kind:'simulated',market});
pack('metro',get('metro'));
for(const set of ['development','holdout'])pack(set,get(set));
write(products,'quality.json',{counts,saved});
console.log(counts);
