import {joinTargets,develop,evaluate,predict,mean,round,unique,percentile} from './models.mjs';

export function validate(data,dev,control,cfg,lock){
  const train=joinTargets(data,dev,cfg);
  const design=develop(train,cfg);
  if(design.design!==lock.design||design.winner!==lock.winner||
     Math.abs(design.result[design.winner].macro-lock.result[lock.winner].macro)>1e-5)
    throw Error('Développement différent du protocole figé');
  const held=joinTargets(data,control,cfg,true);
  const results=evaluate(held,lock,cfg);
  const a=predict(held,lock.result.v9.trained);
  const b=predict(held,lock.result[lock.winner].trained);
  const changes=a.map((r,i)=>({...r,d:Math.abs(b[i].pred-r.target)-Math.abs(r.pred-r.target)}));
  // Les paires d’une origine restent ensemble. Sensibilité au choix des origines, pas aux millésimes.
  const groups=cfg.holdout.map(g=>{
    const same=changes.filter(r=>r.group===g);
    return unique(same.map(r=>r.a)).map(zone=>{
      const values=same.filter(r=>r.a===zone).map(r=>r.d);
      return [values.reduce((s,n)=>s+n,0),values.length];
    });
  });
  let seed=20270105;
  function bootstrap(){
    let total=0,n=0;
    for(const origins of groups)for(let i=0;i<origins.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const [x,m]=origins[Math.floor(origins.length*seed/4294967296)];
      total+=x;n+=m;
    }
    return total/n;
  }
  const distribution=Array.from({length:2000},bootstrap);
  results.delta={mae:round(mean(changes.map(r=>r.d))),
    p025:round(percentile(distribution,.025)),p975:round(percentile(distribution,.975)),
    improved:changes.filter(r=>r.d<0).length};
  results.extreme=[...b].sort((a,b)=>Math.abs(b.pred-b.target)-Math.abs(a.pred-a.target)).slice(0,5)
    .map(r=>({key:r.key,pred:round(r.pred),target:round(r.target)}));
  return results;
}
