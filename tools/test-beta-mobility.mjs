import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {buildNetwork,compare,addProject} from '../assets/beta-routing.js';
import {commuteStudy,markets} from '../assets/beta-commutes.js';
import {trafficFit,validations} from '../assets/beta-calibration.js';
import {analyse} from '../assets/beta-study.js';
const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url));
const layer=n=>JSON.parse(gunzipSync(Buffer.from(read('etudes/'+n+'.txt').toString(),'base64')));
const network=buildNetwork(layer('reseau')),flows=layer('flux-idf');
const stops=[{name:'Château de Vincennes',lat:48.84466,lng:2.43879},{name:'Les Rigollots',lat:48.849,lng:2.452},{name:'Fontenay Centre',lat:48.8514,lng:2.4675},{name:'Val de Fontenay',lat:48.85425,lng:2.48905}];
const input={mode:'Metro',paths:[stops],extension:'METRO 1',radius:800,
  stations:JSON.parse(read('network-data.json')).stations.filter(s=>!s.properties.planned).map(s=>({lat:s.geometry.coordinates[1],lng:s.geometry.coordinates[0],lines:[s.properties.line]}))};
const layers=Object.fromEntries(['argiles','carriere','gypse','communes'].map(n=>[n,layer(n)]));
layers.argiles.grid=Buffer.from(layers.argiles.grid,'base64');
layers.features=['75','93','94'].flatMap(n=>JSON.parse(gunzipSync(read('population-iris/'+n+'.geojson.gz'))).features);
const result=analyse(input,layers);
const study=commuteStudy(result,input,network,flows);

test('RP 2023 · actifs par destination, entrées et sorties sans cumul',()=>{
  assert.equal(Object.keys(flows.names).length,1285);
  assert.equal(Object.values(flows.rows).reduce((n,r)=>n+Object.keys(r).length,0),120918);
  assert.equal(markets(flows,'75108').name,'Paris 8e');
  assert.equal(markets(flows,'94033').out[0][0],'93048');
  assert.equal(markets(flows,'75056'),null);
  const a=markets({rows:{A:{A:3,B:4},B:{A:5}},names:{A:'Ville'},outgoing:{A:6},incoming:{A:7}},'A');
  assert.deepEqual([a.local,a.leaving,a.entering],[3,10,12]);
});
test('Sur le métro le calcul avec emplois est recalé séparément, avec une variante tram distincte',()=>{
  assert.ok(result.employment.fresh>0);
  for(const [i,r] of [500,800,1000].entries()){
    const fit=trafficFit('Metro',r,true);
    assert.equal(Math.round(fit.error*1000),[268,114,82][i]);
    assert.ok(fit.error<trafficFit('Metro',r).error);
    assert.equal(trafficFit('Tramway',r,true).jobs,true);
    assert.equal(trafficFit('Tramway',r).jobs,false);
  }
  const fitted=trafficFit('Metro',800,true),cfg={overlap:50,intensity:100};
  assert.ok(validations(result,fitted,cfg).mid>20000);
  assert.equal(validations({...result,employment:null},fitted,cfg),null);
  assert.equal(validations({...result,coverage:.94},fitted,cfg),null);
});
test('M1 · 3 arrêts, 10 pôles, gains possibles et trajets inchangés',()=>{
  assert.equal(study.studies.length,3);
  assert.ok(study.connected);
  assert.equal(study.studies[0].jobs.length,10);
  assert.ok(study.studies[2].links.includes('RER A'));
  for(const s of study.studies)for(const d of [...s.out,...s.inc,...s.jobs]){
    const r=d.route;
    if(r?.before)assert.ok(r.before.minutes>=r.after.minutes);
    if(r?.gain>0)assert.ok(r.after.legs.some(l=>l.project));
    if(r?.after)assert.ok(r.after.minutes>=r.after.foot);
  }
  const nation=study.studies[0].out.find(d=>d.point?.name==='Nation');
  assert.ok(nation.route.gain>10 && nation.route.after.changes===0);
  assert.ok(study.studies[2].jobs.some(d=>d.route.gain===0));
  const inc=study.studies[0].inc.find(d=>d.route?.after?.legs.some(l=>l.project));
  assert.equal(inc.route.after.legs.at(-1).to,stops[1].name);
});
test('Pas de durée inventée sans gare repère, hors rayon ou sans raccordement',()=>{
  const orphan={lat:48.2,lng:3.9,name:'Éloigné'};
  assert.equal(addProject(network,{...input,extension:'METRO 99'}),null);
  const extended=addProject(network,{paths:[[orphan,stops[0]]],mode:'RER'});
  const [a,b]=compare(network.real,extended,orphan,[stops[0],null]);
  assert.equal(a.before,null);assert.ok(a.after.minutes>0);assert.equal(a.gain,null);
  assert.equal(b,null);
  assert.equal(commuteStudy(result,input,network,null).studies[0].market,null);
  assert.equal(commuteStudy(result,input,null,flows).studies[0].out[0].route,undefined);
});
test('Deux missions distinctes exigent un changement, même sur une ligne identique',()=>{
  const g=buildNetwork({points:[['A',230000,4880000,'RER B'],['B',235000,4880000,'RER B'],['C',240000,4880000,'RER B']],rides:[[0,1,240],[1,2,240]]});
  const [a,,c]=g.real.points;
  const r=compare(g.real,g.real,a,[c])[0];
  assert.equal(r.after.changes,1);
  assert.equal(r.after.minutes,23);
  assert.equal(compare(g.real,g.real,c,[a])[0].before,null);
  assert.equal(compare(g.real,g.real,c,[a],true)[0].before.legs[0].from,'A');
});
test('Une bifurcation prolonge le tronc sans liaison directe entre branches',()=>{
  const [a,b,c]=stops;
  const d={lat:48.9,lng:2.5,name:'Branche'};
  const g=addProject(network,{paths:[[a,b,c],[b,d]],mode:'Metro'});
  const last=g.points.length-1;
  assert.ok(g.reverse[last].some(e=>g.points[e.i].name===a.name));
  assert.ok(!g.reverse[last].some(e=>g.points[e.i].name===c.name));
});

test('Un doublon de coordonnées ne crée pas une attente fictive, une boucle reste indéterminée',()=>{
  const [a,b,c]=stops;
  const graph=path=>addProject(network,{paths:[path],mode:'Metro'});
  const one=graph([a,b,c]),twice=graph([a,b,{...b},c]);
  assert.deepEqual(one.edges.slice(-3),twice.edges.slice(-3));
  assert.equal(graph([a,b,c,a]),null);
});

import './beta10/test.mjs';

import './beta11/test.mjs';
