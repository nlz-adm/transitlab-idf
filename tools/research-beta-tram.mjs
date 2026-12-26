// Contrôle du transfert du modèle tram figé, sans réglage sur les témoins.
// Validation de surface © Île-de-France Mobilités · ODbL 1.0.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {catchment,indexIris,employmentLookup} from '../assets/beta-study.js';
import {observations} from '../assets/beta-observed.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const json=path=>JSON.parse(read(path));
const initial=json('tools/fixtures/beta-7d3861f.json').traffic;
const later=json('tools/fixtures/idfm-2026-s1.json').cases;
const frozen=json('docs/audit-beta.json');
const check=json('tools/fixtures/tram-2024-2025.json').years[0];
assert.equal(check.file,'audit-tram-2024.zip');
assert.ok(check.A01191.all.days>=250);
const features=['75','77','78','91','92','93','94','95'].flatMap(n=>
  JSON.parse(gunzipSync(read('assets/population-iris/'+n+'.geojson.gz'))).features);
const lookup=indexIris(features);
const jobs=employmentLookup(features,lookup,JSON.parse(gunzipSync(
  Buffer.from(read('assets/etudes/communes.txt').toString(),'base64'))));
const network=json('assets/network-data.json').stations.filter(s=>!s.properties.planned)
  .map(({geometry:{coordinates:[lng,lat]},properties:{line,name}})=>({name,lat,lng,lines:[line]}));
const old=observations.filter(o=>o.source.startsWith('TRAM '));
const cohort=old.filter(o=>!o.key.startsWith('T3'));
const control={key:'T1',source:'TRAM 1',group:'T1'};
const points=new Map([...old,control].map(o=>[o.key,network.filter(p=>p.lines[0]===o.source)]));
assert.equal(points.get('T1').length,37);
assert.equal(old.length,9);
assert.equal(cohort.length,7);
assert.ok(!old.some(o=>o.key===control.key||o.ids.includes('A01191')));
const east=111320*Math.cos(48.85*Math.PI/180);
const distance=(a,b)=>Math.hypot((a.lat-b.lat)*111320,(a.lng-b.lng)*east);
const nearby=(a,b,radius)=>points.get(a).some(s=>points.get(b).some(t=>distance(s,t)<=2*radius));
const departments=o=>[...new Set(points.get(o.key).map(p=>lookup(p.lng,p.lat)?.communeCode?.slice(0,2)).filter(Boolean))].sort();
const median=values=>{
  const sorted=[...values].sort((a,b)=>a-b);
  return (sorted[Math.floor((values.length-1)/2)]+sorted[Math.floor(values.length/2)])/2;
};
const cache=new Map();
// Les prédicteurs des références peuvent encore contenir les gares du témoin.
// L'expérience "absent" les retire aussi quand elles peuvent toucher un disque.
function pools(o,radius,remove=null,v7=false){
  if(remove&&!nearby(o.key,remove.key,radius))remove=null;
  const key=[o.key,radius,remove?.key,v7].join('|');
  if(cache.has(key))return cache.get(key);
  const stops=points.get(o.key);
  const stations=network.filter(s=>s.lines[0]!==o.source&&s.lines[0]!==remove?.source);
  const get=lookup=>catchment(stops,stations,radius,lookup,{},null,
    v7?111320*Math.cos(stops[0].lat*(Math.PI/180)):east);
  const people=get(lookup),work=get(jobs);
  assert.ok(people.coverage>=.95&&people.coverage===work.coverage&&!people.trips.unknown&&!work.trips.unknown,o.key);
  const score=t=>o.key==='T1'?t.fresh+.5*t.shared:Math.round(t.fresh)+.5*Math.round(t.shared);
  const data={residents:score(people.trips),employment:score(work.trips),coverage:people.coverage,unlocated:people.unlocated};
  cache.set(key,data);
  return data;
}
function predictor(o,radius,method,remove){
  if(method==='v7'&&o.key!=='T1'){
    const base=initial['Tramway'+radius].find(r=>r.key===o.key).base;
    assert.equal(pools(o,radius,null,true).residents,base,o.key+' · V7');
    return base;
  }
  const b=pools(o,radius,remove,method==='v7');
  return b.residents+(method==='residents'||method==='v7'?0:b.employment);
}
const ratio=rows=>median(rows.map(r=>r.y/r.base));
function envelope(rows,v7) {
  function range(set){
    const scale=ratio(set);
    const errors=set.map(r=>r.y/(r.base*ratio(set.filter(o=>o.group!==r.group))));
    return [scale*Math.min(1,...errors),scale,scale*Math.max(1,...errors)];
  }
  const factors=range(rows);
  if(!v7)for(const group of new Set(rows.map(r=>r.group)))factors.push(...range(rows.filter(r=>r.group!==group)));
  return [Math.min(...factors),Math.max(...factors)];
}
function predict(o,method,radius,candidates,absence=false) {
  const training=candidates.filter(t=>t.group!==o.group).map(t=>({
    key:t.key,group:t.group,y:t.observed,base:predictor(t,radius,method,absence?o:null)
  }));
  assert.ok(training.every(t=>t.group!==o.group&&t.key!=='T1'));
  const base=predictor(o,radius,method);
  const output={key:o.key,train:training.map(t=>t.key),departments:departments(o)};
  if(!training.length)return {...output,predicted:null,low:null,high:null};
  const predicted=base*ratio(training);
  if(new Set(training.map(r=>r.group)).size<4)return {...output,predicted,low:null,high:null};
  const [lo,hi]=envelope(training,method==='v7');
  return {...output,predicted,low:base*lo,high:base*hi};
}
function assess(predictions,period='2025'){
  const rows=predictions.filter(r=>r.predicted!==null).map(r=>{
    const target=period==='2024'?check.A01191.all.median:
      period==='2025'?old.find(t=>t.key===r.key).observed:later[r.key].median;
    assert.ok(target>0);
    const error=r.predicted-target;
    return {...r,target,error,absolute:Math.abs(error),relativePct:error*100/target,
      covered:r.low===null?null:target>=r.low&&target<=r.high};
  });
  const n=rows.length;
  if(!n)return {n,refused:predictions.length,rows};
  const mean=f=>rows.reduce((sum,r)=>sum+f(r),0)/n;
  const mae=mean(r=>r.absolute);
  const covered=rows.filter(r=>r.covered).length,intervals=rows.filter(r=>r.covered!==null).length;
  return {n,refused:predictions.length-n,mae,bias:mean(r=>r.error),biasPct:mean(r=>r.relativePct),
    mapePct:mean(r=>Math.abs(r.relativePct)),mdapePct:median(rows.map(r=>Math.abs(r.relativePct))),
    wapePct:mae/mean(r=>r.target)*100,rmse:Math.sqrt(mean(r=>r.error*r.error)),
    minError:Math.min(...rows.map(r=>r.error)),maxError:Math.max(...rows.map(r=>r.error)),
    maxAbs:Math.max(...rows.map(r=>r.absolute)),maxAbsPct:Math.max(...rows.map(r=>Math.abs(r.relativePct))),
    covered,intervals,coveragePct:intervals?100*covered/intervals:null,rows};
}

const methods=['v7','residents','jobs'];
const references=method=>method==='v7'?old:cohort;
const annual=ps=>({y2025:assess(ps),s12026:assess(ps,'2026')});
const result={source:'© Île-de-France Mobilités · validations ODbL 1.0',byRadius:{},diagnostics:{},territory:{}};
for(const radius of [500,800,1000]){
  const block={};
  for(const method of methods){
    const predictions=cohort.map(o=>predict(o,method,radius,references(method)));
    block[method]=annual(predictions);
    if(method==='v7'||method===(radius===800?'jobs':'residents')){
      const baseline=frozen.internal['Tramway'+radius][method==='v7'?'before':'after'];
      for(const row of predictions){
        const reference=baseline.rows.find(r=>r.key===row.key);
        assert.ok(Math.abs(reference.predicted-row.predicted)<1e-5,row.key+' · '+method);
      }
    }
  }
  result.byRadius[radius]=block;
}
const common=cohort.filter(o=>o.key!=='T2');
const diagnostic=(key,targets,train,exclude=false)=>{
  const rows=targets.map(o=>predict(o,'jobs',800,train(o),exclude));
  result.diagnostics[key]=annual(rows);
};
diagnostic('sixWithT2',common,()=>cohort);
diagnostic('sixWithoutT2',common,()=>common);
diagnostic('sevenWithT3',cohort,()=>old);
diagnostic('trainingNetworkWithoutTarget',cohort,()=>cohort,true);
diagnostic('trainingOutsideDisks',cohort,o=>cohort.filter(t=>!nearby(o.key,t.key,800)));
for(const dept of new Set(cohort.flatMap(departments))){
  const targets=cohort.filter(o=>departments(o).includes(dept));
  const others=cohort.filter(o=>!departments(o).includes(dept));
  const rows=targets.map(o=>predict(o,'jobs',800,others,true));
  assert.ok(rows.every(r=>r.train.every(k=>!departments({key:k}).includes(dept))));
  result.territory[dept]=annual(rows);
}
// Diagnostic complémentaire après examen des conditions d'emploi de V8.
// T8 est bifurqué, ce qui le rend incompatible avec la règle d'affichage.
const straight=cohort.filter(o=>o.key!=='T8');
diagnostic('sixWithT8',straight,()=>cohort);
diagnostic('sixWithoutT8',straight,()=>straight);
diagnostic('branchedT8',cohort.filter(o=>o.key==='T8'),()=>straight);
diagnostic('tyreLines',cohort.filter(o=>['T5','T6'].includes(o.key)),()=>cohort.filter(o=>!['T5','T6'].includes(o.key)));
diagnostic('heldoutT3Group',old.filter(o=>o.group==='T3'),()=>cohort);
// Vérifier qu'un changement du comptage de la cible ne modifie ni sa
// prédiction ni son enveloppe lors de la validation par groupe.
for(const method of methods)for(const o of cohort){
  const before=predict(o,method,800,references(method));
  const masking=references(method).map(t=>t.group===o.group?{...t,observed:NaN}:t);
  assert.deepEqual(predict({...o,observed:NaN},method,800,masking),before);
}
result.contribution={};
for(const period of ['y2025','s12026']){
  const before=result.byRadius[800].v7[period],after=result.byRadius[800].jobs[period];
  const change=before.rows.map((r,i)=>{
    const row=after.rows[i];
    assert.equal(row.key,r.key);
    assert.equal(row.target,r.target);
    return {key:r.key,reduction:r.absolute-row.absolute};
  });
  const total=change.reduce((n,r)=>n+r.reduction,0);
  result.contribution[period]=change.map(({key,reduction})=>({key,reduction,share:total?reduction*100/total:null}));
}
result.diagnostics.v7SixWithT2=annual(common.map(o=>predict(o,'v7',800,old)));
const info=pools(control,800);
const stress={stops:points.get(control.key).length,unlocated:info.unlocated,areaCoverage:info.coverage,eligible:false};
for(const method of methods)stress[method]=assess([predict(control,method,800,references(method))],'2024');
result.transportability=stress;
if(process.argv.includes('--json'))console.log(JSON.stringify(result,(_,v)=>typeof v==='number'?+v.toFixed(5):v,2));
else {
  const summaries=[];
  const one=(experiment,period,{rows,...metrics})=>summaries.push({experiment,period,...Object.fromEntries(
    Object.entries(metrics).map(([k,v])=>[k,v===null?v:+v.toFixed(2)]))});
  const both=(label,d)=>{one(label,'2025',d.y2025);one(label,'2026',d.s12026);};
  for(const [radius,block] of Object.entries(result.byRadius))for(const method of methods)both(radius+' '+method,block[method]);
  for(const [key,d] of Object.entries(result.diagnostics))both(key,d);
  for(const [dept,d] of Object.entries(result.territory))both(dept,d);
  for(const method of methods)one('T1 '+method,'2024',stress[method]);
  console.table(summaries);
}
