// Évaluation déterministe. Aucun ajustement sur les huit opérations ni sur les stations de contrôle.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {json} from '../beta10/review.mjs';
import {median,stats,signature,unique,round,sum,mean} from '../beta10/models.mjs';
import {plan} from './routes.mjs';
import {original,archive,prior,source,refs,basins,historicalPrediction,stationPrediction} from './basins.mjs';

export const models=['residents','v8','v9','centre','origin','destination','both'];
const geo=models.slice(3);
const frozen=json('../../docs/validation-mobilite.json').metro;
export function exposure(stations,market){
  const values=stations.map(s=>s?.platforms.reduce((n,id)=>n+(market[id]??0),0));
  return values.length&&values.every(x=>Number.isFinite(x)&&x>0)?sum(values):null;
}
function plus(a,b){
  const result={...a};
  for(const [id,n] of Object.entries(b))result[id]=(result[id]||0)+n;
  return result;
}
function scaleCentre(market){
  const train=original.map(r=>({line:r.source,x:exposure(refs(r),market),y:r.observed})).filter(r=>r.x>0);
  if(train.length!==frozen.training||train.some(r=>plan.unseen.includes(r.line)||plan.additional.includes(r.line)))
    throw Error('Développement différent de la référence');
  const ratio=median(train.map(r=>r.y/r.x));
  if(round(ratio)!==frozen.factor)throw Error('Échelle non conforme');
  return ratio;
}
function score(rows,key){
  const pairs=rows.map(({pred,target})=>({pred:pred[key].mid,target}));
  const covered=rows.filter(({pred,target})=>target>=pred[key].low&&target<=pred[key].high).length;
  return {...stats(pairs),covered,coverage:rows.length?100*covered/rows.length:null,
    meanWidth:mean(rows.map(({pred})=>pred[key].high-pred[key].low))};
}
export function comparison(rows,keys){
  const paired=rows.filter(r=>keys.every(k=>r.pred[k]));
  return {n:paired.length,keys:paired.map(r=>r.key),lines:unique(paired.map(r=>r.line)),
    results:Object.fromEntries(keys.map(k=>[k,score(paired,k)]))};
}
function group(rows){
  const added=rows.filter(r=>!r.pred.centre&&r.pred.both);
  const lost=rows.filter(r=>r.pred.centre&&!r.pred.both);
  const matched=rows.filter(r=>r.pred.centre&&r.pred.both);
  const changes=matched.map(r=>({name:r.name??r.key,
    reduction:Math.abs(r.pred.centre.mid-r.target)-Math.abs(r.pred.both.mid-r.target)}));
  const order=[...changes].sort((a,b)=>b.reduction-a.reduction);
  const stability={improved:changes.filter(x=>x.reduction>0).length,
    netReduction:sum(changes.map(r=>r.reduction)),largest:order.slice(0,2),
    medianReduction:median(changes.map(r=>r.reduction))};
  return {n:rows.length,stability,available:Object.fromEntries(models.map(k=>[k,rows.filter(r=>r.pred[k]).length])),
    common:comparison(rows,models),legacy:comparison(rows,models.slice(0,3)),
    paired:comparison(rows,['centre','both']),allGeo:comparison(rows,geo),
    acquired:comparison(added,['both']),lost:comparison(lost,['centre']),
    perLine:Object.fromEntries(unique(rows.map(r=>r.line)).map(line=>{
      const sample=rows.filter(r=>r.line===line);
      return [line,{n:sample.length,centre:sample.filter(r=>r.pred.centre).length,both:sample.filter(r=>r.pred.both).length,
        paired:comparison(sample,['centre','both'])}];
    }))};
}
const oldCodes=new Set([...original,...prior].flatMap(r=>r.ids).concat(source.controls.map(r=>r.code)));
export function guard(data){
  if(data.kind!=='simulated'||data.reference!==plan.ref||data.reserve.kind!=='observed'||
    data.reserve.source!=='IDFM-2025')throw Error('Provenance différente');
  const seen=new Set();
  for(const p of data.reserve.controls){
    if(oldCodes.has(p.code)||seen.has(p.code)||![...plan.unseen,...plan.additional].includes(p.line)||
      !Number.isInteger(p.days)||p.days<plan.minDays||!(p.target>0&&Number.isFinite(p.target))||
      !source.refs.some(r=>r.line===p.line&&r.zone===p.zone&&r.platforms.join()===p.platforms.join()))
      throw Error('Témoin non conforme '+p.code);
    seen.add(p.code);
  }
}
export function review(data){
  guard(data);
  const {compact,profiles}=data;
  const scale=scaleCentre(compact.centre.market),band=frozen.transfer.after.band;
  function assignment(stops,market){
    const value=exposure(stops,market);
    if(!value)return null;
    const mid=value*scale;
    return {mid,low:Math.max(0,mid-band),high:mid+band};
  }
  function evaluate(stops,base){
    const pred={...base};
    for(const k of geo)pred[k]=assignment(stops,compact[k].market);
    return pred;
  }
  const predict=basins(),rows=[],anomalies={};
  for(const x of [...archive.diagnostic,...archive.final]){
    if(!x.after)continue;
    const p=prior.find(r=>r.key===x.key),stops=refs(p);
    if(stops.length!==p.names.length||stops.some(r=>!r))throw Error('Géographie ambiguë '+x.key);
    const pred=evaluate(stops,historicalPrediction(predict,p));
    for(const [name,y] of [['v8',x.before],['v9',x.after]])for(const k of ['low','mid','high'])
      if(round(pred[name][k])!==y[k])throw Error('Référence modifiée '+x.key);
    const row={key:x.key,line:p.source,target:x.target,pred,set:'history'};
    rows.push(row);
    const t=profiles[x.key];
    if(!t)continue;
    if(t.week.median!==x.target||t.week.n!==x.days)throw Error('Jours différents');
    const market=k=>compact[k].market;
    const levels={...Object.fromEntries(models.map(k=>[k,pred[k]?.mid??null]))};
    for(const k of ['noBus','noChange','split'])levels[k]=assignment(stops,market(k))?.mid??null;
    levels.within=assignment(stops,plus(market('both'),market('local')))?.mid??null;
    levels.study=assignment(stops,plus(market('centre'),market('school')))?.mid??null;
    anomalies[x.key]={target:x.target,levels,centre:compact.centre.structure[x.key],both:compact.both.structure[x.key],
      weekend:t.end,weekendPct:100*t.end.median/t.week.median,
      stops:stops.map(r=>{
        const code=p.ids[p.names.indexOf(r.name)],hours=t.quarters[code];
        if(!hours||hours.length!==4)throw Error('Profil absent '+r.name);
        return {name:r.name,code,observed:t.stations[code],morning:mean(hours.map(a=>a[0])),evening:mean(hours.map(a=>a[1])),
          centre:exposure([r],market('centre')),both:exposure([r],market('both')),
          noBus:exposure([r],market('noBus')),noChange:exposure([r],market('noChange'))};
      })};
  }
  for(const p of [...source.controls,...data.reserve.controls]){
    const set=plan.unseen.includes(p.line)?'unseen':plan.additional.includes(p.line)?'additional':'previous';
    const pred=evaluate([p],stationPrediction(predict,p));
    rows.push({set,key:p.code,name:p.name,line:p.line,focus:p.focus,target:p.target,pred});
  }
  // Vérifier aussi les contrôles V10 réutilisés, y compris les refus.
  for(const [set,control] of [['history',frozen.transfer],['history',frozen.control],['previous',frozen.newStations]]){
    const lookup=r=>set==='history'?r.key:r.line+' · '+r.name;
    for(const x of control.details){
      const r=rows.find(p=>p.set===set&&lookup(p)===x.key);
      if(!r||r.target!==x.target||round(r.pred.centre?.mid)!==x.after||round(r.pred.v9?.mid)!==x.before)
        throw Error('Contrôle V10 non reproduit '+x.key);
    }
    for(const name of control.refused){
      const r=rows.find(p=>p.set===set&&lookup(p)===name);
      if(!r||r.pred.centre&&r.pred.v9)throw Error('Refus V10 non reproduit '+name);
    }
  }
  if(unique(rows.map(r=>r.key)).length!==rows.length)throw Error('Doublon');
  const cohorts=Object.fromEntries(['history','previous','unseen','additional'].map(k=>[k,group(rows.filter(r=>r.set===k))]));
  cohorts.inside=group(rows.filter(r=>r.set==='additional'&&r.focus.length));
  // Décomposition descriptive complémentaire. Aucun nouveau choix de paramètres.
  cohorts.outside=group(rows.filter(r=>r.set==='additional'&&!r.focus.length));
  const sensitivity=Object.fromEntries(Object.keys(Object.values(anomalies)[0].levels).map(k=>{
    const comparable=Object.values(anomalies).filter(r=>r.levels[k]!=null);
    return [k,stats(comparable.map(r=>({target:r.target,pred:r.levels[k]})))];
  }));
  const test=cohorts.unseen.paired;
  const report={reference:plan.ref,signature:signature(data),scale,band,
    sampleSufficient:test.n>=plan.minPairs&&test.lines.length>=plan.minLines,
    support:data.support,exclusions:data.reserve.reasons,totals:Object.fromEntries(
      Object.entries(compact).map(([k,r])=>[k,r.mass])),cohorts,anomalies,sensitivity,rows};
  return JSON.parse(JSON.stringify(report,(_,v)=>typeof v==='number'?round(v):v));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const file=process.argv[2]||new URL('./evidence.json',import.meta.url);
  console.log(JSON.stringify(review(JSON.parse(readFileSync(file))),null,2));
}
