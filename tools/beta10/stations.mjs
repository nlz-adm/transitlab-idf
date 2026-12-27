// Les comptages IDFM sont externes à l’affectation des actifs sur les horaires.
import {median,round,unique,stats,percentile} from './models.mjs';
import {featuresForStudy} from '../research-beta-suburban.mjs';

export function stationReview(market,profile){
  const {accepted}=featuresForStudy();
  const report={};
  for(const [mode,config] of Object.entries(profile.stationStudy)){
    const {held,baseline}=config;
    const rows=accepted.filter(r=>r.line.startsWith(mode+' ')).map(r=>{
      const assigned=market[profile.stopPrefix+r.area];
      return {line:r.line,station:r.name,actual:r.target,v9:r[baseline],
        rail:assigned?.rail,all:assigned?.all,direct:assigned?.direct,feeder:assigned?.feeder};
    });
    const training=rows.filter(r=>!held.includes(r.line)),test=rows.filter(r=>held.includes(r.line));
    const fit=(data,feature)=>{
      if(data.some(r=>held.includes(r.line)))throw Error('Ligne réservée');
      const usable=data.filter(r=>r[feature]>0);
      if(!usable.length)throw Error('Aucun indicateur exploitable');
      return {factor:median(usable.map(r=>r.actual/r[feature])),usable:usable.length};
    };
    const predictions=(train,targets,field)=>{
      const {factor}=fit(train,field);
      return targets.filter(r=>r[field]>0).map(r=>({name:r.station,line:r.line,
        pred:r[field]*factor,target:r.actual,feeder:r.feeder||0}));
    };
    function score(field){
      const oof=unique(training.map(r=>r.line)).flatMap(l=>predictions(
        training.filter(r=>r.line!==l),training.filter(r=>r.line===l),field));
      const band=percentile(oof.map(r=>Math.abs(r.pred-r.target)),profile.sensitivityQuantile);
      return {training:fit(training,field),oof:stats(oof),band};
    }
    const fixed=score('v9');
    const initial=stats(predictions(training,test,'v9'),fixed.band);
    const controls={};
    for(const field of ['rail','direct','all']){
      const {training:fitDetails,oof,band}=score(field);
      const subset=test.filter(r=>r[field]>0&&r.v9>0);
      const before=predictions(training,subset,'v9'),after=predictions(training,subset,field);
      controls[field]={fit:{factor:round(fitDetails.factor),n:fitDetails.usable},oof,
        before:stats(before,fixed.band),after:stats(after,band),
        excluded:test.filter(r=>!subset.includes(r)).map(r=>r.station)};
      if(field==='all')controls[field].rows=after.map((r,i)=>({
        ...r,pred:round(r.pred),base:round(before[i].pred),error:round(r.pred-r.target)}));
    }
    report[mode]={training:training.length,held,stations:test.length,projects:0,initial,controls};
  }
  return report;
}
