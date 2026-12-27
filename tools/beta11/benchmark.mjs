// Coût du calcul des huit opérations, hors chargement des modules et hors routage régional.
import {basins,archive,prior,historicalPrediction} from './basins.mjs';
import {median,round} from '../beta10/models.mjs';
import {write} from '../beta10/io.mjs';
const [dir,model]=process.argv.slice(2);
if(!dir||!['residents','v8','v9'].includes(model))throw Error('Modèle inconnu');
const sample=prior.filter(p=>[...archive.diagnostic,...archive.final].some(t=>t.key===p.key&&t.after));
const start=performance.now();
const predict=basins(model);
const initMs=performance.now()-start;
const times=[];
for(let i=0;i<6;i++){
  const t=performance.now();
  const values=sample.map(p=>historicalPrediction(predict,p)[model]?.mid);
  if(values.length!==8||values.some(v=>!Number.isFinite(v)))throw Error('Périmètre');
  if(i)times.push(round(performance.now()-t,2));
}
const result={initMs:round(initMs,2),times,medianMs:median(times),peakMiB:Math.round(process.resourceUsage().maxRSS/1024)};
write(dir,'b11-bench-'+model+'.json',result);
console.log(model,result);
