// Tests hors ligne, aucune mesure ni variable d'offre des témoins dans la sélection.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {indexIris,employmentLookup,catchment} from '../assets/beta-study.js';
import {trafficFit,metroInputs,validations,trafficSupport} from '../assets/beta-calibration.js';
import {candidates,train,fitMetro,estimateMetro,metroFit} from '../assets/beta-metro.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const json=p=>JSON.parse(read(p));
const metro=json('tools/fixtures/metro-controle.json');
const prior=JSON.parse(read('tools/audit-beta-holdout.mjs').toString().split('const cases=')[1].split(';')[0]);
const cases=json('tools/fixtures/metro-reserve.json').map(r=>({...r,...metro.control[r.key]}));
const network=json('assets/network-data.json').stations.filter(s=>!s.properties.planned)
  .map(({geometry:{coordinates:[lng,lat]},properties:{line,name}})=>({name,lat,lng,lines:[line]}));
const communes=JSON.parse(gunzipSync(Buffer.from(read('assets/etudes/communes.txt').toString(),'base64')));
const features=['75','77','78','91','92','93','94','95'].flatMap(n=>JSON.parse(gunzipSync(read('assets/population-iris/'+n+'.geojson.gz'))).features);
const lookup=indexIris(features),jobs=employmentLookup(features,lookup,communes);
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
const median=a=>{const b=[...a].sort((x,y)=>x-y);return (b[Math.floor(b.length/2)]+b[Math.floor((b.length-1)/2)])/2;};
const metrics=rows=>{
  if(!rows.length)return {n:0};
  const errors=rows.map(r=>r.mid-r.target);
  const rel=errors.map((e,i)=>100*e/rows[i].target);
  return {n:rows.length,lines:new Set(rows.map(r=>r.line)).size,mae:mean(errors.map(Math.abs)),
    bias:mean(errors),mdapePct:median(rel.map(Math.abs)),mapePct:mean(rel.map(Math.abs)),
    wapePct:100*mean(errors.map(Math.abs))/mean(rows.map(r=>r.target)),
    min:Math.min(...errors),max:Math.max(...errors),maxAbsolute:Math.max(...errors.map(Math.abs)),
    worstRelativePct:Math.max(...rel.map(Math.abs)),covered:rows.filter(r=>r.low<=r.target&&r.high>=r.target).length,
    coveragePct:100*mean(rows.map(r=>+(r.low<=r.target&&r.high>=r.target))),
    width:mean(rows.map(r=>r.high-r.low)),rows:rows.map((r,i)=>({...r,error:errors[i],relativePct:rel[i]}))};
};
const groups=rows=>[...new Set(rows.map(r=>r.group))];
const ref=(r,f)=>{
  const mid=(r.fresh+r.newJobs+.5*(r.shared+r.oldJobs))*f.ratio;
  return {mid,low:mid*f.min,high:mid*f.max};
};
function development(radius){
  const rows=metroInputs(radius),full=metroFit(radius),scores={};
  // Pour chaque candidat, extrêmes symétriques calculés sur l'apprentissage seul.
  for(const name of [...candidates,'nested']){
    const results=[];
    for(const g of groups(rows)){
      const sample=rows.filter(t=>t.group!==g);
      const old=trafficFit('Metro',radius,true,g);
      const nested=fitMetro(sample);
      for(const r of rows.filter(t=>t.group===g)){
        const before=ref(r,old),id={key:r.key,line:g,target:r.target};
        if(name==='nested'){results.push({...id,...nested.estimate(r,before)});continue;}
        if(name==='v8'){results.push({...id,...before});continue;}
        const mid=train(sample,name)(r),limits=[mid];
        for(const h of groups(sample)){
          const pred=train(sample.filter(t=>t.group!==h),name);
          const factor=Math.max(...sample.filter(t=>t.group===h).map(t=>Math.max(t.target/pred(t),pred(t)/t.target)));
          limits.push(pred(r)*factor,pred(r)/factor);
        }
        results.push({...id,mid,low:Math.min(...limits),high:Math.max(...limits)});
      }
    }
    scores[name]=metrics(results);
  }
  return {winner:full.model,loss:full.scores,folds:full.folds,scores};
}
function assess(p,radius){
  const {key,source,names}=p;
  const stops=network.filter(s=>s.lines[0]===source&&names.includes(s.name));
  assert.equal(stops.length,names.length);
  const stations=network.filter(s=>!stops.includes(s));
  const result=catchment(stops,stations,radius,lookup);
  result.extension=source;
  const emp=catchment(stops,stations,radius,jobs);
  if(!emp.trips.unknown&&result.coverage===emp.coverage)result.employment=emp.trips;
  const cfg={intensity:100,overlap:50},fit=trafficFit('Metro',radius,true);
  const reason=p.days<250?'jours':trafficSupport(result,fit);
  const before=reason?null:validations(result,fit,cfg);
  const after=reason?null:estimateMetro(result,radius,cfg);
  const service=metro.service[key];
  const walk=catchment(stops,stations,radius/1.2,lookup);
  const walkEmp=catchment(stops,stations,radius/1.2,jobs);
  const walkScore=validations({...walk,employment:walkEmp.trips},fit,cfg);
  const jobsOff=validations(result,trafficFit('Metro',radius,false),cfg);
  const otherWeights=[0,100].map(overlap=>validations(result,fit,{...cfg,overlap})?.mid??null);
  return {key,line:source,n:stops.length,reason,days:p.days,target:p.observed,s1:p.s1,s1days:p.s1days,
    residents:result.total,extra:result.added,jobs:emp.total,rail250:result.lines,
    sampledAreaKm2:result.sampledAreaKm2,residentsPerKm2:result.total/result.sampledAreaKm2,
    jobsPerKm2:emp.total/emp.sampledAreaKm2,
    employmentIndex:result.employment,residentialIndex:result.trips,service,
    walkResidents:walk.total,walkStress:walkScore?.mid??null,residentialPrediction:jobsOff?.mid??null,
    overlapStress:otherWeights,before,after};
}
function compare(items,s1=false){
  const pairs=items.filter(r=>r.before&&r.after&&(!s1||r.s1days>=.95*129));
  const stats=k=>metrics(pairs.map(r=>({key:r.key,line:r.line,target:s1?r.s1:r.target,...r[k]})));
  return {refused:items.length-pairs.length,before:stats('before'),after:stats('after')};
}
const dev=groups(metroInputs(800));
for(const p of cases){
  assert(!dev.includes(p.source.replace('METRO ','M')));
  assert(!prior.some(t=>t.source===p.source||t.ids.some(i=>p.ids.includes(i))));
}
const report={reference:'fc214b4666a710f282b6f18174b4e84af80df376',attribution:metro.source,results:{}};
for(const radius of [500,800,1000]){
  const training=development(radius);
  const diagnostic=prior.filter(p=>p.days>=250).map(p=>assess(p,radius));
  const final=cases.map(p=>assess(p,radius));
  report.results[radius]={training,diagnostic,transfer:compare(diagnostic),final,control:compare(final),repeat:compare(final,true)};
}
console.log(JSON.stringify(report,(_,v)=>typeof v==='number'?Number(v.toFixed(5)):v,2));
