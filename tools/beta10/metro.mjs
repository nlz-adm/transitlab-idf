// Le premier contrôle réemploie les prolongements de la bêta 9.
// Le second force l’analogie sur des stations existantes étrangères au réglage.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {observations} from '../../assets/beta-observed.js';
import {indexIris,employmentLookup,catchment} from '../../assets/beta-study.js';
import {estimateMetro} from '../../assets/beta-metro.js';
import {unique,median,percentile,round,mean,stats} from './models.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const json=p=>JSON.parse(read(p));
const dist=(a,b)=>Math.hypot((a.lat-b.lat)*111320,(a.lng-b.lng)*73200);
function nearest(points,from){
  const found=points.filter(p=>p.line===from.line&&dist(p,from)<=150);
  return found.length===1?found[0]:null;
}
export function metroReview(source,market,profile){
  if(source.kind!=='observed'||source.source!=='IDFM-2025')throw Error('Source non admissible');
  const stations=json('assets/network-data.json').stations.filter(s=>!s.properties.planned)
    .map(({geometry:{coordinates:[lng,lat]},properties:{line,name}})=>({name,lat,lng,lines:[line],line}));
  const known=json('docs/validation-metro.json').results['800'];
  const original=observations.filter(r=>r.source.startsWith('METRO '));
  const history=JSON.parse(read('tools/audit-beta-holdout.mjs').toString().split('const cases=')[1].split(';')[0]);
  const prior=[...history,...json('tools/fixtures/metro-reserve.json')];
  const value=station=>station?.platforms.reduce((n,id)=>n+(market[id]?.all??0),0);
  function index(r){
    const group=stations.filter(s=>s.line===r.source&&r.names.includes(s.name));
    const part=group.map(s=>value(nearest(source.refs,s)));
    return group.length===r.names.length&&part.every(n=>n>0)?part.reduce((s,n)=>s+n,0):null;
  }
  const train=original.map(r=>({line:r.source,x:index(r),target:r.observed,key:r.key}));
  const usable=train.filter(r=>r.x>0);
  const fit=rows=>{
    if(!rows.length||rows.some(r=>profile.metroHoldout.includes(r.line)))throw Error('Échantillon métro invalide');
    return median(rows.map(r=>r.target/r.x));
  };
  const scale=fit(usable);
  const errors=usable.map(r=>Math.abs(r.target-r.x*fit(usable.filter(t=>r.line!==t.line))));
  const band=percentile(errors,profile.sensitivityQuantile);
  function compare(rows){
    const both=rows.filter(r=>r.x>0&&r.baseline);
    const before=both.map(r=>({pred:r.baseline.mid,target:r.target}));
    const after=both.map(r=>({pred:r.x*scale,target:r.target}));
    const covered=both.filter(r=>r.baseline.low<=r.target&&r.target<=r.baseline.high).length;
    return {eligible:rows.length,matched:both.length,refused:rows.filter(r=>!(r.x>0)||!r.baseline).map(r=>r.key),
      before:{...stats(before),covered,coverage:both.length?round(100*covered/both.length):null,
        meanWidth:round(mean(both.map(r=>r.baseline.high-r.baseline.low)))},
      after:stats(after,band),
      details:both.map((r,i)=>({key:r.key,target:r.target,x:round(r.x),before:round(before[i].pred),
        after:round(after[i].pred),error:round(after[i].pred-r.target)}))};
  }
  const transfer=label=>compare(known[label].after.rows.map(r=>({key:r.key,
    x:index(prior.find(p=>p.key===r.key)),target:r.target,baseline:r})));
  const communes=JSON.parse(gunzipSync(Buffer.from(read('assets/etudes/communes.txt').toString(),'base64')));
  const features=profile.departments.flatMap(n=>JSON.parse(gunzipSync(read('assets/population-iris/'+n+'.geojson.gz'))).features);
  const lookup=indexIris(features),jobs=employmentLookup(features,lookup,communes);
  const controls=source.controls.map(p=>{
    if(!profile.metroHoldout.includes(p.line)||train.some(r=>r.line===p.line)||
       [...original,...prior].some(r=>r.ids.includes(p.code)))throw Error('Contamination des témoins métro');
    const station=nearest(stations,p);
    let baseline=null;
    if(station){
      const other=stations.filter(s=>s!==station);
      const result=catchment([station],other,800,lookup);
      const emp=catchment([station],other,800,jobs);
      result.extension=p.line;
      if(!emp.trips.unknown&&result.coverage===emp.coverage)result.employment=emp.trips;
      baseline=estimateMetro(result,800,{intensity:100,overlap:50});
    }
    return {key:p.line+' · '+p.name,target:p.target,x:value(p),baseline};
  });
  return {training:usable.length,lines:unique(usable.map(r=>r.line)),omitted:train.filter(r=>!r.x).map(r=>r.key),
    factor:round(scale),transfer:transfer('transfer'),control:transfer('control'),
    excluded:source.reasons,newStations:compare(controls)};
}
