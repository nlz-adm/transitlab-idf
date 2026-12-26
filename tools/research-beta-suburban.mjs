// Protocole figé dans docs/VALIDATION_SUBURBAIN.md.
// Aucune prédiction prospective. Les offres de 2027 ne participent pas au classement.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {catchment,indexIris,employmentLookup} from '../assets/beta-study.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
export const sources=JSON.parse(read('tools/fixtures/suburban-2025.json').toString().replace(/^\uFEFF/,''));
const reserved=new Set(['RER D','TRAIN J','TRAIN N']);
const variants={
  constant:[], p500:['p500'], p800:['p800'], p1500:['p1500'], p3000:['p3000'], feeder:['feeder'],
  housingJobs:['p800','ring','jobs'],
  rail:['p800','ring','jobs','peak'],
  railBus:['p800','ring','jobs','peak','bus']
};
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
const median=a=>{
  const b=[...a].sort((x,y)=>x-y);
  return (b[Math.floor(b.length/2)]+b[Math.floor((b.length-1)/2)])/2;
};
const lines=items=>Array.from(new Set(items.map(r=>r.line))).sort();
const inner=(x,y)=>x.reduce((s,n,i)=>s+n*y[i],0);

export function featuresForStudy(){
  const features=['75','77','78','91','92','93','94','95'].flatMap(n=>
    JSON.parse(gunzipSync(read('assets/population-iris/'+n+'.geojson.gz'))).features);
  const communes=JSON.parse(gunzipSync(Buffer.from(read('assets/etudes/communes.txt').toString(),'base64')));
  const lookup=indexIris(features),jobs=employmentLookup(features,lookup,communes);
  const accepted=[],excluded=[];
  for(const item of sources.records){
    const row={...item};
    let reason;
    for(const radius of [800,500,1500,3000]){
      const r=catchment([item],[],radius,lookup);
      if(r.unlocated){reason='missingIRIS';break}
      if(!(r.coverage>=.95)){reason='incompletePopulation';break}
      row['p'+radius]=r.total;
    }
    if(!reason){
      const work=catchment([item],[],800,jobs);
      if(!(work.coverage>=.95))reason='incompleteJobs';
      row.jobs=work.total;
    }
    if(reason)excluded.push({zone:item.zone,line:item.line,reason});
    else{
      row.ring=Math.max(0,row.p3000-row.p800);
      row.feeder=row.p800+.25*row.ring;
      accepted.push(row);
    }
  }
  return {accepted,excluded};
}

// Équations normales, diagonale régularisée. Toutes les statistiques sont ajustées dans le pli.
function solve(matrix){
  for(let i=0;i<matrix.length;i++){
    const pivot=matrix[i][i];
    assert.ok(pivot>1e-10);
    matrix[i]=matrix[i].map(v=>v/pivot);
    for(let j=0;j<matrix.length;j++){
      if(j===i)continue;
      const m=matrix[j][i];
      matrix[j]=matrix[j].map((v,k)=>v-m*matrix[i][k]);
    }
  }
  return matrix.map(r=>r.at(-1));
}
function fit(train,model){
  assert.ok(train.length);
  const cols=variants[model];
  if(!cols.length){
    const value=median(train.map(r=>r.target));
    return ()=>value;
  }
  if(cols.length===1){
    const key=cols[0],ratios=train.filter(r=>r[key]>0).map(r=>r.target/r[key]);
    assert.ok(ratios.length);
    const factor=median(ratios);
    return r=>r[key]*factor;
  }
  const moments=cols.map(key=>{
    const values=train.map(r=>Math.log1p(r[key])),center=mean(values);
    const sd=Math.sqrt(mean(values.map(v=>(v-center)**2)))||1;
    return row=>(Math.log1p(row[key])-center)/sd;
  });
  const transform=r=>moments.map(f=>f(r));
  const x=train.map(transform),y=train.map(r=>Math.log1p(r.target)),intercept=mean(y);
  const matrix=cols.map((_,j)=>[
    ...cols.map((_,k)=>x.reduce((s,r)=>s+r[j]*r[k],Number(j===k))),
    x.reduce((s,r,i)=>s+r[j]*(y[i]-intercept),0)
  ]);
  const coefficients=solve(matrix);
  return r=>Math.max(0,Math.expm1(intercept+inner(coefficients,transform(r))));
}
function predict(train,test,model){
  const outside=new Set(lines(test));
  assert.ok(train.every(r=>!outside.has(r.line)&&!reserved.has(r.line)));
  const f=fit(train,model);
  return test.map(r=>({...r,predicted:f(r)}));
}
function summarize(rows,width=null){
  if(!rows.length)return null;
  const errors=rows.map(r=>r.predicted-r.target);
  const abs=errors.map(Math.abs),relative=abs.map((v,i)=>100*v/rows[i].target);
  const covered=width===null?null:abs.filter(n=>n<=width).length;
  return {projects:0,stations:rows.length,lines:lines(rows).length,
    mae:mean(abs),mdapePct:median(relative),bias:mean(errors),
    minError:Math.min(...errors),maxError:Math.max(...errors),maxAbs:Math.max(...abs),maxAPE:Math.max(...relative),
    width,covered,coveragePct:covered===null?null:100*covered/rows.length};
}
export function select(train){
  assert.ok(train.every(r=>!reserved.has(r.line)));
  const groups=lines(train);
  assert.ok(groups.length>=2);
  const development={};
  let winner;
  for(const model in variants){
    const folds=groups.map(line=>predict(train.filter(r=>r.line!==line),train.filter(r=>r.line===line),model));
    const oof=folds.flat();
    const macro=mean(folds.map(rows=>summarize(rows).mae));
    const distances=oof.map(r=>Math.abs(r.predicted-r.target)).sort((a,b)=>a-b);
    const width=distances[Math.ceil(.9*distances.length)-1];
    const eligible=!['rail','railBus'].includes(model);
    development[model]={...summarize(oof),macro,width,eligible};
    if(eligible&&(!winner||macro<development[winner].macro))winner=model;
  }
  return {winner,groups,development};
}
export function experiment(accepted,final=false){
  const data={};
  for(const mode of ['RER','TRAIN']){
    const records=accepted.filter(r=>r.line.startsWith(mode+' '));
    const train=records.filter(r=>!reserved.has(r.line));
    const protocol=select(train);
    data[mode]=protocol;
    if(!final)continue;
    assert.equal(protocol.winner,mode==='RER'?'p800':'p1500','Protocole modifié depuis la sélection initiale');
    const test=records.filter(r=>reserved.has(r.line));
    const result={};
    for(const model in variants){
      const rows=predict(train,test,model);
      const width=protocol.development[model].width;
      const next=rows.filter(r=>r.target26>0).map(r=>({...r,target:r.target26}));
      result[model]={...summarize(rows,width),semester:summarize(next,width),
        byLine:Object.fromEntries(lines(test).map(line=>[line,summarize(rows.filter(r=>r.line===line),width)]))};
      if(model===protocol.winner){
        result[model].details=rows.map(r=>({line:r.line,name:r.name,zone:r.zone,target:r.target,target26:r.target26,
          predicted:r.predicted,low:Math.max(0,r.predicted-width),high:r.predicted+width,
          error:r.predicted-r.target,relativePct:100*(r.predicted/r.target-1)}));
      }
    }
    protocol.control=result;
  }
  return data;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {accepted,excluded}=featuresForStudy();
  const data=experiment(accepted,process.argv.includes('--final'));
  const scope={zones:sources.zones,rejected:sources.rejected,excluded,accepted:accepted.length,
    zeroDepartures:accepted.filter(r=>!r.peak).length};
  console.log(JSON.stringify({scope,data},(_,v)=>typeof v==='number'?+v.toFixed(5):v,2));
}
