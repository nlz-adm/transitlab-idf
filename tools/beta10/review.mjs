// Reproductible depuis les seuls agrégats. Les témoins ne sont chargés qu'en mode --final.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {quality} from './quality.mjs';
import {signature,joinTargets,develop} from './models.mjs';
import {validate} from './validate.mjs';
import {metroReview} from './metro.mjs';
import {stationReview} from './stations.mjs';

export const json=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)));
const {counts,saved}=json('quality.json');
export const cfg=json('idf.json');
export const lock=json('selection.json');
export function unpack(name){
  const prefix=['mobility','iris'].includes(name)?'../../assets/beta10/':'';
  const base64=readFileSync(new URL(prefix+name+'.txt',import.meta.url),'ascii');
  const obj=JSON.parse(gunzipSync(Buffer.from(base64,'base64')));
  if(signature(obj)!==saved[name])throw Error('Empreinte invalide · '+name);
  return obj;
}
export function review(final=false){
  const data=unpack('mobility'),iris=unpack('iris'),training=unpack('development');
  const coverage=quality(data,iris,cfg);
  const design=develop(joinTargets(data,training,cfg),cfg);
  if(design.design!==lock.design||design.winner!==lock.winner)throw Error('Sélection modifiée');
  const result={profile:cfg.id,reference:'4fb9dc894a5cbcdbcc96643473543d4c94ca7110',
    counts,coverage,choice:design.winner,
    development:Object.fromEntries(Object.entries(design.result).map(([m,{trained,band,...r}])=>[m,r]))};
  if(final){
    result.holdout=validate(data,training,unpack('holdout'),cfg,lock);
    const {market}=unpack('exposures');
    result.suburban=stationReview(market,cfg);
    result.metro=metroReview(unpack('metro'),market,cfg);
  }
  return result;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  console.log(JSON.stringify(review(process.argv.includes('--final')),null,2));
}
