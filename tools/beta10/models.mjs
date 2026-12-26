// Les paramètres sont ajustés sur les origines de développement, jamais sur celles réservées.
import {createHash} from 'node:crypto';
export const sum=xs=>xs.reduce((s,v)=>s+v,0);
export const mean=xs=>xs.length?sum(xs)/xs.length:null;
export const sorted=xs=>[...xs].sort((a,b)=>a-b);
export function median(xs){
  const a=sorted(xs),n=a.length;
  return n?(a[(n-1)>>1]+a[n>>1])/2:null;
}
export function percentile(xs,q){
  if(!(q>0&&q<=1)||!xs.length)throw Error('Quantile non défini');
  return sorted(xs)[Math.ceil(q*xs.length)-1];
}
export const round=(n,p=5)=>n==null?null:Number(n.toFixed(p));
export const unique=xs=>[...new Set(xs)].sort();
export const signature=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function stats(rows,band=null,ceiling=Infinity){
  const e=rows.map(r=>r.pred-r.target);
  if(!e.length)return {n:0,mae:null,mdape:null,bias:null,min:null,max:null,coverage:null};
  if(e.some(v=>!Number.isFinite(v)))throw Error('Erreur non finie');
  const abs=e.map(Math.abs),ape=rows.flatMap((r,i)=>r.target>0?[100*abs[i]/r.target]:[]);
  const width=band===null?null:rows.map(r=>Math.min(ceiling,r.pred+band)-Math.max(0,r.pred-band));
  const covered=band===null?null:abs.filter(v=>v<=band).length;
  return {n:e.length,mae:round(mean(abs)),mdape:round(median(ape)),relativeN:ape.length,
    bias:round(mean(e)),min:round(sorted(e)[0]),max:round(sorted(e).at(-1)),covered,
    coverage:band===null?null:round(100*covered/e.length),band:round(band),meanWidth:width?round(mean(width)):null};
}
export function joinTargets(data,observed,cfg,final=false){
  if(observed.kind!=='observed'||observed.origin!=='INSEE-RP2023-MOBPRO'||
     observed.fields.join()!=='records,weighted,still,walk,bike,motorbike,car,transit')
    throw Error('Seul le comptage externe documenté peut servir de cible');
  const rows=[];
  for(const p of data.pairs){
    const {a,b,base,rail,all,distance}=p;
    const group=a.slice(0,2);
    if(cfg.holdout.includes(group)!==final)continue;
    const key=a+'>'+b;
    const target=observed.rows[key];
    if(!target||base==null||rail?.length!==3||all?.length!==3)continue;
    if(target[0]<cfg.minRecords||target[1]<cfg.minWorkers||Math.abs(target[1]-p.workers)>Math.max(.11,.0011*p.workers)||
       target.slice(2).some(x=>!Number.isFinite(x)||x<0||x>1)||Math.abs(sum(target.slice(2))-1)>1e-5)
      throw Error('Cible ou appariement invalide');
    const plain=[distance/1000,data.zones[a].density,data.zones[b].density];
    if(plain.some(x=>x==null||!Number.isFinite(x)||x<0))throw Error('Contexte non mesurable');
    const geo=plain.map(Math.log1p),withTime=t=>[...geo,Math.log1p(t/60)];
    const time=median(all.map(v=>v[1])),railTime=median(rail.map(v=>v[1]));
    rows.push({key,a,b,group,target:target[7]*100,modes:target.slice(2),weight:target[1],
      x:{mean:[],geo,v9:withTime(base),rail:withTime(railTime),all:withTime(time),
        changes:[...withTime(time),mean(all.map(v=>v[6])),mean(all.map(v=>+(v[7]===3)))]}});
  }
  if(unique(rows.map(r=>r.key)).length!==rows.length)throw Error('OD dupliquée');
  return rows;
}
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const sigmoid=z=>1/(1+Math.exp(-z));
function solve(a){
  // Matrice régularisée symétrique définie positive, pivot de Gauss sans inversion.
  for(let i=0;i<a.length;i++){
    const d=a[i][i];
    if(!(d>1e-12))throw Error('Ajustement singulier');
    a[i]=a[i].map(v=>v/d);
    for(let j=0;j<a.length;j++)if(j!==i){
      const k=a[j][i];
      a[j]=a[j].map((v,h)=>v-k*a[i][h]);
    }
  }
  return a.map(row=>row.at(-1));
}
function scale(x,{centre,sd}){
  return [1,...x.map((v,j)=>(v-centre[j])/sd[j])];
}
export const models=['mean','geo','v9','rail','all','changes'];
export function fit(rows,model,cfg){
  if(!rows.length||rows.some(r=>cfg.holdout.includes(r.a.slice(0,2))||r.group!==r.a.slice(0,2)))
    throw Error('Origine réservée ou mal identifiée');
  const cols=rows[0].x[model].map((_,i)=>rows.map(r=>r.x[model][i]));
  const centre=cols.map(mean),sd=cols.map((c,i)=>Math.sqrt(mean(c.map(v=>(v-centre[i])**2)))||1);
  const x=rows.map(r=>scale(r.x[model],{centre,sd})),y=rows.map(r=>r.target/100);
  if(!(cfg.ridge>0)||y.some(n=>!Number.isFinite(n)||n<0||n>1))throw Error('Hypothèses invalides');
  const beta=new Array(x[0].length).fill(0);
  for(let iter=0;iter<50;iter++){
    const a=beta.map((v,j)=>[...beta.map((_,k)=>j&&j===k?cfg.ridge:0),j?-v*cfg.ridge:0]);
    for(let i=0;i<x.length;i++){
      const p=sigmoid(dot(beta,x[i])),w=p*(1-p)/x.length,e=(y[i]-p)/x.length;
      for(let j=0;j<beta.length;j++){
        for(let k=0;k<beta.length;k++)a[j][k]+=x[i][j]*x[i][k]*w;
        a[j][beta.length]+=x[i][j]*e;
      }
    }
    const delta=solve(a);
    for(let j=0;j<beta.length;j++)beta[j]+=delta[j];
    if(Math.max(...delta.map(Math.abs))<1e-10)return {model,centre,sd,beta};
  }
  throw Error('Non-convergence');
}
export function predict(rows,trained){
  return rows.map(({key,target,a,group,x})=>({key,target,a,group,
    pred:100*sigmoid(dot(trained.beta,scale(x[trained.model],trained)))}));
}
export function develop(rows,cfg){
  const groups=unique(rows.map(r=>r.group));
  if(groups.length<2)throw Error('Groupes insuffisants');
  const result={};
  let best=Infinity,winner;
  for(const model of models){
    const folds=groups.map(g=>predict(rows.filter(r=>r.group===g),fit(rows.filter(r=>r.group!==g),model,cfg)));
    const oof=folds.flat(),errors=oof.map(r=>Math.abs(r.pred-r.target));
    const macro=mean(folds.map(block=>mean(block.map(r=>Math.abs(r.pred-r.target)))));
    const band=percentile(errors,cfg.sensitivityQuantile);
    const trained=fit(rows,model,cfg);
    result[model]={macro:round(macro),byOrigin:Object.fromEntries(groups.map((g,i)=>[g,stats(folds[i])])),
      ...stats(oof),trained};
    result[model].band=band;
    if(macro<best){best=macro;winner=model;}
  }
  return {n:rows.length,groups,winner,result,design:signature(rows)};
}
export function evaluate(rows,protocol,cfg){
  if(!rows.length||rows.some(r=>!cfg.holdout.includes(r.a.slice(0,2))||r.group!==r.a.slice(0,2)))
    throw Error('Partition finale incohérente');
  const result={};
  for(const model of models){
    const {trained,band}=protocol.result[model];
    const predictions=predict(rows,trained);
    result[model]={...stats(predictions,band,100),
      byOrigin:Object.fromEntries(cfg.holdout.map(g=>[g,stats(predictions.filter(r=>r.group===g),band,100)]))};
  }
  const modes=['still','walk','bike','motorbike','car','transit'];
  const modalMeans=Object.fromEntries(modes.map((k,i)=>[k,round(mean(rows.map(r=>100*r.modes[i])))]));
  return {origins:unique(rows.map(r=>r.a)).length,pairs:rows.length,modalMeans,result};
}
