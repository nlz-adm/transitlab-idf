// Reconstituer les bassins des références à partir des mêmes données que la bêta.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {indexIris,catchment,employmentLookup} from '../assets/beta-study.js';
import {observations} from '../assets/beta-observed.js';

const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url));
const features=['75','77','78','91','92','93','94','95'].flatMap(n=>JSON.parse(gunzipSync(read('population-iris/'+n+'.geojson.gz'))).features);
const lookup=indexIris(features);
const jobs=employmentLookup(features,lookup,JSON.parse(gunzipSync(Buffer.from(read('etudes/communes.txt').toString(),'base64'))));
const network=JSON.parse(read('network-data.json')).stations.filter(s=>!s.properties.planned)
  .map(({geometry:{coordinates:[lng,lat]},properties:{line,name}})=>({name,lat,lng,lines:[line]}));
const result=observations.map(({key,source,names})=>{
  const stops=network.filter(s=>s.lines[0]===source && (!names.length || names.includes(s.name)));
  if(!stops.length || (names.length && stops.length!==names.length)) throw Error(key+' · gares manquantes');
  const stations=network.filter(s=>!stops.includes(s));
  const measure=lookup=>[500,800,1000].map(radius=>{
    const {trips,coverage}=catchment(stops,stations,radius,lookup);
    if(coverage<.95 || trips.unknown) throw Error(key+' · couverture incomplète');
    return [Math.round(trips.fresh),Math.round(trips.shared)];
  });
  return {key,unlocated:stops.filter(s=>!lookup(s.lng,s.lat)).map(s=>s.name),count:stops.length,pools:measure(lookup),employment:measure(jobs)};
});
console.log(JSON.stringify(result));
