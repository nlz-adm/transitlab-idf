import {analyse,validate} from './beta-study.js?v=1';
import {decode} from './rail-motion.js?v=9';

const files=new Map();
function read(path) {
  if(!files.has(path)) files.set(path, (async()=>{
    const r=await fetch(new URL(path,import.meta.url));
    if(!r.ok) throw Error(path);
    if(path.endsWith('.txt')) return decode(await r.text());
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
    const relevant=departments.filter(({bbox:[w,s,e,n]})=>points.some(({lat,lng})=>
      lat>=s-.011 && lat<=n+.011 && lng>=w-.016 && lng<=e+.016));
    const [argiles,carriere,gypse,communes,...regions]=await Promise.all([
      ...['argiles','carriere','gypse','communes'].map(name=>read('./etudes/'+name+'.txt')),
      ...relevant.map(d=>read('../'+d.url))
    ]);
    if(typeof argiles.grid==='string') argiles.grid=Uint8Array.from(atob(argiles.grid),c=>c.charCodeAt(0));
    const result=analyse(data,{argiles,carriere,gypse,communes,features:regions.flatMap(r=>r.features)});
    self.postMessage({id,result});
  } catch(e) {
    self.postMessage({id,error:/^(Ajoute|Limite|Tracé|Choisis|Rayon)/.test(e.message)?e.message:
      'Données indisponibles. Vérifie ta connexion et réessaie avec un navigateur récent.'});
  }
};
