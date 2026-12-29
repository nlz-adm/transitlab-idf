import {test} from 'node:test';
import assert from 'node:assert/strict';
import {arbitrate,carbonTest,fieldPriority,investigation,reviewOptions,technicalReview,works} from '../assets/beta-arbitrage.js';
import {groundSection,polygonExposure,levelAt} from '../assets/beta-geology.js';
import {computeSocioEco,socioDefaults} from '../assets/beta-socioeco.js';
import {comparators,orient,screen,winners} from '../assets/beta-orientation.js';
import {cell,inspectCorridor,inspectBuildings,decodeTile} from '../assets/beta-built.js';

const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} ≠ ${b}`);
const p=(lng,lat=0)=>({lng,lat});
const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]];
const polygon=(...rings)=>({type:'Polygon',coordinates:rings});
const square=polygon(rect(3,-1,4,2));
const empty={carriere:[],gypse:[]};

test('Un secteur étroit et un trou sont découpés sans double compte entre polygones',()=>{
  const thin=polygon(rect(3.1,-1,.01,2));
  close(polygonExposure(p(0),p(10),1000,[thin]).metres,1);
  const a=polygon(rect(1,-1,6,2),rect(2,-.5,2,1));
  const b={type:'MultiPolygon',coordinates:[[rect(5,-1,3,2)],[rect(9,-1,2,2)]]};
  const exposed=(x,y)=>polygonExposure(p(x),p(y),Math.abs(y-x)*100,[a,b,b]).metres;
  close(exposed(0,10),600);
  close(exposed(10,0),600);
  close(exposed(0,5.2)+exposed(5.2,10),600);
  close(exposed(2.1,3.8),0);
});
test('Un contact ponctuel ne crée pas de longueur, une frontière longée est signalée',()=>{
  assert.deepEqual(polygonExposure(p(0),p(3),300,[square]),{metres:0,contact:true});
  close(polygonExposure(p(10,1),p(0,1),1000,[square]).metres,400);
  assert.deepEqual(polygonExposure(p(4),p(6),80,[square]),{metres:80,contact:true});
  assert.deepEqual(polygonExposure(p(4),p(6),80,null),{metres:null,contact:null});
});
test('Les polygones parisiens et les lacunes du raster sont indépendants',()=>{
  const s=groundSection(p(0),p(10),1000,{carriere:[square]});
  close(s.lengths.carriere,400);
  assert.equal(s.lengths.unknown,1000);assert.equal(s.lengths.gypse,null);
  assert.equal(s.quarry,true);assert.equal(s.gypsum,null);
  assert.match(fieldPriority(s).title,/sonder/);
});
test('La grille Mercator conserve les longueurs y compris aux bords et hors emprise',()=>{
  const g={n:360,x:180,y:179,w:4,h:1,res:1,grid:[1,2,3,4]};
  const data={...empty,argiles:g};
  const a=p(-.5,.4),b=p(4.5,.4);
  for(const [x,y] of [[a,b],[b,a]]) {
    const s=groundSection(x,y,500,data);
    for(const name of ['low','medium','high','paris','unknown'])close(s.lengths[name],100);
    assert.equal(s.peak,3);assert.ok(s.missing&&s.paris);
    const mid=p(1.054,.4),left=groundSection(a,mid,155.4,data),right=groundSection(mid,b,344.6,data);
    for(const k in s.lengths)close(left.lengths[k]+right.lengths[k],s.lengths[k]);
  }
  assert.equal(levelAt({...g,grid:[1]},.1,.4),0);
  assert.equal(levelAt({...g,grid:[255,3,2,1]},.1,.4),0);
});
test('Découpe nord-sud sur deux parallèles projetés, indépendamment du sens',()=>{
  const lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/360)))*180/Math.PI;
  const g={n:360,x:182,y:120,res:1,w:1,h:2,grid:[1,3]};
  const a=p(2.3,lat(120.25)),b=p(2.3,lat(121.5));
  for(const [x,y] of [[a,b],[b,a]]){
    const s=groundSection(x,y,700,{...empty,argiles:g});
    close(s.lengths.low,700*(a.lat-lat(121))/(a.lat-b.lat));
    close(s.lengths.low+s.lengths.high,700);
  }
});

// Cas construits pour vérifier les règles, sans valeur de référence métier.
const yes={status:'compatible',evidence:'Dossier de test',reviewed:true};
const no={status:'excluded',evidence:'Motif de test'};
const quote={low:90,mid:100,high:110,costSource:'Étude de test',scope:true};
const carbon={...socioDefaults('Metro'),serviceTonnes:20,maintenanceTonnes:10,
  constructionTonnes:1000,endTonnes:50,netVehicleKm:1e6,kmLow:9e5,kmHigh:11e5,carbonSource:'Scénario de test'};
const files={surface:{...yes,...quote},air:no,tunnel:{...yes,...quote,low:190,mid:200,high:210}};
const balances={surface:carbon,tunnel:{...carbon,constructionTonnes:4500}};
const decision=(f=files,b=balances)=>arbitrate(reviewOptions(f,b));
test('Une revue favorable exige une référence, une confirmation et des cotes cohérentes',()=>{
  assert.equal(technicalReview(yes).state,'compatible');
  for(const values of [{evidence:' '},{reviewed:false},{width:5},{minRadius:50},{grade:0,maxGrade:0},
    {grade:4,maxGrade:3},{width:7,minWidth:8},{radius:79,minRadius:80},{radius:0,minRadius:80},{invalidTechnical:true}])
    assert.equal(technicalReview({...yes,...values}).state,'pending');
  assert.equal(technicalReview({...yes,width:8,minWidth:8,radius:250,minRadius:250,grade:0,maxGrade:3}).state,'compatible');
  assert.equal(technicalReview({...no,evidence:''}).state,'pending');
  assert.equal(technicalReview({...no,width:7,minWidth:8}).state,'excluded');
});
test('L’action locale ne constitue jamais une exclusion ni un choix automatique',()=>{
  const a={...p(2.4),name:'A'},b={...p(2.43),name:'B'};
  const s={a,b,peak:3,terrain:{heights:[50,51],water:['Seine']}};
  const d=investigation([s],'Metro',true,['air','surface']);
  assert.match(d.action,/Seine/);assert.match(d.link,/raccordement/);
  assert.doesNotMatch(d.study,/souterrain/);
  assert.equal(decision({},{}).kind,'investigate');
  const partial=decision({...files,air:{}},balances);
  assert.equal(partial.kind,'partial');
  assert.deepEqual(partial.pending.map(r=>r.type),['air']);
  assert.ok(partial.pending[0].tech.issues.length);
  assert.equal(partial.partial.kind,'preferred');
  assert.equal(partial.partial.option.type,'surface');
  const partialIncomplete=decision({...files,air:{},surface:{...files.surface,costSource:''}},balances);
  assert.equal(partialIncomplete.kind,'partial');
  assert.equal(partialIncomplete.partial.kind,'incomplete');
  assert.equal(decision({...files,surface:no},{}).kind,'only');
  assert.equal(decision({surface:no,air:no,tunnel:no}).kind,'redesign');
});
test('Un devis incomplet ne revient jamais à un barème et un devis entier le remplace',()=>{
  const sim={low:9,mid:11,high:12};
  assert.equal(works({},sim).kind,'simulation');
  assert.equal(works({},sim).comparable,false);
  assert.equal(works({}).cost,null);
  for(const bad of [{low:100},{high:150},{...quote,mid:200},{...quote,low:0},
    {...quote,mid:Infinity},{low:10,mid:10,high:10},{costSource:'Relevé'}])
    assert.equal(works(bad,sim).cost,null);
  assert.equal(works({...quote,scope:false}).comparable,false);
  assert.equal(works({...quote,costSource:' '}).comparable,false);
  assert.deepEqual(works(quote,sim).cost,{low:90,mid:100,high:110});
});
test('Un seuil carbone est calculable sans trafic, un solde exige le différentiel complet',()=>{
  assert.equal(carbonTest().ledger.horizonTonnes,null);
  assert.equal(carbonTest({...carbon,netVehicleKm:null}).threshold,65e6/159);
  assert.equal(carbonTest({...carbon,netVehicleKm:null}).ledger.horizonTonnes,null);
  const test=carbonTest(carbon);
  close(test.ledger.horizonTonnes,2820);
  close(test.ledger.carbonPayback,1000/129);
  close(test.range.low,2343);close(test.range.high,3297);
  close(carbonTest({...carbon,netVehicleKm:test.threshold}).ledger.horizonTonnes,0);
  for(const k of ['constructionTonnes','maintenanceTonnes','endTonnes','serviceTonnes','carCo2','horizon']){
    const v=carbonTest({...carbon,[k]:null});
    assert.equal(v.threshold,null);assert.equal(v.ledger.horizonTonnes,null);assert.equal(v.comparable,false);
  }
  assert.equal(carbonTest({...carbon,horizon:0}).ledger.horizonTonnes,null);
  assert.equal(carbonTest({...carbon,carCo2:0}).threshold,null);
  assert.equal(carbonTest({...carbon,kmLow:1e6,kmHigh:1e6}).comparable,false);
  assert.equal(carbonTest({...carbon,kmLow:1.1e6}).comparable,false);
  assert.equal(carbonTest({...carbon,carbonSource:''}).comparable,false);
  assert.ok(carbonTest({...carbon,netVehicleKm:-2e6}).ledger.horizonTonnes<0);
  assert.ok(carbonTest({...carbon,serviceTonnes:-500}).threshold<0);
});
test('Une compensation du chantier peut être annulée par la fin de période',()=>{
  const v=carbonTest({...carbon,endTonnes:5000}).ledger;
  assert.ok(v.carbonPayback>0 && v.horizonTonnes<0);
});
test('Un seul dossier manquant, des bases différentes ou des bornes absentes suspendent le choix',()=>{
  for(const patch of [{costSource:''},{low:null},{scope:false}])
    assert.equal(decision({...files,surface:{...files.surface,...patch}}).kind,'incomplete');
  for(const patch of [{carbonSource:''},{kmLow:null},{invalid:true},{netVehicleKm:null}])
    assert.equal(decision(files,{...balances,surface:{...carbon,...patch}}).kind,'incomplete');
  for(const patch of [{horizon:20},{carCo2:170}])
    assert.equal(decision(files,{...balances,surface:{...carbon,...patch}}).kind,'basis');
});
test('La dominance requiert des intervalles favorables sur les deux critères et résiste aux permutations',()=>{
  const d=decision();
  assert.equal(d.kind,'preferred');assert.equal(d.option.type,'surface');
  const all=reviewOptions({...files,air:files.tunnel},{...balances,air:balances.tunnel});
  for(const order of [all,[...all].reverse(),[all[1],all[0],all[2]]])
    assert.equal(arbitrate(order).option.type,'surface');
  const conflict=decision(files,{surface:balances.tunnel,tunnel:balances.surface});
  assert.equal(conflict.kind,'compare');
  const pair=conflict.pairs[0];
  assert.equal(pair.kind,'tradeoff');close(pair.costGap,80);close(pair.gain,2546);
  assert.equal(decision({...files,tunnel:files.surface}).pairs[0].kind,'cost-overlap');
  assert.equal(decision(files,{surface:carbon,tunnel:carbon}).pairs[0].kind,'carbon-overlap');
});
test('La VAN reprend une seule fois le montant total déclaré, même si la longueur varie',()=>{
  const cfg={...carbon,trafficOverride:0,opexPerKm:0};
  const calc=lengthFactor=>computeSocioEco({lengthMeters:800,stopCount:2,lengthFactor,cfg,capex:works(quote).cost});
  const m=calc(100);
  close(m.mid.capexM,100);close(m.high.capexM,90);close(m.low.capexM,110);
  close(calc(150).mid.vanM,m.mid.vanM);
  close(m.high.vanM-m.low.vanM,20);
});

const clear={
  a:{lng:2.33,lat:48.82,name:'A'},b:{lng:2.34,lat:48.82,name:'B'},size:732,
  built:{axis:0,persistent:0,longest:0,complete:true},peak:1,
  terrain:{heights:[44,45],water:[],grade:1}
};
const dense={...clear,built:{axis:270,persistent:150,longest:51,complete:true}};
const river={...clear,terrain:{...clear.terrain,water:['Seine']}};
const auto=(segments,mode='Metro',notes={})=>orient({segments,length:segments.reduce((n,s)=>n+s.size,0)},mode,reviewOptions(notes));
test('Aucun dossier requis, orientation conditionnée au tracé et au franchissement',()=>{
  for(const mode of ['Metro','Tramway','Transilien','RER']){
    assert.equal(auto([clear],mode).choice,'surface');
    assert.equal(auto([river],mode).choice,'air');
    assert.equal(auto([dense],mode).choice,'tunnel');
  }
  assert.equal(auto([river,dense]).choice,auto([dense,river]).choice);
  const x=auto([river]);
  assert.equal(x.conditional,true);assert.deepEqual(x.concrete,['air']);
  assert.deepEqual(x.steel,['air','tunnel']);
  assert.match(x.reason,/Seine/);
});
test('Le choix demande à la fois un avantage de coût et de carbone',()=>{
  const [s,a,t]=comparators(1000,'Metro');
  assert.deepEqual(winners([a,t,s],'steel'),['surface']);
  assert.deepEqual(winners([a,t],'concrete'),['air']);
  assert.deepEqual(winners([a,{...t,index:[1,1]}],'concrete'),['air','tunnel']);
  assert.deepEqual(winners([a,{...t,concrete:4200}],'concrete'),['air','tunnel']);
  assert.deepEqual(winners([a,{...t,concrete:4200,index:[1,1]}],'concrete'),['tunnel']);
  assert.deepEqual(a.line18,[50,60]);assert.deepEqual(t.line18,[90,100]);
  assert.equal(s.line18,null);
  const ref=comparators(2000,'RER',150);
  assert.ok(ref.every(r=>!r.line18));
  assert.equal(ref[0].concrete,1425);assert.equal(ref[1].steel,60531);
  assert.equal(ref[2].concrete,44262);
});
test('Une lacune critique reste inconnue, une alerte isolée ne condamne pas la surface',()=>{
  for(const s of [{...clear,built:null},{...clear,terrain:{...clear.terrain,water:null}}])
    assert.equal(auto([s]).choice,null);
  assert.match(auto([{...clear,missing:true}]).title,/provisoire/);
  assert.equal(auto([{...clear,peak:3,quarry:true}]).choice,'surface');
  assert.equal(auto([{...dense,gypsum:true}]).choice,null);
  assert.equal(auto([{...dense,built:{...dense.built,longest:cell/2}}]).choice,'surface');
  const steep={...clear,terrain:{...clear.terrain,grade:8}};
  assert.equal(screen(steep,'Tramway').slope,true);
  assert.equal(screen(steep,'RER').slope,false);
  assert.match(auto([steep],'Tramway').title,/profil/);
});
test('Les avis techniques et conflits documentés corrigent la lecture automatique',()=>{
  assert.equal(auto([river],'Metro',{surface:yes}).choice,'surface');
  assert.equal(auto([clear],'Metro',{surface:no}).choice,'air');
  assert.equal(auto([clear],'Metro',{surface:{width:4,minWidth:9}}).choice,'air');
  assert.equal(auto([dense],'Metro',{tunnel:no}).choice,null);
});
test('Le calcul du bâti conserve le sens du tracé et signale les tuiles absentes',async()=>{
  const pattern=(x,y)=>(x+y)%11>2;
  const r=inspectBuildings(clear,pattern);
  const v=inspectBuildings({...clear,a:clear.b,b:clear.a},pattern);
  for(const k of ['axis','persistent','longest'])close(r[k],v[k]);
  assert.throws(()=>decodeTile([0,1,'AAA='],0,1));
  assert.throws(()=>decodeTile([0,2,''],0,1));
  const rows=[{...clear},{...clear}];
  let calls=0;
  await inspectCorridor(rows,async()=>{calls++;throw Error('offline');});
  assert.equal(calls,1);
  assert.ok(rows.every(s=>!s.built.complete));
});
test('Les 80 tuiles OSM sont lisibles, localisées et bornées',async()=>{
  const {readFileSync}=await import('node:fs');
  const {gunzipSync}=await import('node:zlib');
  const read=path=>JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('../assets/'+path,import.meta.url),'utf8'),'base64')));
  for(let i=0;i<10;i++)for(let j=0;j<8;j++){
    const tile=decodeTile(read('beta-sol/'+i+'-'+j+'.txt'),i,j);
    assert.equal(tile.length,524288);
  }
  const route=[{...clear}];
  await inspectCorridor(route,read);
  assert.ok(route[0].built.complete);
  assert.ok(route[0].built.axis>0&&route[0].built.axis<=clear.size);
});
