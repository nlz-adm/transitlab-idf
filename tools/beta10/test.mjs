import test from 'node:test';
import assert from 'node:assert/strict';
import {adjacency,footpaths} from './walk.mjs';
import {compareServices,timetable,scan,scenario} from '../../assets/beta-mobility-engine.js';
import {mobilityContext} from '../../assets/beta-mobility-context.js';
import {cfg,lock,json,unpack,review} from './review.mjs';
import {fit,joinTargets,develop,predict} from './models.mjs';
import {quality} from './quality.mjs';

test('Marche · sens unique, déplacement intérieur, barrière et changement de vitesse explicite',()=>{
  const edges=new Uint32Array([0,1,10000,1,2,5000]);
  const zones={A:{snap:[0,0]},B:{snap:[2,0]},C:{snap:[3,0]},D:{snap:null}};
  const entries={x:[0,0,[[10,60,1],[9,0,2]],[1,0]]};
  const go=adjacency(4,edges),back=adjacency(4,edges,true);
  const model=speed=>footpaths(zones,entries,{walkingMps:speed,accessM:100,directM:160},go,back);
  const m=model(1);
  assert.deepEqual(m.A.out,[[10,160]]);
  assert.deepEqual(m.B.in,[[9,50]]);
  assert.deepEqual(m.C.in,[]);
  assert.deepEqual(m.A.direct,{B:150});
  assert.deepEqual(m.B.direct,{});
  assert.equal(m.D,undefined);
  assert.equal(model(2).A.direct.B,75);
  assert.throws(()=>model(undefined));
  assert.throws(()=>adjacency(2,edges));
});

const base={size:5,runs:4,transfers:[[1,2,40],[2,4,50]],sameStopSeconds:10,
  events:new Uint32Array([10,25,0,1,0,7, 30,40,1,4,1,3, 64,72,2,3,2,3, 65,85,2,3,3,3])};
const query={access:[[0,5]],exit:[[3,5]],departures:[0],limit:200};
test('Horaires · rabattement bus, correspondance trop courte, accès et décomposition du trajet',()=>{
  const find=scan(timetable(base),query.access,0,200);
  const t=find(query.exit);
  assert.equal(t.feeder,true);
  assert.equal(t.changes,1);
  assert.deepEqual(t.steps.map(s=>s.run),[0,3]);
  assert.deepEqual([t.walk,t.transfer,t.wait,t.ride,t.duration],[10,40,5,35,90]);
  assert.equal(find(query.exit,80).duration,80);
  assert.equal(find([[4,0]]),null);
  assert.equal(scan(timetable(base),query.access,0,200,false)(query.exit),null);
  assert.equal(scan(timetable(base),query.access,6,200)(query.exit),null);
  assert.equal(scan(timetable(base),query.access,0,89)(query.exit),null);
});
test('Un véhicule peut traverser un arrêt interdit à la montée et à la descente',()=>{
  const g=timetable({...base,events:[86410,86420,0,1,0,1,86425,86442,1,2,0,2]});
  const f=scan(g,[[0,0]],86400,60);
  assert.equal(f([[1,0]]),null);
  assert.equal(f([[2,0]]).ride,32);
  assert.equal(f([[2,0]]).changes,0);
  assert.equal(scan(g,[[1,0]],86400,60)([[2,0]]),null);
  assert.throws(()=>timetable({...base,events:[1,6,0,1,0,3,5,8,2,3,0,3]}));
  assert.throws(()=>timetable({...base,events:[10,8,0,1,0,3]}));
});
test('Projet · aucun gain fictif après suppression et perte de temps signée',()=>{
  const service={bus:false,stops:[{stop:0,dep:7},{stop:3,arr:65}]};
  const [added]=compareServices(base,{services:[service]},query);
  assert.equal(added.secondsSaved,20);
  const [missing]=compareServices(base,{removedRuns:[3]},query);
  assert.equal(missing.secondsSaved,null);
  assert.equal(missing.after,null);
  const [loss]=compareServices(base,{removedRuns:[0]},{...query,direct:135});
  assert.equal(loss.secondsSaved,-45);
  const [variant]=compareServices(base,{newStops:1,services:[
    {bus:false,stops:[{stop:5,dep:10},{stop:3,arr:30}]}
  ]},{...query,addedAccess:[[5,8]]});
  assert.equal(variant.secondsSaved,55);
  assert.throws(()=>scenario(base,{transfers:[[0,1,20]]}));
  assert.throws(()=>scenario(base,{removedRuns:[21]}));
  assert.throws(()=>scenario(base,{services:[{bus:true,stops:[{stop:0,dep:30},{stop:1,arr:29}]}]}));
  assert.equal(compareServices(base,{},query)[0].secondsSaved,0);
});
test('Les observations et le modèle d’affectation sont séparés avant ouverture des témoins',()=>{
  const data=unpack('mobility'),dev=unpack('development'),reserved=unpack('holdout');
  assert.throws(()=>joinTargets(data,{...dev,kind:'simulated'},cfg));
  const training=joinTargets(data,dev,cfg),held=joinTargets(data,reserved,cfg,true);
  assert.equal(training.length,2103);
  assert.equal(held.length,560);
  assert.throws(()=>fit([...training,held[0]],'all',cfg));
  assert.equal(develop(training,cfg).winner,lock.winner);
  const before=fit(training,lock.winner,cfg);
  const hidden=held.map(r=>({...r,target:NaN}));
  const scores=rows=>predict(rows,before).map(r=>r.pred);
  assert.deepEqual(scores(hidden),scores(held));
  assert.equal(new Set([...training,...held].map(r=>r.key)).size,training.length+held.length);
  assert.ok(training.every(r=>!cfg.holdout.includes(r.group)));
  for(const key of Object.keys(dev.rows))assert.ok(!reserved.rows[key]);
});
test('Contexte local · sens des relations et aucun double comptage ou total prévisionnel',()=>{
  const data=unpack('mobility'),iris=unpack('iris');
  const a=mobilityContext(data,iris,['93001','93066','93001']);
  assert.deepEqual(a,mobilityContext(data,iris,['93001','93066']));
  assert.equal(a.forecast,null);
  assert.equal(a.pairs.filter(p=>p.a==='93001'&&p.b==='93066').length,1);
  assert.throws(()=>mobilityContext(data,{...iris,date:'20010101'},[]));
  const missing=Object.entries(data.zones).find(([,z])=>z.snapCm===null)[0];
  assert.equal(mobilityContext(data,iris,[missing]).zones[missing].access,null);
});
test('Contrôle qualité · rejet des incohérences de population, doublons et minutes',()=>{
  const data=unpack('mobility'),iris=unpack('iris');
  const r=data.pairs.find(p=>p.all);
  r.all[0][3]+=1;
  assert.throws(()=>quality(data,iris,cfg),/Trajet/);
  r.all[0][3]-=1;
  const pair=data.pairs.find(p=>p.rail?.[0]?.[1]===p.all?.[0]?.[1]&&p.rail);
  pair.all[0][1]++;
  assert.throws(()=>quality(data,iris,cfg),/Option bus/);
  pair.all[0][1]--;
  assert.throws(()=>quality({...data,pairs:[r,r]},iris,cfg),/Relation/);
  iris.rows[0][2]++;
  assert.throws(()=>quality(data,iris,cfg),/Population/);
});
test('Reproduction intégrale depuis les données de mobilité distribuées',()=>{
  const actual=review(true),saved=json('../../docs/validation-mobilite.json');
  for(const field of Object.keys(actual))assert.deepEqual(actual[field],saved[field],field);
  assert.equal(actual.holdout.pairs+lock.n,actual.coverage.region.common);
  assert.equal(actual.suburban.RER.initial.n,44);
  assert.equal(actual.suburban.TRAIN.initial.n,54);
  assert.equal(actual.metro.transfer.matched,5);
  assert.equal(actual.metro.newStations.eligible,27);
  assert.ok(actual.holdout.delta.p025<0&&actual.holdout.delta.p975>0);
});

test('Le moteur conserve une arrivée plus rapide même si le départ est postérieur',()=>{
  const net=timetable({...base,events:[20,99,0,1,0,3,25,55,0,1,1,3,70,95,1,2,2,3]});
  const search=scan(net,[[0,0]],0,150);
  assert.equal(search([[1,0]]).duration,55);
  assert.deepEqual(search([[2,0]]).steps.map(r=>r.run),[1,2]);
  assert.equal(search([[2,0]]).transfer,10);
});

test('Worker bêta · lecture des produits en local, horaires explicites et absence de prévision',async()=>{
  const previousSelf=globalThis.self,previousFetch=globalThis.fetch;
  try{
    const responses=[];
    globalThis.self={postMessage:r=>responses.push(r)};
    globalThis.fetch=async url=>{
      assert.equal(url.protocol,'file:');
      const {readFileSync}=await import('node:fs');
      return new Response(readFileSync(url));
    };
    await import('../../assets/beta-study-worker.js?v=10');
    await self.onmessage({data:{id:1,type:'mobility',zones:['93001','93066']}});
    assert.equal(responses[0].result.forecast,null);
    assert.ok(responses[0].result.pairs.length>0);
    await self.onmessage({data:{id:2,type:'service',base,plan:{removedRuns:[3]},query}});
    assert.equal(responses[1].result[0].before.duration,90);
    assert.equal(responses[1].result[0].secondsSaved,null);
  }finally{
    globalThis.fetch=previousFetch;
    if(previousSelf===undefined)delete globalThis.self;
    else globalThis.self=previousSelf;
  }
});

test('Diagnostic · mêmes paramètres des deux côtés et distinction des sources',()=>{
  const data=unpack('mobility'),iris=unpack('iris');
  const result=mobilityContext(data,iris,['93001']);
  assert.equal(result.classes.workers,'observed');
  assert.equal(result.classes.jobs,'derived');
  assert.equal(result.classes.point,'estimated');
  assert.equal(result.classes.all,'simulated');
  assert.deepEqual(result.jobThresholdMinutes,[30,45,60]);
  assert.equal(result.journeyFields.length,8);
  assert.throws(()=>quality(data,iris,{...cfg,walkingMps:2}),/Profil/);
  iris.assumptions.sameStopSeconds=1;
  assert.throws(()=>mobilityContext(data,iris,['93001']),/incompatibles/);
});

// Vérification algorithmique sur de petits réseaux fictifs, indépendante des calculs de fréquentation.
// L'oracle énumère les embarquements et descentes, sans tri global ni étiquette de meilleure arrivée.
test('Comparaison exhaustive de 3 600 choix de destination, avec et sans bus',()=>{
  let state=1731;
  function pick(n){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return Math.floor(n*state/4294967296);
  }
  for(let k=0;k<600;k++){
    const size=5,departure=pick(6),limit=12+pick(35),sameStopSeconds=1+pick(4);
    const transfers=[];
    for(let i=0;i<size;i++)for(let j=0;j<size;j++)
      if(i!==j&&pick(5)===0)transfers.push([i,j,1+pick(8)]);
    const access=[[pick(size),pick(8)],[pick(size),pick(4)]];
    const services=Array.from({length:6},(_,id)=>{
      const bus=pick(2),stops=[];
      let t=pick(28);
      for(let j=0;j<4;j++){
        const arr=t+pick(5),dep=arr+pick(3);
        stops.push({i:pick(size),arr,dep,up:!!pick(4),down:!!pick(4)});
        t=dep;
      }
      return {id,bus,stops};
    });
    const segments=services.flatMap(({id,bus,stops})=>stops.slice(1).map((b,j)=>{
      const a=stops[j];
      return [a.dep,b.arr,a.i,b.i,id,+a.up+2*b.down+4*bus];
    })).sort((a,b)=>a[0]-b[0]);
    const network=timetable({size,runs:services.length,transfers,sameStopSeconds,events:segments.flat()});
    const targets=Array.from({length:3},()=>({exit:[[pick(size),pick(7)],[pick(size),pick(5)]],
      direct:pick(3)===0?pick(50):null}));
    for(const allowBus of [false,true]){
      const fastest=scan(network,access,departure,limit,allowBus);
      const arrivals=[];
      function enumerate(stop,ready){
        for(const {bus,stops} of services){
          if(bus&&!allowBus)continue;
          for(let i=0;i<stops.length-1;i++){
            const start=stops[i];
            if(start.i!==stop||!start.up||start.dep<ready)continue;
            for(const dest of stops.slice(i+1)){
              if(!dest.down||dest.arr>departure+limit)continue;
              arrivals.push(dest);
              // Les durées de changement strictement positives bornent la récursion.
              enumerate(dest.i,dest.arr+sameStopSeconds);
              for(const [a,b,t] of transfers)if(a===dest.i)enumerate(b,dest.arr+t);
            }
          }
        }
      }
      for(const [stop,walk] of access)enumerate(stop,departure+walk);
      for(const {exit,direct} of targets){
        let best=direct??Infinity;
        for(const {i,arr} of arrivals)for(const [stop,walk] of exit)
          if(i===stop)best=Math.min(best,arr+walk-departure);
        assert.equal(fastest(exit,direct)?.duration??null,best<=limit?best:null,'cas '+k+' bus '+allowBus);
      }
    }
  }
});
