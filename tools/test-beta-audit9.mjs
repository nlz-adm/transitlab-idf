import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {reviewCosts,breakdown,contextReferences} from './research-beta-costs.mjs';
import {metroInputs} from '../assets/beta-calibration.js';
import {metroFit,fitMetro} from '../assets/beta-metro.js';
import {carbonInventory} from '../assets/beta-socioeco.js';
const read=f=>JSON.parse(readFileSync(new URL('../'+f,import.meta.url)));
const report=name=>read('docs/validation-'+name+'.json');
for(const kind of ['metro','tram','suburban','balance','costs']){
  test('Reproduction complète du contrôle · '+kind,()=>{
    const script=fileURLToPath(new URL('./research-beta-'+kind+'.mjs',import.meta.url));
    const data=JSON.parse(execFileSync(process.execPath,['--no-warnings',script,'--json','--final'],{maxBuffer:4000000}));
    const saved=report(kind);
    assert.deepEqual(Object.keys(data),Object.keys(saved));
    for(const k of Object.keys(saved))assert.deepEqual(data[k],saved[k],kind+' · '+k);
  });
}
test('Métro · la ligne écartée ne détermine ni la prévision ni le réglage de sa bande',()=>{
  const results=report('metro').results;
  for(const radius of [500,800,1000]){
    const rows=metroInputs(radius),full=metroFit(radius),study=results[radius];
    assert.equal(rows.length,8);
    assert.equal(full.folds.length,6);
    assert.equal(full.model,study.training.winner);
    assert.equal(study.control.after.n,3);
    assert.equal(study.control.refused,1);
    assert.equal(study.control.after.lines,2);
    assert.deepEqual(study.final.filter(r=>r.reason).map(r=>r.key),['M3-1971']);
    for(const fold of full.folds){
      const sample=rows.filter(r=>r.group!==fold.group);
      const frozen=fitMetro(sample);
      for(const row of rows.filter(r=>r.group===fold.group)){
        const blind={...row,target:NaN};
        assert.equal(fold.predict(blind),frozen.predict(blind));
        const first=frozen.estimate(row,{low:0,high:0});
        assert.deepEqual(first,frozen.estimate(blind,{low:0,high:0}));
      }
    }
    for(const item of [...study.final,...study.diagnostic]){
      if(item.reason){assert.equal(item.after,null);continue;}
      assert.ok(item.after.low<=item.before.low&&item.after.high>=item.before.high);
      assert.ok(item.after.low<=item.after.mid&&item.after.high>=item.after.mid);
    }
  }
  assert.equal(results[800].training.winner,'v8');
  assert.equal(results[800].control.after.covered,1);
});
test('Travaux · périmètres et tarifs séparés, postes inconnus non imputés',()=>{
  const {records,breakdown:items,scope}=reviewCosts();
  assert.equal(records.length,18);
  for(const r of records)assert.deepEqual(r.before,r.after,r.key);
  assert.throws(()=>breakdown({key:'test',infrastructure:5,items:{a:4,b:2}}));
  assert.equal(items.find(i=>i.key==='M12').price2025.rollingStock,null);
  assert.equal(items.find(i=>i.key==='M8').price2025.rollingStock,0);
  assert.equal(scope.find(r=>r.key==='T5').amount,184.8);
  assert.equal(records.find(r=>r.key==='T2Nord').after.inside,false);
});
test('Références de contexte · converties, hors réglage et hors statistiques',()=>{
  const refs=contextReferences();
  assert.equal(refs.length,2);
  for(const r of refs)assert.equal(r.role,'context',r.key);
  const t10=refs.find(r=>r.key==='T10Clamart');
  assert.equal(t10.category,'operation-complete');
  assert.ok(Math.abs(t10.infrastructure2025-732.25)<0.01);
  const m18=refs.find(r=>r.key==='M18AerienSectionCourante');
  assert.equal(m18.category,'section-courante');
  assert.equal(m18.infrastructure2025,null);
  assert.ok(m18.rangePerKm2025[0]>60&&m18.rangePerKm2025[0]<62);
  assert.ok(m18.rangePerKm2025[1]>72&&m18.rangePerKm2025[1]<74);
  // Les 18 opérations de contrôle restent inchangées.
  assert.equal(reviewCosts().records.length,18);
});
test('Le délai de compensation du chantier est indépendant du nombre de voyageurs et du prix de la tonne',()=>{
  const cfg={constructionTonnes:1000,netVehicleKm:1000000,carCo2:159,serviceTonnes:49,maintenanceTonnes:10,
    endTonnes:1000,horizon:12,carbonPrice:263};
  const a=carbonInventory(cfg),b=carbonInventory({...cfg,carbonPrice:0,trafficOverride:0});
  assert.equal(a.carbonPayback,10);
  assert.equal(a.horizonTonnes,-800);
  assert.equal(b.carbonPayback,10);
  assert.equal(b.horizonTonnes,-800);
  assert.equal(carbonInventory({...cfg,netVehicleKm:null}).carbonPayback,null);
  assert.equal(carbonInventory({...cfg,serviceTonnes:180}).carbonPayback,null);
});

test('Bilan · comparaison avec le fichier original de la bêta 8, y compris les refus',()=>{
  const text=readFileSync(new URL('./fixtures/beta-socioeco-v8.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n');
  const hash=createHash('sha1').update('blob '+Buffer.byteLength(text)+'\0').update(text).digest('hex');
  assert.equal(hash,'bb2c23cec7c40be188f998b44fc10159071b3472');
  const {before,after}=report('balance').sensitivity[0];
  assert.equal(before.tri,null);
  assert.ok(before.carbonPayback>30);
  assert.equal(after.carbonPayback,null);
  assert.ok(Number.isFinite(after.tri));
});
