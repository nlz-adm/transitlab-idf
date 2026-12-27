// Compacter uniquement les agrégats utilisés dans le rapport. Pas de table IRIS × IRIS.
import {read,write} from '../beta10/io.mjs';
import {plan,variants,compareFrozen} from './routes.mjs';
import {archive,original,prior,source,refs} from './basins.mjs';
import {signature,round,sum} from '../beta10/models.mjs';
import os from 'node:os';

const dir=process.argv[2];
if(!dir)throw Error('Indiquer le répertoire de calcul de la bêta 10');
const get=k=>read(dir,'b11-'+k+'.json');
const anomalies=get('profiles'),reserve=get('reserve');
const historical=prior.filter(p=>[...archive.diagnostic,...archive.final].some(t=>t.key===p.key&&t.after));
if(historical.length!==8)throw Error('Périmètre historique modifié');
const focus=historical.filter(h=>anomalies[h.key]);
if(focus.length!==4)throw Error('Contrôle des motifs incomplet');
function summary(d,stops){
  const flows={};
  let first=0,last=0,busIn=0,change=0;
  for(const s of stops)for(const id of s.platforms){
    const row=d.details[id];
    if(!row)continue;
    first+=row.first;last+=row.last;busIn+=row.busIn;change+=row.change;
    for(const [key,n] of Object.entries(row.flows))flows[key]=(flows[key]||0)+n;
  }
  const total=first+last,sorted=Object.values(flows).sort((a,b)=>b-a);
  if(Math.abs(sum(sorted)-total)>1e-4)throw Error('Répartition incohérente');
  return {first:round(first),last:round(last),busIn:round(busIn),change:round(change),od:sorted.length,
    peak:total?round(100*sorted[0]/total):null,top5:total?round(100*sum(sorted.slice(0,5))/total):null};
}
const keys=source.refs.flatMap(r=>r.platforms);
const compact={},measurements={cpu:os.cpus()[0].model.trim(),node:process.version,platform:process.platform};
let support,baseMass;
for(const name of variants){
  const d=get(name);
  if(d.kind!=='simulated'||d.variant!==name)throw Error(name);
  if(name==='centre'||name==='noBus')compareFrozen(d.market,name==='centre'?'all':'rail');
  support??=d.support;
  baseMass??=d.mass.total;
  if(signature(d.support)!==signature(support)||
    (!['local','school'].includes(name)&&Math.abs(baseMass-d.mass.total)>.0001))throw Error('Base de comparaison modifiée');
  const ids=['local','split','noChange','noBus','school'].includes(name)?focus.flatMap(p=>refs(p).flatMap(r=>r.platforms)):keys;
  compact[name]={mass:d.mass,market:Object.fromEntries(ids.filter(id=>d.market[id]>0).map(id=>[id,d.market[id]]))};
  if(['centre','both'].includes(name))compact[name].structure=Object.fromEntries(focus.map(p=>[p.key,summary(d,refs(p))]));
  measurements[name]=d.cost;
}
for(const k of ['origin','destination','both']){
  if(measurements[k].queries<measurements.centre.queries)throw Error('Raccordements incomplets '+k);
}
for(const model of ['residents','v8','v9'])measurements[model]=get('bench-'+model);
for(const row of original)if(plan.unseen.includes(row.source)||plan.additional.includes(row.source))throw Error('Mauvais groupe');
const data={reference:plan.ref,kind:'simulated',support,compact,profiles:anomalies,reserve};
write(dir,'b11-evidence.json',data);
write(dir,'b11-costs.json',measurements);
console.log('Empreinte des données',signature(data));
