// Analyse reproductible de périmètres, M€ de décembre 2025, hors acquisition des rames.
// Les témoins ne modifient jamais les tarifs ni les marges. Voir docs/VALIDATION_COUTS.md.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {budget,assumptions} from '../assets/beta-scenarios.js';

const input=JSON.parse(readFileSync(new URL('./fixtures/costs-beta.json',import.meta.url)));
const {priceIndex}=input;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const round=x=>Number(x.toFixed(5));
const median=xs=>{
  const a=xs.slice().sort((x,y)=>x-y);
  return (a[(a.length-1)>>1]+a[a.length>>1])/2;
};

// Tarifs et bornes de sensibilité effectives de fc214b4, indépendants du module courant.
const frozen={
  'Metro.tunnel':[175,75,0.5094258900114161,1.35],
  'Metro.air':[85,32,.65,1.35],
  'RER.tunnel':[210,105,.65,1.35],
  'Tramway.surface':[32,4,.65,1.591312785028019]
};
function project(r,after) {
  const parts=r.segments||[[r.type,r.km,r.stops]];
  const amounts=parts.map(([type,km,stops])=>{
    if(after)return budget(km*1000,stops,type,assumptions(r.mode));
    const [a,b,min,max]=frozen[r.mode+'.'+type];
    const mid=a*km+b*stops;
    return {mid,low:mid*min,high:mid*max};
  });
  return Object.fromEntries(['mid','low','high'].map(k=>[k,sum(amounts.map(a=>a[k]))]));
}

function discrepancy(estimate,target) {
  const e=estimate.mid-target;
  return {prediction:round(estimate.mid),error:round(e),absolute:round(Math.abs(e)),
    relativePct:round(100*e/target),low:round(estimate.low),high:round(estimate.high),
    inside:estimate.low<=target+1e-8 && target<=estimate.high+1e-8};
}

function row(projectData,amount=projectData.infrastructure){
  const r=projectData,ratio=priceIndex.tp*priceIndex.bridge/r.tp;
  const target=amount*ratio;
  return {key:r.key,type:r.type,mode:r.mode,role:r.role,period:r.period,
    amount,ratio:round(ratio),target:round(target),
    before:discrepancy(project(r,false),target),after:discrepancy(project(r,true),target)};
}

// Les arrondis de publication des lots ne sont jamais interprétés comme des dépenses négatives.
export function breakdown(r){
  const unassigned=r.infrastructure-sum(Object.values(r.items));
  if(unassigned<-.11)throw Error('Postes se chevauchant ou montant incohérent · '+r.key);
  const k=priceIndex.tp*priceIndex.bridge/r.tp;
  const convert=values=>Object.fromEntries(Object.entries(values).map(([field,x])=>[field,x===null?null:round(x*k)]));
  const price2025={knownItems:convert(r.items),unassigned:round(Math.max(0,unassigned)*k),
    rollingStock:r.rollingStock===null?null:round(k*r.rollingStock),excluded:convert(r.outsideScope||{})};
  return {key:r.key,price2025,unassigned:round(Math.max(0,unassigned)),
    excessRounding:round(Math.max(0,-unassigned)),rollingStock:r.rollingStock,
    knownItems:r.items,excluded:r.outsideScope||{}};
}

function stats(rows,field){
  const series=rows.map(r=>r[field]);
  if(!series.length)return {n:0,mae:null,mdapePct:null,bias:null,coveragePct:null};
  const mean=f=>round(sum(series.map(f))/series.length);
  const errors=series.map(x=>x.error),rel=series.map(x=>x.relativePct);
  return {n:rows.length,mae:mean(x=>x.absolute),mdapePct:round(median(rel.map(Math.abs))),
    bias:mean(x=>x.error),meanBiasPct:mean(x=>x.relativePct),mapePct:mean(x=>Math.abs(x.relativePct)),
    minError:Math.min(...errors),maxError:Math.max(...errors),
    minRelativePct:Math.min(...rel),maxRelativePct:Math.max(...rel),
    maxAbsolute:Math.max(...errors.map(Math.abs)),covered:series.filter(x=>x.inside).length,
    coveragePct:mean(x=>x.inside?100:0)};
}

export function reviewCosts(){
  const records=input.projects.map(r=>row(r));
  const groups=[];
  for(const {mode,type,role} of records) {
    if(groups.some(g=>g.mode===mode&&g.type===type&&g.role===role))continue;
    const cases=records.filter(r=>r.mode===mode&&r.type===type&&r.role===role);
    groups.push({mode,type,role,keys:cases.map(c=>c.key),before:stats(cases,'before'),after:stats(cases,'after')});
  }
  const pick=key=>input.projects.find(r=>r.key===key);
  // Même barème, cible alternative uniquement, jamais un ajustement sur un témoin.
  const scope=[
    ['T5',pick('T5').items.transport,'Sans amélioration urbaine non nécessaire au transport'],
    ['T3Sud',pick('T3Sud').infrastructure+pick('T3Sud').outsideScope.urbanEnhancement,'Avec requalification'],
    ['M13',pick('M13').infrastructure+pick('M13').outsideScope.Ouragan,'Avec système Ouragan'],
    ['M8',109.7,'Total officiel avec foncier et redressement'],
    ['EOLE',pick('EOLE').infrastructure-pick('EOLE').items.land,'Hors terrains et indemnités'],
    ['T2Nord',pick('T2Nord').infrastructure-pick('T2Nord').items.landRATP-pick('T2Nord').items.landCD92,'Sans les deux postes fonciers isolés']
  ].map(([key,amount,label])=>({label,...row(pick(key),round(amount))}));
  return {baseline:input.base,period:priceIndex.period,unit:'M€',records,groups,scope,
    breakdown:input.projects.map(breakdown)};
}

// Références de contexte : converties en euros de décembre 2025, jamais utilisées
// pour régler un barème ni incluses dans les statistiques de contrôle ci-dessus.
export function contextReferences(){
  return (input.contextReferences||[]).map(r=>{
    const ratio=priceIndex.tp*priceIndex.bridge/r.tp;
    return {key:r.key,role:r.role,mode:r.mode,type:r.type,stage:r.stage,category:r.category,
      km:r.km,stops:r.stops,period:r.period,source:input.sources[r.source],
      infrastructure2025:r.infrastructure===null?null:round(r.infrastructure*ratio),
      rollingStock2025:r.rollingStock===null?null:round(r.rollingStock*ratio),
      rangePerKm2025:r.rangePerKm?r.rangePerKm.map(x=>round(x*ratio)):null};
  });
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const report=reviewCosts();
  if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2));
  else{
    console.table(report.records.map(({key,role,type,target,after})=>({key,role,type,target,...after})));
    console.table(report.groups.map(({keys,after})=>({projects:keys.join(' + '),...after})));
    console.table(report.scope.map(({key,label,target,after})=>({key,label,target,...after})));
  }
}
