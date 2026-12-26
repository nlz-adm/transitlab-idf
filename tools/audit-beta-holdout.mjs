// Validation spatiale externe. Aucun de ces projets n'alimente les coefficients.
// Version de référence 7d3861f21fdce8bd9934ad82e9480564042cf516.
// © Île-de-France Mobilités · validations 2025, ODbL 1.0, docs/ETALONNAGE.md.
// Périmètre fixé avant les calculs, M1, M5, M7 et M10, prolongements 1980–2000.
// Historique RATP https://www.ratp.fr/decouvrir/patrimoine/histoire-metro-ligne-7
// Même adresse pour 1 et 5. M10 https://ratp.histolab.fr/uploads/r/null/2/0/5/205fb953ee3752d5cb51ca4884dcd4dd18919da83714601563c97c2c2d8cb2c7/FRAHRATP_PER001_198204.pdf#page=7
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {indexIris,catchment,employmentLookup} from '../assets/beta-study.js';
import {trafficFit,validations} from '../assets/beta-calibration.js';
import {observations} from '../assets/beta-observed.js';

const cases=[
  {"key":"M1-1992","source":"METRO 1","ids":["269","414"],"names":["Esplanade de la Défense","La Défense"],"days":245,"observed":49845},
  {"key":"M5-1985","source":"METRO 5","ids":["80","79"],"names":["Bobigny-Pantin - Raymond Queneau","Bobigny Pablo Picasso"],"days":261,"observed":33885},
  {"key":"M7-1982","source":"METRO 7","ids":["442"],"names":["Le Kremlin-Bicêtre"],"days":261,"observed":8930},
  {"key":"M7-1985","source":"METRO 7","ids":["896","898","897"],"names":["Villejuif - Léo Lagrange","Villejuif Paul Vaillant-Couturier","Villejuif - Louis Aragon"],"days":259,"observed":30067},
  {"key":"M7-1987","source":"METRO 7","ids":["412"],"names":["La Courneuve 8 Mai 1945"],"days":260,"observed":18599},
  {"key":"M10-1980","source":"METRO 10","ids":["99"],"names":["Boulogne - Jean Jaurès"],"days":261,"observed":12624},
  {"key":"M10-1981","source":"METRO 10","ids":["100"],"names":["Boulogne - Pont de Saint-Cloud"],"days":261,"observed":9927}
];
const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url));
const communes=JSON.parse(gunzipSync(Buffer.from(read('etudes/communes.txt').toString(),'base64')));
const features=['75','77','78','91','92','93','94','95'].flatMap(n=>
  JSON.parse(gunzipSync(read('population-iris/'+n+'.geojson.gz'))).features);
const lookup=indexIris(features);
const jobs=employmentLookup(features,lookup,communes);
const network=JSON.parse(read('network-data.json')).stations.filter(s=>!s.properties.planned)
  .map(({geometry:{coordinates:[lng,lat]},properties:{line,name}})=>({name,lat,lng,lines:[line]}));
const metro=observations.filter(o=>o.source.startsWith('METRO '));
const median=values=>{
  const n=values.length, sorted=[...values].sort((a,b)=>a-b);
  return (sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2;
};
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
const round=n=>+n.toFixed(2);
const points=[];
for(const {key,source,ids,names,days,observed} of cases) {
  assert.ok(!metro.some(o=>o.source===source||o.ids.some(id=>ids.includes(id))),key+' · contamination');
  const stops=network.filter(s=>s.lines[0]===source && names.includes(s.name));
  assert.deepEqual(stops.map(s=>s.name).sort(),[...names].sort());
  const stations=network.filter(s=>!stops.includes(s));
  for(const radius of [500,800,1000]) {
    const data=catchment(stops,stations,radius,lookup);
    const employment=catchment(stops,stations,radius,jobs);
    if(assessmentComplete(data,employment))data.employment=employment.trips;
    const cfg={overlap:50,intensity:100};
    const residents=trafficFit('Metro',radius,false);
    const solo=validations(data,residents,cfg);
    const combined=validations(data,trafficFit('Metro',radius,true),cfg);
    const simple=stops.length*median(residents.tests.map(t=>t.target/t.count));
    const point={key,source,days,radius,observed,unlocated:data.unlocated,coverage:data.coverage,primary:days>=250,
      simple,solo:solo?.mid??null,combined:combined?.mid??null,low:combined?.low??null,high:combined?.high??null};
    points.push(point);
  }
}
function assessmentComplete(data,employment){
  return data.coverage>=.95&&employment.coverage===data.coverage&&!employment.trips.unknown;
}
function metrics(rows,model) {
  const valid=rows.filter(r=>Number.isFinite(r[model]));
  if(!valid.length)return {n:0};
  const err=valid.map(r=>r[model]-r.observed);
  const rel=valid.map((r,i)=>100*err[i]/r.observed);
  return {n:valid.length,bias:round(mean(err)),mae:round(mean(err.map(Math.abs))),
    rmse:round(Math.sqrt(mean(err.map(e=>e**2)))),biasPct:round(mean(rel)),
    mapePct:round(mean(rel.map(Math.abs))),mdapePct:round(median(rel.map(Math.abs))),
    wapePct:round(100*mean(err.map(Math.abs))/mean(valid.map(r=>r.observed))),
    covered:model==='combined'?valid.filter(r=>r.low<=r.observed&&r.observed<=r.high).length:null};
}
const results=[];
for(const radius of [500,800,1000])for(const includeShort of [false,true]) {
  const set=points.filter(p=>p.radius===radius&&(p.primary||includeShort));
  for(const model of ['simple','solo','combined'])results.push({radius,includeShort,model,...metrics(set,model)});
}
// Suppression d'une ligne de contrôle à la fois, sans recalibrer les modèles.
// Les six phases sur trois lignes ne sont pas six réplications indépendantes.
const robustness=[];
const main=points.filter(p=>p.radius===800&&p.primary);
for(const line of new Set(main.map(p=>p.source))) {
  const others=main.filter(p=>p.source!==line);
  for(const model of ['simple','solo','combined'])robustness.push({omitted:line,model,...metrics(others,model)});
}
const details=points.map(p=>({...p,
  absoluteError:p.combined===null?null:Math.abs(p.combined-p.observed),
  relativeErrorPct:p.combined===null?null:100*(p.combined-p.observed)/p.observed}));
if(process.argv.includes('--json'))console.log(JSON.stringify({details,results,robustness},null,2));
else {
  console.table(details.filter(p=>p.radius===800).map(p=>Object.fromEntries(
    Object.entries(p).map(([k,v])=>[k,typeof v==='number'?round(v):v]))));
  console.table(results);
  console.table(robustness);
}
