import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import {clock,epoch,hhmm,applyFeed,articulation,position,prepare,services,match,decode} from '../assets/rail-motion.js';
import {fleet,paint,miniature,paintMini} from '../assets/rail-models.js';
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

test('Un écart au-delà de 100 s exige des annonces concordantes, récentes et distinctes',()=>{
  const t=trip(),s=t.start;
  const feed=(x,y)=>[['C01371','Arrivée',[[100,0,s+x,0,0]]],['C01371','Arrivée',[[101,0,s+120+y,0,0]]]];
  for(const rows of [feed(135,135).slice(0,1),feed(135,200),feed(241,245),feed(135,135).map(j=>[j[0],'Autre',j[2]])]){
    applyFeed([t],rows,s+150);
    assert.equal(t.fix,undefined);
  }
  applyFeed([t],feed(135,143),s+300);
  assert.equal(t.fix,undefined);
  applyFeed([t],feed(135,143),s+150);
  assert.equal(position(t,s+155).observations,2);
  assert.equal(t.fix.rows[1].d,s+263);
  assert.equal(position(t,s+316),null);
});
test('Ne pas départager deux courses équidistantes ni doubler une rame déjà annoncée',()=>{
  const t=trip(),s=t.start,x={...t,start:s+280,end:s+480};
  const calls=n=>['C01371','Arrivée',[[100,0,s+n,0,0],[101,0,s+120+n,0,0]]];
  applyFeed([t,x],[calls(140)],s+145);
  assert.ok(!t.fix&&!x.fix);
  applyFeed([t,x],[calls(180),calls(225)],s+145);
  assert.ok(!t.fix&&x.fix);
});
test('Deux séquences concurrentes de même poids restent ambiguës',()=>{
  const t=trip(),s=t.start;
  applyFeed([t],[115,210].map(n=>['C01371','Arrivée',[[100,0,s+n,0,0],[101,0,s+120+n,0,0]]]),s+100);
  assert.equal(t.fix,undefined);
});

test('Compositions par ligne, couplages et alternance des niveaux',()=>{
  for(const [line,count] of Object.entries({'TRAM 1':5,'TRAM 2':10,'TRAM 3A':7,'TRAM 9':7,'TRAM 12':8,
    'METRO 7BIS':4,'METRO 14':8,'RER D':7,'RER E':6})){
    assert.equal(fleet(line).cars,count,line);
  }
  assert.equal(fleet('TRAM 2').units,2);
  assert.equal(fleet('TRAM 12').units,2);
  assert.equal(fleet('TRAM 5').tyres,true);
  assert.deepEqual(fleet('RER E').levels,[false,true,true,true,true,false]);
});
test('Les pivots respectent les longueurs de caisse et chaque projection est finie',async()=>{
  const t=trip(),p=position(t,t.start+160);
  const links=articulation(p,[1,3],50,18);
  const len=i=>Math.hypot(links[i+1].x-links[i].x,links[i+1].y-links[i].y);
  assert.ok(Math.abs(len(1)/len(0)-3)<.001);
  const {lines}=JSON.parse(await fs.readFile(new URL('../assets/horaires/index.json',import.meta.url)));
  const ctx={save(){},restore(){},translate(){},scale(){},beginPath(){},closePath(){},fill(){},stroke(){},
    lineTo(x,y){assert.ok(Number.isFinite(x)&&Number.isFinite(y))}};
  for(const {line} of lines){
    const model=fleet(line);
    const mini=miniature(model);
    assert.equal(mini.name,model.name);
    assert.equal(mini.units,model.units);
    assert.equal(mini.lengths.length,mini.cars);
    assert.ok(mini.cars<=5&&mini.cars<=model.cars);
    assert.ok(model.lengths.every(n=>n>0));
    paintMini(ctx,mini,'#abc',0,0,40,.4,.68,articulation(p,mini.lengths,40,15));
    paintMini(ctx,mini,'#abc',0,0,750,-1.7,.32);
    paint(ctx,model,'#abc',0,0,110,.4,.68,articulation(p,model.lengths,110,15));
    paint(ctx,model,'#abc',0,0,900,-2.3,.27);
    paint(ctx,model,'#abc',0,0,5000,1.1,.19,null,true);
  }
});

test('Miniatures et compositions détaillées conservent les mêmes séries',()=>{
  const t9=fleet('TRAM 9'),dualis=miniature(fleet('TRAM 12'));
  assert.equal(miniature(t9).name,'Citadis 405');
  assert.equal(miniature(t9).cars,5);
  assert.equal(t9.cars,7);
  assert.equal(dualis.name,'Dualis');
  assert.equal(dualis.units,2);
  assert.deepEqual(miniature(fleet('RER E')).levels,[false,true,false]);
  assert.equal(miniature(fleet('METRO 14')).name,'MP 14');
});

test('Le départ du dernier quai avant le terminus corrige uniquement le bon tramway',()=>{
  const t=trip(),s=t.start,seen=s+152;
  t.pattern={...t.pattern,id:'C01389'};
  const last=(d,terminal='Arrivée')=>['C01389',terminal,[[101,d,d,0,0]]];
  const recent=[last(s+110)];
  const other={...t,start:s+70,end:s+270};
  applyFeed([t,other],[],seen,recent);
  assert.ok(!t.fix&&!other.fix);
  for(const rows of [[last(s+30)],[last(s+110,'Autre')],[...recent,last(s+122)]]){
    applyFeed([t],[],seen,rows);
    assert.ok(!t.fix);
  }
  applyFeed([t],[],seen,recent);
  const p=position(t,seen);
  assert.equal(p.live,true);
  assert.equal(p.announced,false);
  assert.equal(p.eta,s+190);
  assert.equal(p.observations,1);
  assert.equal(position(t,s+191),null);
  const metro=trip();
  applyFeed([metro],[],seen,recent);
  assert.ok(!metro.fix);
});
test('Une annonce du T9 vers Orly ne peut pas corriger le sens Porte de Choisy',()=>{
  const t=trip(),s=t.start;
  t.pattern={...t.pattern,id:'C02317',terminal:'Porte de Choisy',
    calls:t.pattern.calls.map((c,i)=>({...c,stop:[478981,478975,478979][i]}))};
  const orly=['C02317','Orly - Gaston Viens',[[478976,s+118,s+139,s+100,s+120],[478974,s+219,0,s+200,0]]];
  applyFeed([t],[orly],s+80);
  assert.equal(position(t,s+85).live,false);
  const choisy=['C02317','Porte de Choisy',[[478975,s+118,s+139,s+100,s+120],[478979,s+219,0,s+200,0]]];
  applyFeed([t],[orly,choisy],s+90);
  assert.equal(position(t,s+95).live,true);
  assert.equal(position(t,s+95).eta,s+118);
});
