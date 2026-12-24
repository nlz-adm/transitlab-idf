import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
import index from '../assets/prim-stations.json' with {type:'json'};
const origin='https://nlz-adm.github.io', secret='fake-unit-test-private';
const allow={limit:async()=>({success:true})};
const env={SITE_ORIGIN:origin,TOMTOM_API_KEY:secret,PRIM_API_KEY:secret,TILES:allow,PASSAGES:allow};
const tile='/v1/tiles/12/2074/1409.png', id=Object.values(index)[0], stop='/v1/passages/'+id;
const run=(path,config={},site=origin,method='GET')=>worker.fetch(new Request('https://api.example'+path,{
 method,headers:{Origin:site,'CF-Connecting-IP':'192.0.2.1'}}),{...env,...config});
test('Contrôles avant tout appel payant',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>{throw Error()});
 for(const [request,code] of [[run(tile,{},'https://example.org'),403],[run(tile,{},origin,'POST'),405],
 [run('/v1/tiles/12/1/1.png'),400],[run(tile+'?url=https://example.org'),400],
 [run('/v1/passages/999999999'),404],[run(stop,{PRIM_API_KEY:''}),503],[run(tile,{TILES:null}),503],
 [run(stop,{PASSAGES:{limit:async()=>({success:false})}}),429]])assert.equal((await request).status,code);
 assert.deepEqual(await (await run('/v1/status')).json(),{tiles:true,passages:true});
 assert.equal(mock.mock.callCount(),0);
});
test('TomTom limité à une tuile PNG',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>new Response(new Uint8Array([137,80,78,71]),{headers:{'Content-Type':'image/png','X-Private':secret}}));
 const response=await run(tile);
 assert.equal(response.status,200);
 assert.equal(response.headers.get('X-Private'),null);
 assert.equal(response.headers.get('access-control-allow-origin'),origin);
 const [url,opt]=mock.mock.calls[0].arguments;
 assert.equal(url.host,'api.tomtom.com');assert.equal(url.searchParams.get('key'),secret);
 assert.equal(opt.redirect,'manual');
});
test('PRIM filtre les données brutes et les passages annulés',async t=>{
 t.mock.method(Date,'now',()=>Date.parse('2026-12-23T12:10:00Z'));
 const visit=state=>({MonitoredVehicleJourney:{DestinationName:[{value:'Paris'}],MonitoredCall:{DepartureStatus:state,ExpectedDepartureTime:'2026-12-23T12:15:00Z'}}});
 const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({debug:secret,Siri:{ServiceDelivery:{StopMonitoringDelivery:[{MonitoredStopVisit:[visit('cancelled'),visit('onTime')]}]}}}));
 const res=await run(stop);
 assert.deepEqual(await res.json(),{departures:[{at:'2026-12-23T12:15:00.000Z',expected:true,destination:'Paris'}]});
 const [url,opt]=mock.mock.calls[0].arguments;
 assert.equal(url.host,'prim.iledefrance-mobilites.fr');assert.equal(opt.headers.apikey,secret);
 assert.equal(url.searchParams.get('MonitoringRef'),'STIF:StopArea:SP:'+id+':');
});
test('Pas de fuite en cas de panne',async t=>{
 t.mock.method(globalThis,'fetch',async()=>{throw Error(secret)});
 for(const path of [tile,stop])assert.deepEqual(await (await run(path)).json(),{error:502});
});

test('TomTom accepte le nom de secret existant sans modifier les secrets de PRIM', async t=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:403}));
 const config={TOMTOM_API_KEY:undefined,TomTom:'  example-map-key  ',PRIM_API_KEY:'other'};
 assert.deepEqual(await (await run('/v1/status',config)).json(),{tiles:true,passages:true});
 await run(tile,config);
 assert.equal(mock.mock.calls[0].arguments[0].searchParams.get('key'),'example-map-key');
 await run(stop,config);
 assert.equal(mock.mock.calls[1].arguments[1].headers.apikey,'other');
});
test('Les erreurs de fournisseur sont résumées sans relayer de contenu sensible',async t=>{
 let status=401;
 t.mock.method(globalThis,'fetch',async()=>new Response(secret,{status,headers:{'X-Secret':secret}}));
 for(const [code,reason] of [[401,'authentication'],[403,'access'],[500,'upstream']]){
  status=code;
  const r=await run(stop);
  assert.equal(r.headers.get('X-Secret'),null);
  assert.deepEqual(await r.json(),{error:502,reason});
 }
});
test('Refus des redirections sans second appel ni en-tête de destination',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>Response.redirect('https://example.org/'+secret,302));
 for(const path of [tile,stop]){
  const r=await run(path);
  assert.equal(r.headers.get('Location'),null);
  assert.deepEqual(await r.json(),{error:502,reason:'redirect'});
 }
 assert.equal(mock.mock.callCount(),2);
 for(const call of mock.mock.calls)assert.equal(call.arguments[1].redirect,'manual');
});
test('PRIM filtre les horaires passés avant de sélectionner les huit prochains départs',async t=>{
 const now=Date.parse('2026-12-23T12:00:00Z');
 t.mock.method(Date,'now',()=>now);
 const list=[12,10,7,5,4,3,2,1,-1,-2,-3,8,6,9,11].map(minute=>({
  MonitoredVehicleJourney:{MonitoredCall:{AimedDepartureTime:new Date(now+minute*60000).toISOString()}}
 }));
 t.mock.method(globalThis,'fetch',async()=>Response.json({Siri:{ServiceDelivery:{StopMonitoringDelivery:[{MonitoredStopVisit:list}]}}}));
 const {departures}=await (await run(stop)).json();
 assert.deepEqual(departures.map(v=>(Date.parse(v.at)-now)/60000),[1,2,3,4,5,6,7,8]);
 assert.ok(departures.every(v=>!v.expected));
});
test('Rames PRIM : ligne, destination et heures uniquement pour les passages suivis', async t=>{
 const at='2036-01-02T18:20:00.000Z',aimedAt='2036-01-02T18:19:00.000Z';
 const journey={LineRef:{value:'STIF:Line::C01371:'},DestinationName:[{value:'La Défense'}],
   MonitoredCall:{ExpectedDepartureTime:at,AimedDepartureTime:aimedAt},private:secret};
 const visits=[journey,{...journey,Monitored:false},{...journey,LineRef:{value:'?'}},
   {...journey,MonitoredCall:{AimedDepartureTime:at}},
   {...journey,MonitoredCall:{ExpectedDepartureTime:at,DepartureStatus:'cancelled'}}];
 const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({Siri:{ServiceDelivery:{StopMonitoringDelivery:[
   {MonitoredStopVisit:visits.map(MonitoredVehicleJourney=>({MonitoredVehicleJourney}))}
 ]}}}));
 assert.equal((await run('/v1/rames/999999999')).status,404);
 assert.equal((await run('/v1/rames/'+id,{PASSAGES:{limit:async()=>({success:false})}})).status,429);
 assert.deepEqual(await (await run('/v1/rames/'+id)).json(),{departures:[{line:'C01371',at,aimedAt,arrival:false,destination:'La Défense'}]});
 assert.equal(mock.mock.callCount(),1);
});

import {collect,RailFeed} from './rail-feed.mjs';
test('SIRI global découpé en petits blocs, plusieurs lignes et filtrage des champs',async()=>{
 const sample={LineRef:{value:'STIF:Line::C01371:'},DestinationName:[{value:'La Défense'}],private:secret,
  EstimatedCalls:{EstimatedCall:[{StopPointRef:{value:'STIF:StopPoint:Q:22104:'},ExpectedArrivalTime:'2026-12-24T11:00:20Z'}]}};
 const str=JSON.stringify({deliveries:[{EstimatedVehicleJourney:[sample,{...sample,Monitored:false},{...sample,LineRef:{value:'STIF:Line::C00023:'}}]},{EstimatedVehicleJourney:[sample]}]});
 const bytes=new TextEncoder().encode(str),now=Date.parse('2026-12-24T11:00:00Z')/1000;
 const stream=new ReadableStream({start(c){for(let i=0;i<bytes.length;i+=7)c.enqueue(bytes.slice(i,i+7));c.close()}});
 const data=await collect(stream,now);
 assert.deepEqual(data.journeys,Array(2).fill(['C01371','La Défense',[[22104,now+20,0,0,0]]]));
});
test('Un seul appel global partagé sur deux minutes, même après une erreur ou une relance',async t=>{
 const storage=new Map(),instance=new RailFeed({storage:{get:k=>storage.get(k),put:(k,v)=>storage.set(k,v)}},env);
 const mock=t.mock.method(globalThis,'fetch',async()=>new Response(secret,{status:403}));
 const config={RAIL:{get:()=>instance,idFromName:n=>n}};
 assert.equal((await run('/v1/reseau?line=x',config)).status,400);
 assert.equal((await run('/v1/reseau',config,'https://other.invalid')).status,403);
 assert.equal((await run('/v1/reseau',{...config,PASSAGES:{limit:async()=>({success:false})}})).status,429);
 const responses=await Promise.all([run('/v1/reseau',config),run('/v1/reseau',config)]);
 instance.cache=null;
 for(const response of [...responses,await run('/v1/reseau',config)])assert.deepEqual(await response.json(),{reason:'access'});
 assert.equal(mock.mock.callCount(),1);
});

test('Le filtrage initial accepte aussi le T11 et distingue les annulations',async()=>{
 const call={StopPointRef:{value:'STIF:StopPoint:Q:22104:'},ExpectedArrivalTime:'2026-12-24T11:00:20Z'};
 const journey={LineRef:{value:'STIF:Line::C01999:'},EstimatedCalls:{EstimatedCall:[
    call,{...call,DepartureStatus:'cancelled'},{...call,StopPointRef:{value:'non reconnu'}}]}};
 const data=await collect(new Response(JSON.stringify({EstimatedVehicleJourney:[journey]})).body,Date.parse('2026-12-24T11:00:00Z')/1000);
 assert.equal(data.journeys[0][0],'C01999');
 assert.equal(data.coverage.C01999.matched,1);
 assert.equal(data.coverage.C01999.unknown,1);
 assert.equal(data.coverage.C01999.cancelled,1);
});

test('Le T9 fournit aussi des points de montée BP à comparer aux identifiants GTFS',async()=>{
 const call={StopPointRef:{value:'STIF:StopPoint:BP:479008:'},ExpectedArrivalTime:'2026-12-24T11:00:20Z'};
 const journey={LineRef:{value:'STIF:Line::C02317:'},EstimatedCalls:{EstimatedCall:[call]}};
 const data=await collect(new Response(JSON.stringify({EstimatedVehicleJourney:[journey]})).body,Date.parse('2026-12-24T11:00:00Z')/1000);
 assert.equal(data.journeys[0][2][0][0],479008);
});

test('Les derniers départs de tram restent séparés des prévisions actives',async()=>{
 const now=Date.parse('2026-12-24T11:00:00Z')/1000;
 const stop={StopPointRef:{value:'STIF:StopPoint:Q:22104:'}};
 const recent={...stop,ExpectedDepartureTime:new Date((now-80)*1000).toISOString()};
 const journey={LineRef:{value:'STIF:Line::C01389:'},DestinationName:[{value:'Terminus'}],EstimatedCalls:{EstimatedCall:[
    recent,{...recent,DepartureStatus:'cancelled'},{...recent,AimedDepartureTime:recent.ExpectedDepartureTime},
    {...stop,ExpectedDepartureTime:new Date((now-121)*1000).toISOString()}]}};
 const rows=[journey,{...journey,Monitored:false},{...journey,LineRef:{value:'STIF:Line::C01371:'}},
    {...journey,EstimatedCalls:{EstimatedCall:[{...stop,ExpectedDepartureTime:new Date((now+60)*1000).toISOString()}]}}];
 const data=await collect(new Response(JSON.stringify({EstimatedVehicleJourney:rows})).body,now);
 assert.equal(data.journeys.length,1);
 assert.deepEqual(data.recent,[['C01389','Terminus',[[22104,0,now-80,0,0]]]]);
});
