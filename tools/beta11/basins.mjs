// Mesures des bassins et appariement. Les cibles des nouvelles stations n'entrent jamais ici.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {observations} from '../../assets/beta-observed.js';
import {indexIris,employmentLookup,catchment} from '../../assets/beta-study.js';
import {trafficFit,trafficSupport,validations} from '../../assets/beta-calibration.js';
import {estimateMetro} from '../../assets/beta-metro.js';
import {json,unpack,cfg} from '../beta10/review.mjs';
import {plan} from './routes.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url));
export const archive=json('../../docs/validation-metro.json').results['800'];
export const original=observations.filter(r=>r.source.startsWith('METRO '));
export const prior=[...JSON.parse(read('tools/audit-beta-holdout.mjs').toString().split('const cases=')[1].split(';')[0]),
  ...json('../fixtures/metro-reserve.json')];
export const source=unpack('metro');
const network=JSON.parse(read('assets/network-data.json')).stations.filter(s=>!s.properties.planned)
  .map(({geometry:{coordinates:[lng,lat]},properties:{line,name}})=>({name,lat,lng,lines:[line],line}));
const near=(a,b)=>a.line===b.line&&Math.hypot((a.lat-b.lat)*111320,(a.lng-b.lng)*73200)<=150;
const one=xs=>xs.length===1?xs[0]:null;
export function refs(r){
  return network.filter(p=>p.line===r.source&&r.names.includes(p.name)).map(p=>one(source.refs.filter(q=>near(q,p))));
}
export function basins(only=null){
  const needJobs=only!=='residents';
  const communes=needJobs&&JSON.parse(gunzipSync(Buffer.from(read('assets/etudes/communes.txt').toString(),'base64')));
  const features=cfg.departments.flatMap(n=>JSON.parse(gunzipSync(read('assets/population-iris/'+n+'.geojson.gz'))).features);
  const lookup=indexIris(features),jobs=needJobs&&employmentLookup(features,lookup,communes);
  const radius=plan.radius,config={intensity:100,overlap:50};
  const fit=trafficFit('Metro',radius,true),res=trafficFit('Metro',radius,false);
  return function predict(line,stops){
    if(!stops.length||stops.some(r=>!r))return {};
    const other=network.filter(s=>!stops.includes(s));
    const r=catchment(stops,other,radius,lookup);
    r.extension=line;
    if(!needJobs)return {residents:trafficSupport(r,res)?null:validations(r,res,config)};
    const emp=catchment(stops,other,radius,jobs);
    if(!emp.trips.unknown&&r.coverage===emp.coverage)r.employment=emp.trips;
    if(only==='v8')return {v8:trafficSupport(r,fit)?null:validations(r,fit,config)};
    if(only==='v9')return {v9:estimateMetro(r,radius,config)};
    return {
      residents:trafficSupport(r,res)?null:validations(r,res,config),
      v8:trafficSupport(r,fit)?null:validations(r,fit,config),
      v9:estimateMetro(r,radius,config)
    };
  };
}
export function stationPrediction(predict,ref){
  return predict(ref.line,[one(network.filter(p=>near(p,ref)))]);
}
export function historicalPrediction(predict,row){
  const stops=network.filter(p=>p.line===row.source&&row.names.includes(p.name));
  if(stops.length!==row.names.length)throw Error('Station manquante '+row.key);
  return predict(row.source,stops);
}
