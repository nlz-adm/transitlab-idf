import assert from 'node:assert/strict';
import test from 'node:test';
import {experiment,featuresForStudy,select,sources} from './research-beta-suburban.mjs';

test('RER et Transilien · identité, exclusions et jeux de contrôle disjoints',()=>{
  const {records,zones,rejected}=sources;
  assert.equal(zones,records.length+Object.values(rejected).reduce((a,b)=>a+b,0));
  for(const field of ['code','zone'])assert.equal(new Set(records.map(r=>r[field])).size,records.length);
  assert.ok(records.every(r=>r.days>=250&&r.days<=261&&r.target>0&&r.peak>0&&r.bus>=0&&
    (r.target26==null||r.days26>=.95*129)));
  for(const line of ['RER D','TRAIN J','TRAIN N'])assert.throws(()=>select([{line}]),assert.AssertionError);
});

test('Les observations réservées ne modifient ni la sélection, ni les prévisions, ni leurs bornes',()=>{
  const {accepted,excluded}=featuresForStudy();
  assert.equal(accepted.length,279);
  assert.equal(excluded.length,10);
  const known=experiment(accepted,true);
  const masked=experiment(accepted.map(r=>['RER D','TRAIN J','TRAIN N'].includes(r.line)?
    {...r,target:1,target26:1}:r),true);
  for(const [mode,model,n,mae,coverage] of [['RER','p800',44,2440,44],['TRAIN','p1500',54,1443,41]]){
    const original=known[mode],other=masked[mode];
    assert.equal(original.winner,model);
    assert.deepEqual(original.development,other.development);
    assert.equal(original.development.railBus.eligible,false);
    const results=original.control[model];
    assert.equal(results.stations,n);
    assert.equal(Math.round(results.mae),mae);
    assert.equal(results.covered,coverage);
    assert.equal(results.projects,0);
    const values=report=>report.control[model].details.map(r=>[r.zone,r.predicted,r.low,r.high]);
    assert.deepEqual(values(original),values(other));
    assert.equal(results.details.filter(r=>r.low<=r.target&&r.high>=r.target).length,coverage);
    assert.equal(original.control.constant.stations,n);
  }
});
