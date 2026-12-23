'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.join(__dirname,'..');
const read = name=>fs.readFileSync(path.join(root,name),'utf8');
const Projet = require('../assets/project.js');
function data(key){
  const script=read('data/'+key+'.js').trim();
  const head='window.'+key+' = ';
  assert(script.startsWith(head) && script.endsWith(';'));
  return JSON.parse(script.slice(head.length,-1));
}
function point([lat,lng]){
  assert(Number.isFinite(lat) && lat>46 && lat<52);
  assert(Number.isFinite(lng) && lng>-1 && lng<6);
}
const rail=data('rail'), gares=data('gares'), territoire=data('territoire'), eau=data('eau');
assert.equal(Object.keys(rail).length,56);
const lines=Object.values(rail).flatMap(r=>r.segments);
assert.equal(lines.length,1676);
for (const item of Object.values(rail)) assert.match(item.color,/^#[a-f0-9]{6}$/i);
assert.equal(gares.length,1287);
for (const [name,line,...coords] of gares){
  assert(name && Object.hasOwn(rail,line));point(coords);
}
assert.equal(territoire.centres.length,1286);
for (const [name,pop,lat,lng] of territoire.centres){
  assert(name && Number.isFinite(pop));point([lat,lng]);
}
assert.equal(eau.length,5079);
for(const segment of [...lines,...territoire.borders,...eau.map(e=>e[1])]){
  assert(segment.length>=2);
  segment.forEach(point);
}
console.log('OK · tracés, gares, territoire et cours d’eau');
const html=read('index.html');
const resources=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]);
for(const name of resources.filter(s=>!s.startsWith('https://') && !s.startsWith('data:')))
  assert(fs.statSync(path.join(root,name)).isFile(),name);
assert(!/<(?:link|script|img)\b[^>]+(?:src|href)="(?:https?:)?\/\//i.test(html));
assert(html.includes("connect-src 'none'"));
for(const name of ['assets/project.js','assets/map.js','assets/style.css','index.html']){
  const text=read(name);
  assert.doesNotMatch(text,/\bfetch\(|XMLHttpRequest|tileLayer\(|appKey=|lines-mini|network-optional|network-data\.json|communes-fast|\.webp/i);
}
assert(read('THIRD_PARTY_NOTICES.md').includes('BSD 2-Clause License'));
for(const s of ['Licence Ouverte 2.0','ODbL 1.0','Île-de-France Mobilités','Insee','IGN','OpenStreetMap'])
  assert(html.includes(s) && read('docs/DATA_SOURCES.md').includes(s),s);
console.log('OK · ressources locales et mentions de licence');
const example=JSON.parse(read('examples/tram-des-jardins.geojson'));
const project=Projet.read(example);
assert.equal(project.stops.length,3);
assert.deepEqual(Projet.read(Projet.exportLine(project)),project);
assert.deepEqual(Projet.read(Projet.exportLine(Projet.empty()),true),Projet.empty());
assert.deepEqual(Projet.exportLine(project).features[0].geometry,example.features[0].geometry);
assert.throws(()=>Projet.read({...example,features:example.features.concat(example.features)}));
assert.throws(()=>Projet.read({geometry:{type:'LineString',coordinates:[[2,48],[99,20]]}}));
assert.throws(()=>Projet.read({geometry:{type:'LineString',coordinates:Array(201).fill([2,48])}}));
project.stops[1].name='<tag> & "test"';
const svg=Projet.plan(project);
assert(svg.includes('&lt;tag&gt; &amp; &quot;test&quot;') && !svg.includes('<tag>'));
assert.equal(svg.match(/<circle /g).length,3);
console.log('OK · GeoJSON, sauvegarde, validations et plan SVG');
