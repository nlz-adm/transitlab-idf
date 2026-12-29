// Sélection strictement limitée aux opérations de développement décrites dans le protocole.
import {metroInputs,trafficFit,trafficSupport,validations} from './beta-calibration.js?v=14';
const median=xs=>{
  const a=xs.slice().sort((x,y)=>x-y),n=a.length;
  if(!n)throw Error('Apprentissage vide');
  return (a[Math.floor(n/2)]+a[Math.floor((n-1)/2)])/2;
};
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
const groups=data=>[...new Set(data.map(r=>r.group))];
const without=(rows,g)=>rows.filter(r=>r.group!==g);
const potential=(r,j=1,w=.5)=>r.fresh+j*r.newJobs+w*(r.shared+j*r.oldJobs);
export const candidates=['v8','residents','stops','geometric','halfJobs','fullOverlap'];
export const names={v8:'Résidents et emplois',residents:'Résidents seuls',stops:'Médiane par arrêt',
  geometric:'Bassin et nombre d’arrêts',halfJobs:'Emplois à demi-poids',fullOverlap:'Bassin sans décote de recouvrement'};

export function train(rows,model) {
  if(model==='geometric'){
    const a=train(rows,'v8'),b=train(rows,'stops');
    return (r,w)=>Math.sqrt(a(r,w)*b(r));
  }
  if(!candidates.includes(model))throw Error('Spécification inconnue');
  const index=(r,w)=>model==='stops'?r.count:potential(r,
    model==='residents'?0:model==='halfJobs'?0.5:1,model==='fullOverlap'?1:(w??.5));
  const scale=median(rows.map(r=>r.target/index(r)));
  if(!Number.isFinite(scale)||scale<=0)throw Error('Échelle non estimable');
  return (r,w)=>scale*index(r,w);
}
export function select(rows){
  const scores=candidates.map(model=>{
    const losses=groups(rows).map(g=>{
      const predict=train(without(rows,g),model);
      return mean(rows.filter(r=>r.group===g).map(r=>Math.abs(predict(r)-r.target)));
    });
    return {model,loss:mean(losses)};
  });
  const {model}=scores.reduce((a,b)=>a.loss<=b.loss?a:b);
  return {scores,model,predict:train(rows,model)};
}
// Une seule erreur maximale par ligne, même lorsqu'elle a plusieurs phases.
export function fitMetro(rows){
  const fitted=select(rows);
  const folds=groups(rows).map(g=>{
    const {model,predict}=select(without(rows,g));
    const held=rows.filter(t=>t.group===g);
    const factor=Math.max(...held.map(t=>Math.max(t.target/predict(t),predict(t)/t.target)));
    return {group:g,model,predict,factor};
  });
  return {...fitted,folds,estimate(r,old,weight,intensity=100){
    const mid=fitted.predict(r,weight)*intensity/100;
    const lows=[mid,old.low],highs=[mid,old.high];
    for(const fold of folds){
      const p=fold.predict(r,weight)*intensity/100;
      lows.push(p/fold.factor);
      highs.push(p*fold.factor);
    }
    return {mid,low:Math.min(...lows),high:Math.max(...highs),model:fitted.model};
  }};
}
const cache=new Map();
export function metroFit(radius){
  if(!cache.has(radius))cache.set(radius,fitMetro(metroInputs(radius)));
  return cache.get(radius);
}
export function estimateMetro(result,radius,cfg){
  const fit=trafficFit('Metro',radius,true);
  if(trafficSupport(result,fit))return null;
  const old=validations(result,fit,cfg);
  if(!old)return null;
  const r={count:result.stops.length,...result.trips,newJobs:result.employment.fresh,oldJobs:result.employment.shared};
  const trained=metroFit(radius);
  const out=trained.estimate(r,old,cfg.overlap/100,cfg.intensity);
  return [out.mid,out.low,out.high].every(v=>Number.isFinite(v)&&v>=0)?out:null;
}
