import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const path=fileURLToPath(new URL('./research-beta-tram.mjs',import.meta.url));
const data=JSON.parse(execFileSync(process.execPath,['--no-warnings',path,'--json']));
test('Tram · les mêmes lignes sont exclues de chaque calibration, enveloppes comprises',()=>{
  for(const block of Object.values(data.byRadius))for(const method of Object.values(block)){
    const before=method.y2025.rows,after=method.s12026.rows;
    assert.equal(before.length,7);
    for(const [i,row] of before.entries()){
      assert.equal(row.key,after[i].key);
      assert.ok(!row.train.includes(row.key));
      assert.ok(!row.train.includes('T1'));
      for(const field of ['predicted','low','high'])assert.equal(row[field],after[i][field]);
    }
  }
  for(const row of data.diagnostics.heldoutT3Group.y2025.rows){
    assert.ok(!row.train.some(k=>k.startsWith('T3')));
  }
});
test('Tram · les contrôles conservent les contre-exemples et le témoin hors domaine',()=>{
  const results=data.byRadius[800].jobs;
  assert.equal(Math.round(results.y2025.mae),3445);
  assert.equal(Math.round(results.s12026.mae),2609);
  for(const period of [results.y2025,results.s12026]){
    assert.equal(period.covered,5);
    assert.deepEqual(period.rows.filter(r=>!r.covered).map(r=>r.key),['T6','T10']);
  }
  assert.equal(data.transportability.eligible,false);
  assert.equal(data.transportability.jobs.rows[0].target,63662.5);
  assert.equal(data.transportability.jobs.covered,0);
  assert.equal(data.transportability.v7.covered,1);
  assert.equal(data.diagnostics.trainingOutsideDisks.y2025.n,7);
  assert.equal(Math.round(data.diagnostics.trainingOutsideDisks.y2025.mae),3270);
});
