import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {contains,analyse,validate,levelAt} from '../assets/beta-study.js';
import {advice} from '../assets/beta-report.js';
import {restoreOrigin} from '../assets/beta-atelier.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const layer=name=>JSON.parse(gunzipSync(Buffer.from(read('assets/etudes/'+name+'.txt').toString(),'base64')));
const data=Object.fromEntries(['argiles','carriere','gypse','communes'].map(n=>[n,layer(n)]));
data.argiles.grid=Buffer.from(data.argiles.grid,'base64');
data.features=['75','94','93'].flatMap(n=>JSON.parse(gunzipSync(read('assets/population-iris/'+n+'.geojson.gz'))).features);
const a={name:'Château de Vincennes',lat:48.844,lng:2.44},b={name:'Les Rigollots',lat:48.849,lng:2.452};
const base={paths:[[a,b]],stations:[],radius:800,extension:'METRO 1'};
const study=(values={})=>analyse({...base,...values},data);
test('Bêta isolée du stockage et des services de la carte principale',()=>{
  const html=read('beta/index.html').toString(), app=read('assets/beta-map.js').toString();
  assert.match(html,/base href="\.\.\/"/);
  assert.doesNotMatch(html,/workers\.dev|map-boot\.js|manifest\.json/);
  assert.doesNotMatch(app,/serviceWorker\.register|idf-hypothetical-metro-lines-v1|idf-map-theme-v1/);
  assert.match(app,/transitlab-beta-projets-v1/);
});
test('Un raccordement valide reprend la couleur et la gare officielle',()=>{
  const l={stops:[{...a,name:'Autre nom'}]},meta={'METRO 1':{mode:'Metro',color:'#ffbb00'}};
  const station={...a,key:'abc',names:[a.name],lines:['METRO 1']};
  restoreOrigin(l,'METRO 1',[station],meta);
  assert.equal(l.extension,'METRO 1');assert.equal(l.color,meta['METRO 1'].color);
  assert.equal(l.stops[0].name,a.name);
  l.stops[0].lat+=.01;
  restoreOrigin(l,'METRO 1',[station],meta);assert(!l.extension);
  restoreOrigin(l,'__proto__',[station],meta);assert(!l.extension);
});
test('Polygones troués et multipolygones',()=>{
  const box=(a,b)=>[[a,a],[b,a],[b,b],[a,b],[a,a]];
  const g={type:'MultiPolygon',coordinates:[[box(0,4),box(1,2)],[box(5,6)]]};
  assert(contains(g,.5,.5));assert(!contains(g,1.5,1.5));assert(contains(g,5.5,5.5));
});
test('Le départ et les bifurcations ne gonflent pas la population',()=>{
  const first=study(),second=study({paths:[[a,b],[b,{...b}]]});
  assert.equal(first.stops.length,1);assert.equal(first.total,second.total);
  assert(first.total>0 && first.total===first.added);
  assert(study({extension:null}).total>first.total);
  assert(study({radius:500}).total<first.total);
  assert(first.towns.some(t=>t.jobs>0 && t.poverty>0));
  assert(first.segments[0].peak>0);
});
test('Les gares existantes réduisent le gain et indiquent les correspondances',()=>{
  const r=study({stations:[{...b,lines:['METRO 1','RER A']}]});
  assert.equal(r.added,0);assert.deepEqual(r.lines,['RER A']);
  assert(advice(r).some(x=>x.includes('redondante')));
});
test('Paris utilise les secteurs du PLU et les données de la ville',()=>{
  assert.equal(levelAt(data.argiles,2.351,48.855),4);
  const r=study({paths:[[{lat:48.829,lng:2.33},{lat:48.836,lng:2.334}]]});
  assert(r.lengths.paris>0 && r.lengths.carriere>0);
  assert.equal(r.lengths.high,0);
  assert.equal(r.towns[0].code,'75056');assert(r.towns[0].jobs>0);
  assert(advice(r).some(x=>x.includes('carrières')));
});
test('Pas de conclusion favorable hors couverture',()=>{
  const r=study({paths:[[{lat:49.43,lng:2.1},{lat:49.45,lng:2.1}]]});
  assert.equal(r.total,null);assert.equal(r.added,null);assert.equal(r.coverage,0);
  assert(Math.abs(r.lengths.unknown-r.length)<1e-6);
  assert(advice(r).some(t=>t.includes('partielle')));
});
test('Refus explicite des tracés vides, dégénérés ou trop grands',()=>{
  assert.throws(()=>validate({...base,paths:[]}));
  assert.throws(()=>study({paths:[[a,a]]}));
  assert.throws(()=>study({paths:[Array(161).fill(a)]}));
});
