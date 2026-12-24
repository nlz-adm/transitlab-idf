import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import {clock,epoch,hhmm,applyFeed,articulation,position,prepare,services,match,decode} from '../assets/rail-motion.js';
import {fleet} from '../assets/rail-models.js';
const day=clock(Date.parse('2026-12-24T11:00:00Z')).day;
const network=prepare({
  paths:[[235000,4885000,0,500,500,0,500,0]],
  stations:[['Gare',235000,4885000,12,100],['Milieu',235500,4885500,34,101],['Arrivée',236000,4885500,56,102]],
  patterns:[['C01371',0,0,0,0,1,100,120,2,200,200]],
  periods:[[day]],runs:[[86340,0,0]]
});
const trip=()=>services(network,day+1)[0];
test('Minuit à Paris, calendrier de la veille, trajet courbe et arrêt à quai',()=>{
  const t=trip();
  assert.equal(t.start,epoch(day)+86340);
  assert.equal(hhmm(t.start+100),'00:00');
  assert.equal(services(network,day+2).length,0);
  assert.equal(position(t,t.start-1),null);
  assert.equal(position(t,t.start+201),null);
  assert.equal(position(t,t.start+45).lng,2.35);
  assert.equal(position(t,t.start+115).dwell,true);
  assert.equal(position(t,t.start+115).lng,2.355);
  assert.equal(position(t,t.start+160).lng,2.3575);
});
const iso=s=>new Date(s*1000).toISOString();
const message=t=>({line:'C01371',destination:'ARRIVEE',at:iso(t.start+145),aimedAt:iso(t.start+120)});
test('Décalage PRIM temporaire et retour au théorique',()=>{
  const t=trip(),now=t.start+80;
  match([t],34,[message(t)],now);
  const p=position(t,now);
  assert.ok(p.live);assert.equal(p.shift,25);
  assert.equal(p.eta,t.start+125);
  assert.equal(position(t,now+101).live,false);
});
test('Refus des passages ambigus, périmés et des autres lignes ou destinations',()=>{
  const t=trip(),now=t.start+80,dep=message(t);
  match([t,trip()],34,[dep],now);
  match([t],34,[dep,dep],now);
  match([t],35,[dep],now);
  for(const change of [{line:'C01372'},{destination:'Gare'},{at:iso(now-2)},{at:iso(now+800)}]){
    match([t],34,[{...dep,...change}],now);
  }
  assert.equal(t.fix,undefined);
  match([t],34,[{...dep,aimedAt:null}],now);
  assert.equal(t.fix.shift,25);
});
test('Vérification des lignes livrées, des modèles et de chaque séquence d’arrêts',async()=>{
  const base=new URL('../assets/horaires/',import.meta.url);
  const {lines,snapshot}=JSON.parse(await fs.readFile(new URL('index.json',base)));
  assert.ok(lines.length>=40);
  assert.equal(new Set(lines.map(x=>x.line)).size,lines.length);
  for(const {line,file,count,color} of lines){
    assert.match(file,/^[a-z0-9-]+\.txt$/);
    assert.ok(fleet(line).name!=='TER régional'||line.startsWith('TER '));
    assert.match(color,/^[0-9A-Fa-f]{6}$/);
    const raw=await decode(await fs.readFile(new URL(file,base),'utf8'));
    assert.equal(raw.line,line);
    assert.equal(raw.snapshot,snapshot);
    const data=prepare(raw);
    assert.equal(data.runs.length,count);
    for(const [s,service,p] of data.runs)assert.ok(Number.isInteger(s)&&data.periods[service]?.length&&data.patterns[p]);
    for(const {calls,route} of data.patterns){
      assert.ok(calls.length>1);
      for(const [i,c] of calls.entries()){
        assert.ok(!i || c.m>calls[i-1].m,line+' '+c.name);
        assert.ok(Math.hypot((c.x-route[c.at].x)*.73,(c.y-route[c.at].y)*1.11)<300,line+' '+c.name);
      }
    }
  }
});

test('Deux annonces différentes déterminent le temps à quai et le parcours suivant',()=>{
  const t=trip(),s=t.start;
  applyFeed([t],[['C01371','Arrivée',[[101,s+110,s+155,s+100,s+120],[102,s+250,0,s+200,0]]]],s+105);
  const docked=position(t,s+148);
  assert.equal(docked.dwell,true);
  assert.equal(docked.observations,2);
  assert.equal(docked.departure,s+155);
  assert.equal(docked.eta,s+250);
  assert.equal(docked.lng,2.355);
  assert.ok(Math.abs(position(t,s+202.5).lng-2.3575)<1e-6);
  assert.equal(position(t,s+251),null);
});
test('Refuser les ambiguïtés et ne pas prolonger la vie du flux global',()=>{
  const t=trip(),s=t.start;
  const feed=[['C01371','Arrivée',[[101,s+120,s+150,s+100,s+120]]]];
  applyFeed([t,trip()],feed,s);
  assert.equal(t.fix,undefined);
  applyFeed([t],feed,s);
  assert.equal(position(t,s+166).live,false);
});
test('Les pivots suivent le coude et les deux caisses ont des orientations distinctes',()=>{
  const t=trip(),v=position(t,t.start+60);
  const j=articulation(v,2,90,15);
  assert.equal(j.length,3);
  assert.ok(Math.abs(j[1].y-j[0].y)>Math.abs(j[2].y-j[1].y));
  assert.ok(Math.abs(j[2].x-j[1].x)>Math.abs(j[1].x-j[0].x));
});

test('Deux passages compatibles sur des quais distincts récupèrent une course mélangée',()=>{
  const t=trip(),s=t.start,other={...t,start:s+180,end:t.end+180};
  // Une annonce regroupe des prévisions de deux départs différents.
  // La seconde course est mieux couverte, la première a deux points concordants.
  const calls=[[100,0,s+12,0,0],[101,0,s+130,0,0],
    [100,0,s+180,0,0],[101,0,s+300,0,0],[102,s+380,0,0,0]];
  applyFeed([t,other],[['C01371','Arrivée',calls]],s+15);
  assert.equal(t.fix.points.size,2);
  assert.equal(other.fix.points.size,3);
  assert.equal(t.fix.rows[1].d,s+130);
  const events=[...t.fix.points.values(),...other.fix.points.values()].map(p=>p.event);
  assert.equal(new Set(events).size,events.length);
});
test('Un écart incohérent entre deux quais ne suffit pas pour une seconde affectation',()=>{
  const t=trip(),s=t.start,other={...t,start:s+180,end:t.end+180};
  const calls=[[100,0,s+11,0,0],[101,0,s+178,0,0],
    [100,0,s+180,0,0],[101,0,s+300,0,0],[102,s+380,0,0,0]];
  applyFeed([t,other],[['C01371','Arrivée',calls]],s+15);
  assert.equal(t.fix,undefined);
  assert.ok(other.fix);
});
test('Paris Gare du Nord et Gare du Nord correspondent sans fusionner les destinations voisines',()=>{
  const t=trip(),s=t.start;
  t.pattern={...t.pattern,terminal:'Gare du Nord'};
  applyFeed([t],[['C01371','Paris Gare du Nord',[[101,0,s+121,0,s+120]]]],s);
  assert.ok(t.fix);
  const other={...t,fix:null,pattern:{...t.pattern,terminal:'Gare du Nord annexe'}};
  applyFeed([other],[['C01371','Paris Gare du Nord',[[101,0,s+121,0,s+120]]]],s);
  assert.equal(other.fix,null);
});
