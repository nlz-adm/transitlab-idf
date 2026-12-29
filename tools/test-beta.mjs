import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {contains,analyse,validate,levelAt} from '../assets/beta-study.js';
import {advice} from '../assets/beta-report.js';
import {restoreOrigin} from '../assets/beta-atelier.js';
import {encodeDossier,decodeDossier,loadDossier,saveDossier} from '../assets/beta-dossier.js';
import {servicePlan} from '../assets/beta-service.js';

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
  assert(r.interchanges.some(x=>x.lines.includes('RER A')&&x.distance<=250));
  assert(advice(r).some(x=>x.includes('Correspondance possible')));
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
test('Les couches indisponibles sont nommées dans les points à vérifier',()=>{
  const r=study();
  assert(!advice(r).some(t=>t.includes('Couches indisponibles')));
  const degraded={...r,unavailableLayers:['relief','hydrographie']};
  assert(advice(degraded).some(t=>t.includes('relief, hydrographie')));
});
test('Le dossier de faisabilité se sauvegarde, s’exporte et se réimporte sans perte utile',()=>{
  const cfg={variant:'tunnel',lengthFactor:120,spread:40,useJobs:true,
    segmentInsertions:['surface',null,'tunnel','invalide'],
    rates:{tunnel:[180,80],surface:[32,4]},
    files:{tunnel:{status:'compatible',evidence:'Étude 2026',reviewed:true,low:900,mid:1000,high:1200,costSource:'Devis',scope:true,invalidQuote:true}},
    balances:{tunnel:{horizon:30,carbonSource:'Inventaire',netVehicleKm:1e6}}};
  const encoded=encodeDossier(cfg);
  assert.equal(encoded.version,1);
  assert.equal(encoded.files.tunnel.invalidQuote,undefined);
  const decoded=decodeDossier(JSON.parse(JSON.stringify(encoded)));
  assert.equal(decoded.variant,'tunnel');
  assert.equal(decoded.lengthFactor,120);
  assert.deepEqual(decoded.rates.tunnel,[180,80]);
  assert.equal(decoded.files.tunnel.evidence,'Étude 2026');
  assert.equal(decoded.balances.tunnel.horizon,30);
  assert.deepEqual(decoded.segmentInsertions,['surface',null,'tunnel',null]);
  assert.equal(decodeDossier({version:99}),null);
  assert.equal(decodeDossier(null),null);
  const store=new Map();
  const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  assert.equal(saveDossier(storage,'ligne',cfg),true);
  assert.equal(loadDossier(storage,'ligne').variant,'tunnel');
  assert.equal(loadDossier(storage,'absente'),null);
});
test('Le dimensionnement du service calcule cycle, parc et ordres de grandeur',()=>{
  const tram=servicePlan({lengthM:10000,mode:'Tramway'});
  assert.equal(tram.headwayMin,6);
  assert(Math.abs(tram.oneWayMin-10000/1000/18*60)<1e-9);
  assert.equal(tram.inService,Math.ceil(tram.cycleMin/6));
  assert.equal(tram.fleet,tram.inService+tram.reserve);
  assert(tram.rollingStock[0]<tram.rollingStock[1]);
  assert(tram.depotCapacity>0);
  const dense=servicePlan({lengthM:10000,mode:'Tramway',headwayMin:3});
  assert(dense.fleet>tram.fleet);
  assert.equal(servicePlan({lengthM:0,mode:'Tramway'}),null);
  assert.equal(servicePlan({lengthM:1000,mode:'Inconnu'}),null);
});
test('Refus explicite des tracés vides, dégénérés ou trop grands',()=>{
  assert.throws(()=>validate({...base,paths:[]}));
  assert.throws(()=>study({paths:[[a,a]]}));
  assert.throws(()=>study({paths:[Array(161).fill(a)]}));
});

import {profile,unpackBand,crossings,insertion,elevation} from '../assets/beta-terrain.js';
import {assumptions,budget,variants,demand,mobility} from '../assets/beta-scenarios.js';

const bands=[0,1,2,3].map(n=>unpackBand(layer('relief-'+n)));
const water=JSON.parse(gunzipSync(read('assets/hydrography.geojson.gz'))).features;
const t={grade:1,heights:[28,28,30],coverage:1,water:[],dense:.2};

test('Relief IGN, interpolation entre bandes et détection de la Seine',()=>{
  const z=elevation(bands,2.351,48.855);
  assert(z>25 && z<60);
  assert(elevation(bands,2.34,48.68)>0);
  assert.equal(elevation(bands,4,48.855),null);
  const x={lat:48.845,lng:2.345},y={lat:48.87,lng:2.345};
  assert(crossings(water,x,y).some(n=>/seine/i.test(n)));
  const part=profile({a:x,b:y,size:2780},()=>({density:19400}),{water,bands});
  assert.equal(part.dense,1);
  assert(part.grade>0 && part.heights.every(Number.isFinite));
});
test('Le sol seul ne justifie aucune insertion',()=>{
  const choose=(props,mode='Metro')=>insertion({terrain:{...t,...props}},mode).type;
  assert.equal(choose({}),null);
  assert.equal(choose({dense:.85}),null);
  assert.equal(choose({dense:.85},'Tramway'),null);
  assert.equal(choose({water:['La Marne']}),null);
  assert.equal(choose({grade:5,heights:[30,10,31]}),null);
  assert.equal(choose({grade:5,heights:[30,60,31]}),null);
  assert.equal(choose({water:null}),null);
  assert.equal(choose({heights:[null,50]}),null);
  assert.equal(choose({coverage:.5}),null);
  assert(insertion({terrain:t,quarry:true,peak:3},'RER').warnings.length===2);
});
test('Budget des variantes, réglages et stations non comptées deux fois',()=>{
  const cfg=assumptions('Metro');
  cfg.lengthFactor=100;
  const line=budget(1000,1,'tunnel',cfg);
  assert.equal(line.mid,250);
  assert(Math.abs(line.low-250*cfg.benchmarks.tunnel.low)<1e-6);
  assert(line.low<162.5);
  assert.equal(line.high,337.5);
  const mixed=variants({length:3000,stops:[a,b],segments:[{b,size:1000},{b,size:2000}]},[{type:'air'},{type:'tunnel'}],cfg);
  assert.equal(mixed.mix.mid,85+350+2*32);
  assert.equal(mixed.tunnel.mid,675);
  const incomplete=variants({length:1000,stops:[a],segments:[{b:a,size:1000}]},[{type:null}],cfg);
  assert(!incomplete.mix);
});
test('Demande par zone, captation et absence de données',()=>{
  assert.equal(mobility('75105'),1.36);
  assert.equal(mobility('94033'),.89);
  assert.equal(mobility('91001'),.53);
  const cfg=assumptions('RER');
  const input={trips:{fresh:500,shared:200},coverage:1,unlocated:0};
  cfg.age=100;
  assert.deepEqual(demand(input,cfg),{low:90,mid:180,high:270});
  cfg.capture=100;cfg.other=100;cfg.overlap=0;
  assert.equal(demand(input,cfg).high,600);
  assert.equal(demand({...input,coverage:.94},cfg),null);
  assert.equal(demand({...input,unlocated:1},cfg),null);
  assert.equal(demand({...input,branched:true},cfg),null);
});
test('Calcul complet sur la variante de Vincennes, incluant la zone de recouvrement',()=>{
  const result=analyse({...base,stations:[{...a,lines:['METRO 1']}]},{...data,bands,water});
  assert(result.trips.shared>0 && result.trips.fresh>0);
  assert(result.segments[0].terrain.heights.every(Number.isFinite));
  assert(demand(result,assumptions('Metro')).mid>0);
});

import {equivalent,trafficFit,references,validations,trafficSupport} from '../assets/beta-calibration.js';
import {observations} from '../assets/beta-observed.js';

test('TP01 et coûts observés, sans transfert entre modes',()=>{
  const cost=id=>Math.round(equivalent(references.find(r=>r.key===id)));
  assert.equal(cost('T5'),277);
  assert.equal(cost('T7'),470);
  assert.equal(cost('M13'),246);
  const tram=assumptions('Tramway');
  assert.deepEqual(Object.keys(tram.benchmarks),['surface']);
  assert.deepEqual(Object.keys(assumptions('Metro').benchmarks),['tunnel']);
  for(const name of ['RER','Transilien']) assert.deepEqual(assumptions(name).benchmarks,{});
  tram.lengthFactor=100;
  const fit=tram.benchmarks.surface;
  assert.equal(fit.tests.length,3);
  assert(fit.priorError<fit.error && fit.factor===1);
  assert(budget(1000,1,'surface',tram).high>36*1.5);
  assert.equal(budget(1000,1,'air',tram).high,79*1.35);
});
test('Regroupement par ligne, aucune phase de la ligne testée dans la médiane',()=>{
  assert.equal(observations.length,17);
  assert(observations.every(o=>o.days>=250 && o.days<=261 && o.key!=='T1'));
  for(const mode of ['Metro','Tramway']) for(const radius of [500,800,1000]) {
    const fit=trafficFit(mode,radius);
    assert(fit.min<1 && fit.max>1);
    for(const t of fit.tests) {
      const remaining=fit.tests.filter(o=>o.group!==t.group).map(o=>o.target/o.base).sort((a,b)=>a-b);
      const n=remaining.length;
      const ratio=(remaining[Math.floor((n-1)/2)]+remaining[Math.floor(n/2)])/2;
      assert.equal(t.predicted,t.base*ratio);
    }
  }
  assert.equal(Math.round(100*trafficFit('Metro',800).error),26);
  assert.equal(Math.round(100*trafficFit('Tramway',800).error),12);
});
test('Les validations et les scénarios de voyages restent distincts',()=>{
  const study={trips:{fresh:12000,shared:10000},stops:[a,b],coverage:1};
  const fit=trafficFit('Metro',800),cfg=assumptions('Metro');
  const x=validations(study,fit,cfg);
  assert.equal(Math.round(x.mid),Math.round(17000*fit.ratio));
  cfg.other=10000;
  assert.equal(validations(study,fit,cfg).mid,x.mid);
  cfg.intensity=50;
  assert.equal(validations(study,fit,cfg).mid,x.mid/2);
  assert.equal(validations({...study,coverage:.94},fit,cfg),null);
  assert.equal(validations(study,trafficFit('RER',800),cfg),null);
});

test('Sens du tracé, branches et recouvrement partiel du génie civil',()=>{
  const f=study({extension:null}),r=study({paths:[[b,a]],extension:null});
  assert.equal(f.length,r.length);
  assert.equal(f.total,r.total);
  assert.equal(f.added,r.added);
  assert.throws(()=>study({paths:[[a,b,a]]}),/superposés/);
  const m={lat:(a.lat+b.lat)/2,lng:(a.lng+b.lng)/2};
  assert.throws(()=>study({paths:[[a,b],[b,m]]}),/superposés/);
});
test('Réserver les analogies aux familles observées et aux arrêts localisés',()=>{
  const r=study(),metro=trafficFit('Metro',800),tram=trafficFit('Tramway',800);
  assert.equal(trafficSupport(r,metro),null);
  assert(trafficSupport({...r,branched:true},metro));
  assert(trafficSupport({...r,extension:null},metro));
  assert(trafficSupport(r,tram));
  assert(trafficSupport({...r,extension:null},tram));
  assert.equal(trafficSupport({...r,extension:null,stops:Array(13).fill(a)},tram),null);
  assert.equal(validations({...r,unlocated:1},metro,assumptions('Metro')),null);
  assert.equal(validations({...r,coverage:NaN},metro,assumptions('Metro')),null);
});

// Même entrée dans la CI existante pour le contrôle numérique du relief.
import './test-beta-terrain.mjs';
import './test-beta-arbitrage.mjs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test('Reproduction hors ligne de l’audit figé, sans recalage sur les témoins',()=>{
  const audit=JSON.parse(execFileSync(process.execPath,['--no-warnings',fileURLToPath(new URL('./audit-beta.mjs',import.meta.url))]));
  const expected=JSON.parse(read('docs/audit-beta.json'));
  for(const key of Object.keys(expected))assert.deepEqual(audit[key],expected[key],key);
  assert.deepEqual(audit.changes.after,{terrain:[null,null,null],singleOD:null});
  const external=audit.comparison[800];
  assert.equal(external.after.n,5);
  assert.equal(external.after.covered,2);
  assert.deepEqual(external.before.rows.map(r=>r.key),external.after.rows.map(r=>r.key));
  assert.ok(external.simple.mae<external.after.mae);
  assert.equal(audit.external.details.filter(r=>r.primary&&r.radius===800&&r.combined===null).length,1);
  assert.equal(audit.works.external.covered,1);
  assert.equal(audit.nested[800].rows.filter(r=>r.jobs).length,7);
  assert.ok(audit.temporal.Tramway800.after.mae<audit.temporal.Tramway800.before.mae);
  assert.equal(Object.values(audit.time).reduce((n,m)=>n+m.fixed.n,0),45);
});

import './test-beta-audit9.mjs';
import './test-beta-suburban.mjs';
import './test-beta-tram.mjs';
