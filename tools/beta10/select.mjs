// Étape autonome, aucun accès au fichier de contrôle.
import {inputs,read,write} from './io.mjs';
import {joinTargets,develop,signature} from './models.mjs';
const {dir,cfg}=inputs();
const {pairs}=read(dir,'simulation.json'),zones=read(dir,'zones.json');
const rows=joinTargets({pairs,zones},read(dir,'development.json'),cfg);
const result=develop(rows,cfg);
write(dir,'selection.json',result);
console.table(Object.entries(result.result).map(([name,{macro,n,mae,band}])=>({name,n,macro,mae,band})));
console.log(result.winner,signature(result));
