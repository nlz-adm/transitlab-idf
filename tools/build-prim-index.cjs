// Île-de-France Mobilités · Gares et stations par ligne · 21/12/2026 · Licence Ouverte 2.0
const fs=require('node:fs'),z=require('node:zlib');
const source=fs.readFileSync(process.argv[2]);
const ref=JSON.parse(source[0]===31?z.gunzipSync(source):source);
const key=(line,name,[x,y])=>JSON.stringify([line,name,+x.toFixed(6),+y.toFixed(6)]);
const known=new Map();
for(const {properties:p,geometry:g} of ref.features){
  const k=key(p.res_com,p.nom_gares,g.coordinates);
  const area=p.id_ref_zda || p.id_ref_zdc;
  known.set(k,known.has(k)&&known.get(k)!==area?null:area);
}
const result={};
for(const {properties:p,geometry:g} of require('../assets/network-data.json').stations){
  if(p.planned)continue;
  const k=key(p.line,p.name,g.coordinates),area=known.get(k);
  if(Number.isSafeInteger(area)&&area>0)result[k]=area;
}
if(!Object.keys(result).length)throw Error('Aucun rapprochement');
fs.writeFileSync('assets/prim-stations.json',JSON.stringify(result)+'\n');
console.log(Object.keys(result).length,'correspondances');
