import test from 'node:test';
import assert from 'node:assert/strict';
import {weights,splitRoute,plan} from './routes.mjs';
import {review,guard,comparison,exposure} from './review.mjs';
import {json} from '../beta10/review.mjs';
const evidence=()=>json('../beta11/evidence.json');

test('Bêta 11 · conserver les fractions non raccordées sans les redistribuer',()=>{
  const zones={z:{population:100,snap:[1,0]}};
  const iris={a:{zone:'z',population:60,snap:[1,0]},b:{zone:'z',population:40,snap:null}};
  const {groups,support}=weights(zones,iris,['z']);
  assert.deepEqual(groups.z,[['a',.6],['z',.4]]);
  assert.equal(support.z.fallback,40);
  iris.a.population++;
  assert.throws(()=>weights(zones,iris,['z']));
});

test('Bêta 11 · contrôler les poids sans attribuer les emplois des quartiers aux stations',()=>{
  const data=json('../beta11/geography.json');
  const {support}=evidence();
  assert.equal(data.kind,'derived');
  assert.equal(data.year,2022);
  assert.deepEqual(Object.keys(data.zones),plan.focus);
  let iris=0;
  for(const [zone,z] of Object.entries(data.zones)){
    iris+=z.iris;
    assert.equal(z.inhabited,support[zone].total);
    assert.equal(z.population,support[zone].population);
    assert.ok(z.iris>=z.inhabited);
    assert.deepEqual(Object.keys(z.variationPct).sort(),['C22_ACTOCC15P_TCOM','P22_ACTOCC15P']);
    for(const d of Object.values(z.variationPct))assert.ok(Number.isFinite(d)&&d>=0&&d<=100);
  }
  assert.equal(iris,522);
  assert.deepEqual(Object.keys(data.districts800m).sort(),['BPP','PDS','VLA']);
  for(const d of Object.values(data.districts800m)){
    assert.equal(d.paidJobsPer100Residents,Math.round(100000*d.paidJobs/d.population)/1000);
  }
});
test('Bêta 11 · la seconde descente est distincte et ne duplique pas le flux',()=>{
  const best={steps:[{to:1}],duration:50};
  const exits=[[1,4],[2,5]];
  const other=extra=>exit=>{
    assert.deepEqual(exit,[[2,5]]);
    return {steps:[{to:2}],duration:50+extra};
  };
  assert.deepEqual(splitRoute(other(300),exits,null,best).map(r=>r[1]),[.5,.5]);
  assert.deepEqual(splitRoute(other(301),exits,null,best),[[best,1]]);
  assert.deepEqual(splitRoute(()=>null,exits,null,null),[[null,1]]);
});
test('Bêta 11 · conserver les refus et comparer sur intersection stricte',()=>{
  const stops=[{platforms:['a','b']},{platforms:['c']}];
  assert.equal(exposure(stops,{a:1,b:2}),null);
  assert.equal(exposure(stops,{a:1,c:3}),4);
  const x={low:0,mid:5,high:10};
  const rows=[{line:'A',key:'a',target:6,pred:{u:x,v:x}},{line:'B',key:'b',target:100,pred:{u:x}}];
  const r=comparison(rows,['u','v']);
  assert.deepEqual(r.keys,['a']);
  assert.equal(r.results.u.mae,1);
  assert.equal(r.results.u.bias,-1);
  assert.equal(comparison(rows,['missing']).results.missing.mae,null);
});
test('Bêta 11 · refuser les cibles simulées, réutilisées ou ambiguës',()=>{
  const d=evidence();
  guard(d);
  assert.throws(()=>guard({...d,reserve:{...d.reserve,kind:'simulated'}}));
  for(const p of [{code:'412'},{days:249},{line:'METRO 2'},{code:d.reserve.controls[1].code}]){
    const altered=structuredClone(d);
    Object.assign(altered.reserve.controls[0],p);
    assert.throws(()=>guard(altered));
  }
});
test('Bêta 11 · recalculer tous les contrôles avec les coefficients figés',()=>{
  const d=evidence(),report=review(d);
  const expected=json('../../docs/validation-beta11.json');
  assert.deepEqual(Object.keys(report),Object.keys(expected));
  for(const k of Object.keys(expected))assert.deepEqual(report[k],expected[k],k);
  for(const x of Object.values(report.anomalies))for(const p of x.stops){
    assert.ok(p.observed>0&&p.morning>0&&p.evening>0&&p.morning+p.evening<=100);
  }
  assert.equal(report.cohorts.history.n,8);
  assert.equal(report.cohorts.previous.n,27);
  assert.equal(report.cohorts.unseen.n,7);
  assert.equal(report.cohorts.additional.n,63);
  assert.equal(report.sampleSufficient,false);
  for(const k of ['origin','destination','both']){
    assert.equal(report.totals[k].total,report.totals.centre.total);
    assert.ok(report.totals[k].reached<=report.totals[k].total);
  }
  assert.equal(Object.keys(report.support).length,plan.focus.length);
  for(const r of report.rows)if(r.pred.v9)assert.equal(r.pred.v9.mid,r.pred.v8.mid);
});

test('Bêta 11 · les fractions et les coûts restent distincts des observations',()=>{
  const cost=json('../beta11/costs.json');
  for(const name of ['origin','destination','both'])assert.ok(cost[name].queries>=cost.centre.queries);
  for(const name of ['centre','both'])for(const series of [cost.repeat,cost.reverse]){
    assert.equal(series[name].scans,cost[name].scans);
    assert.equal(series[name].queries,cost[name].queries);
  }
  const r=json('../../docs/validation-beta11.json');
  assert.equal(r.cohorts.inside.n+r.cohorts.outside.n,r.cohorts.additional.n);
  for(const g of Object.values(r.cohorts)){
    assert.equal(g.paired.n+g.acquired.n,g.available.both);
    assert.equal(g.paired.n+g.lost.n,g.available.centre);
    for(const v of Object.values(g.common.results))assert.equal(v.n,g.common.n);
  }
  assert.equal(r.sensitivity.noBus.n,0);
  assert.equal(r.sensitivity.noChange.n,0);
  assert.equal(r.sensitivity.noChange.mae,null);
});
