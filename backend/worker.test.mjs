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
 assert.equal(opt.redirect,'error');
});
test('PRIM filtre les données brutes et les passages annulés',async t=>{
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
