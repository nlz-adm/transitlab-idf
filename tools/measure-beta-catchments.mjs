// Reconstituer les bassins des références à partir des mêmes données que la bêta.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {indexIris,catchment} from '../assets/beta-study.js';
import {observations} from '../assets/beta-observed.js';

const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url));
const lookup=indexIris(['75','77','78','91','92','93','94','95'].flatMap(n=>JSON.parse(gunzipSync(read('population-iris/'+n+'.geojson.gz'))).features));
const network=JSON.parse(read('network-data.json')).stations.filter(s=>!s.properties.planned)
  .map(({geometry:{coordinates:[lng,lat]},properties:{line,name}})=>({name,lat,lng,lines:[line]}));
const result=observations.map(({key,source,names})=>{
  const stops=network.filter(s=>s.lines[0]===source && (!names.length || names.includes(s.name)));
  if(!stops.length || (names.length && stops.length!==names.length)) throw Error(key+' · gares manquantes');
  const stations=network.filter(s=>!stops.includes(s));
  return {key,count:stops.length,pools:[500,800,1000].map(radius=>{
    const {trips,coverage}=catchment(stops,stations,radius,lookup);
    if(coverage<.95 || trips.unknown) throw Error(key+' · couverture incomplète');
    return [Math.round(trips.fresh),Math.round(trips.shared)];
  })};
});
console.log(JSON.stringify(result));
