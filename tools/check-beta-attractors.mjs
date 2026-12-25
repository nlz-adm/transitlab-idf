// Sensibilité de la prévision de validations, sans modifier la bêta.
// Exécution depuis la racine du dépôt avec node tools/check-beta-attractors.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {trafficFit} from '../assets/beta-calibration.js';
import {observations} from '../assets/beta-observed.js';
import {catchment,indexIris,employmentLookup} from '../assets/beta-study.js';

const read=file=>readFileSync(new URL('../assets/'+file,import.meta.url));
const communes=JSON.parse(gunzipSync(Buffer.from(read('etudes/communes.txt').toString(),'base64')));
const features=['75','77','78','91','92','93','94','95'].flatMap(dept=>
  JSON.parse(gunzipSync(read('population-iris/'+dept+'.geojson.gz'))).features);
const lookup=indexIris(features);
const network=JSON.parse(read('network-data.json')).stations.filter(s=>!s.properties.planned)
  .map(({geometry:{coordinates:[lng,lat]},properties:{line,name}})=>({name,lat,lng,lines:[line]}));

// Répartir les emplois salariés 2023 uniformément dans la commune, Paris compris.
// Substituer ce proxy à la population pour appliquer le même maillage de 75 m,
// la même correction de recouvrement et le même poids géographique EGT.
// Il s'agit d'une hypothèse de sensibilité, pas d'une localisation des postes.
const employment=employmentLookup(features,lookup,communes);

// Détecter un potentiel de liaison, sans supposer de correspondance effective.
// Chaque arrêt compte une fois, quel que soit le nombre de lignes proches.
const transferRadius=250;
function indicators(key,radius) {
  const {source,names}=observations.find(o=>o.key===key);
  const stops=network.filter(s=>s.lines[0]===source && (!names.length || names.includes(s.name)));
  assert.ok(stops.length && (!names.length || stops.length===names.length),key+' · arrêts manquants');
  const stations=network.filter(s=>!stops.includes(s));
  const other=stations.filter(s=>s.lines[0]!==source);
  const east=111320*Math.cos(stops[0].lat*Math.PI/180);
  const close=stops.filter(s=>other.some(t=>
    Math.hypot((s.lng-t.lng)*east,(s.lat-t.lat)*111320)<=transferRadius));
  const {trips,coverage}=catchment(stops,stations,radius,employment);
  assert.ok(coverage>=.95 && !trips.unknown,key+' · couverture incomplète');
  return {jobPair:[Math.round(trips.fresh),Math.round(trips.shared)],jobs:Math.round(trips.fresh)+.5*Math.round(trips.shared),share:close.length/stops.length};
}

// Quatre scénarios fixés avant les tests. Un arrêt proche d'une autre ligne
// reçoit un poids double dans la variante de correspondances, ce qui donne
// un multiplicateur de 1 à 2 sur le projet si les arrêts ont le même poids.
const models={
  initial:r=>r.base,
  emplois:r=>r.base+r.jobs,
  liaisons:r=>r.base*(1+r.share),
  cumul:r=>(r.base+r.jobs)*(1+r.share)
};
const sum=xs=>xs.reduce((a,b)=>a+b,0);
function median(xs) {
  const sorted=[...xs].sort((a,b)=>a-b);
  const i=Math.floor(sorted.length/2);
  return xs.length%2 ? sorted[i] : (sorted[i-1]+sorted[i])/2;
}
const pct=x=>+(100*x).toFixed(1);
const summary=[],details=[];
for(const mode of ['Metro','Tramway']) for(const radius of [500,800,1000]) {
  const {tests,error}=trafficFit(mode,radius,false);
  const rows=tests.map(t=>({...t,...indicators(t.key,radius)}));
  for(const [model,score] of Object.entries(models)) {
    const diffs=rows.map(r=>{
      // Exclure aussi les autres phases de M4 et M12, ou l'autre partie de T3.
      const train=rows.filter(o=>o.group!==r.group);
      const prediction=score(r)*median(train.map(o=>o.target/score(o)));
      if(model==='initial') assert.equal(prediction,r.predicted);
      if(model==='emplois' && mode==='Metro'){
        const fitted=trafficFit(mode,radius,true).tests.find(t=>t.key===r.key);
        assert.equal(prediction,fitted.predicted);
      }
      details.push({mode,radius,model,key:r.key,observed:r.target,prediction:Math.round(prediction),
        residentIndex:r.base,employmentIndex:r.jobs,jobPair:r.jobPair,connectionPct:pct(r.share)});
      return Math.abs(prediction-r.target);
    });
    const relative=median(diffs.map((d,i)=>d/rows[i].target));
    if(model==='initial') assert.ok(Math.abs(relative-error)<1e-10);
    summary.push({mode,radius,model,n:rows.length,mdapePct:pct(relative),
      wapePct:pct(sum(diffs)/sum(rows.map(r=>r.target))),
      improved:diffs.filter((d,i)=>d<Math.abs(rows[i].predicted-rows[i].target)).length});
  }
}
if(process.argv.includes('--json')) console.log(JSON.stringify({transferRadius,summary,details},null,2));
else console.table(summary);
