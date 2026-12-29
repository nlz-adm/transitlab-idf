import {inspectCorridor} from './beta-built.js?v=14';
import {unpackBand} from './beta-terrain.js?v=14';
import {analyse,validate} from './beta-study.js?v=14';
import {decode} from './rail-motion.js?v=14';

import {commuteStudy} from './beta-commutes.js?v=14';
import {buildNetwork} from './beta-routing.js?v=14';
import {mobilityContext} from './beta-mobility-context.js?v=14';
let network;
async function context(codes){
  const [data,areas]=await Promise.all([read('./beta10/mobility.txt'),read('./beta10/iris.txt')]);
  return mobilityContext(data,areas,codes);
}
const files=new Map();
function read(path) {
  if(!files.has(path)) files.set(path, (async()=>{
    const r=await fetch(new URL(path,import.meta.url),
      (path.startsWith('./beta10/')||path.startsWith('./beta-sol/'))&&typeof globalThis.AbortSignal?.timeout==='function'?{signal:AbortSignal.timeout(6000)}:{});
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
    if(data.type==='service'){
      const {compareServices}=await import('./beta-mobility-engine.js?v=14');
      self.postMessage({id,result:compareServices(data.base,data.plan,data.query)});
      return;
    }
    if(data.type==='mobility'){
      if(!Array.isArray(data.zones)||!data.zones.every(s=>typeof s==='string'))throw Error('Territoires invalides');
      self.postMessage({id,result:await context(data.zones)});
      return;
    }
    validate(data);
    const {departments}=await read('./population-iris-index.json');
    const points=paths.flat();
    const south=Math.min(...points.map(s=>s.lat))-.011, north=Math.max(...points.map(s=>s.lat))+.011;
    const west=Math.min(...points.map(s=>s.lng))-.016, east=Math.max(...points.map(s=>s.lng))+.016;
    const relevant=departments.filter(({bbox:[w,s,e,n]})=>north>=s && south<=n && east>=w && west<=e);
    // Chaque couche facultative en échec est nommée dans le résultat,
    // pour distinguer une absence de données d’un échec de chargement.
    const unavailable=[];
    const optional=(label,promise)=>promise.catch(()=>{unavailable.push(label);return null;});
    const [flows,rail,bands,hydro,argiles,carriere,gypse,communes,...regions]=await Promise.all([
      optional('flux domicile-travail',read('./etudes/flux-idf.txt')),
      optional('réseau ferré',read('./etudes/reseau.txt')),
      Promise.all([0,1,2,3].map(i=>south<=49.26-i*.29 && north>=49.26-(i+1)*.29?
        optional('relief',read('./etudes/relief-'+i+'.txt')):null)),
      optional('hydrographie',read('./hydrography.geojson.gz')),
      ...[['argiles','argiles'],['carriere','carrières'],['gypse','gypse']]
        .map(([name,label])=>optional(label,read('./etudes/'+name+'.txt'))),
      read('./etudes/communes.txt'),
      ...relevant.map(d=>read('../'+d.url))
    ]);
    if(typeof argiles?.grid==='string'){
      try { argiles.grid=Uint8Array.from(atob(argiles.grid),c=>c.charCodeAt(0)); }
      catch { argiles.grid=null; }
    }
    const layer=entries=>Array.isArray(entries)&&entries.length?entries:null;
    const result=analyse(data,{bands,water:layer(hydro?.features),argiles,carriere:layer(carriere),gypse:layer(gypse),communes,features:regions.flatMap(r=>r.features)});
    const buildings=optional('bâti',inspectCorridor(result.segments,read));
    try {
      if(rail)network ||= buildNetwork(rail);
      result.commutes=commuteStudy(result,data,network,flows);
    } catch { result.commutes=null; unavailable.push('déplacements domicile-travail'); }
    // Diagnostic facultatif, sans transformation des minutes du projet ni de la demande.
    if(data.includeMobility===true)result.mobility=await optional('mobilité',context(result.zones));
    await buildings;
    result.unavailableLayers=[...new Set(unavailable)];
    self.postMessage({id,result});
  } catch(e) {
    self.postMessage({id,error:/^(Ajoute|Limite|Tracé|Tronçons|Coordonnées|Arrêts|Choisis|Rayon)/.test(e.message)?e.message:
      'Données indisponibles. Vérifie ta connexion et réessaie avec un navigateur récent.'});
  }
};
