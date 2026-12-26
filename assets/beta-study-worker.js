import {unpackBand} from './beta-terrain.js?v=8';
import {analyse,validate} from './beta-study.js?v=8';
import {decode} from './rail-motion.js?v=9';

import {commuteStudy} from './beta-commutes.js?v=8';
import {buildNetwork} from './beta-routing.js?v=8';
let network;
const files=new Map();
function read(path) {
  if(!files.has(path)) files.set(path, (async()=>{
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok) throw Error(path);
    if(path.endsWith('.txt')) {
      const raw=await decode(await r.text());
      return path.includes('/relief-')?unpackBand(raw):raw;
    }
    if(!path.endsWith('.gz')) return r.json();
    const bytes=new Uint8Array(await r.arrayBuffer());
    if(bytes[0]!==31) return JSON.parse(new TextDecoder().decode(bytes));
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  })().catch(error=>{files.delete(path); throw error;}));
  return files.get(path);
}
self.onmessage=async({data})=>{
  const {id,paths}=data;
  try {
    validate(data);
    const {departments}=await read('./population-iris-index.json');
    const points=paths.flat();
    const south=Math.min(...points.map(s=>s.lat))-.011, north=Math.max(...points.map(s=>s.lat))+.011;
    const west=Math.min(...points.map(s=>s.lng))-.016, east=Math.max(...points.map(s=>s.lng))+.016;
    const relevant=departments.filter(({bbox:[w,s,e,n]})=>north>=s && south<=n && east>=w && west<=e);
    const [flows,rail,bands,hydro,argiles,carriere,gypse,communes,...regions]=await Promise.all([
      read('./etudes/flux-idf.txt').catch(()=>null),
      read('./etudes/reseau.txt').catch(()=>null),
      Promise.all([0,1,2,3].map(i=>south<=49.26-i*.29 && north>=49.26-(i+1)*.29?
        read('./etudes/relief-'+i+'.txt').catch(()=>null):null)),
      read('./hydrography.geojson.gz').catch(()=>null),
      ...['argiles','carriere','gypse','communes'].map(name=>read('./etudes/'+name+'.txt')),
      ...relevant.map(d=>read('../'+d.url))
    ]);
    if(typeof argiles.grid==='string') argiles.grid=Uint8Array.from(atob(argiles.grid),c=>c.charCodeAt(0));
    const result=analyse(data,{bands,water:hydro?.features,argiles,carriere,gypse,communes,features:regions.flatMap(r=>r.features)});
    try {
      if(rail)network ||= buildNetwork(rail);
      result.commutes=commuteStudy(result,data,network,flows);
    } catch { result.commutes=null; }
    self.postMessage({id,result});
  } catch(e) {
    self.postMessage({id,error:/^(Ajoute|Limite|Tracé|Tronçons|Coordonnées|Arrêts|Choisis|Rayon)/.test(e.message)?e.message:
      'Données indisponibles. Vérifie ta connexion et réessaie avec un navigateur récent.'});
  }
};
