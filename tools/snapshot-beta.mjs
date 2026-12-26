// Exécuter avec Node 22+ en passant la racine d'une copie du projet.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const mod=n=>import(pathToFileURL(resolve(process.argv[2]||'.','assets/beta-'+n+'.js')));
const {trafficFit,references,equivalent}=await mod('calibration');
const {assumptions,budget}=await mod('scenarios');
const {insertion}=await mod('terrain');
const {socioDefaults,computeSocioEco}=await mod('socioeco');
const traffic={},works=[];
for(const mode of ['Metro','Tramway']) {
  for(const radius of [500,800,1000]) {
    const fit=trafficFit(mode,radius,mode==='Metro'||(radius===800&&trafficFit('Tramway',800,true).jobs));
    traffic[mode+radius]=fit.tests.map(({key,group,predicted,target,base,count,simple})=>({key,group,predicted,target,base,count,simple}));
  }
}
for(const r of references) {
  const cfg=assumptions(r.mode); cfg.lengthFactor=100;
  const {mid,low,high}=budget(r.km*1000,r.stops,r.type,cfg);
  works.push({key:r.key,mode:r.mode,type:r.type,target:equivalent(r),predicted:mid,low,high});
}
const cases=[
  {dense:1,grade:null,heights:[26,27],water:[],coverage:1},
  {dense:0,grade:2,heights:[26,30],water:['Seine'],coverage:1},
  {dense:0,grade:2,heights:[26,30],water:[],coverage:1},
].map(terrain=>insertion({terrain,quarry:true,missing:true},'Metro').type);
const example={lengthMeters:4000,stopCount:3,lengthFactor:100,capex:{low:600,mid:800,high:1000},
  dailyTrips:{low:10000,mid:15000,high:20000},commutes:{studies:[{out:[{n:100,route:{gain:8}}]}]},cfg:socioDefaults('Metro')};
const sim=computeSocioEco(example);
console.log(JSON.stringify({traffic,works,cases,singleOD:sim?.mid.vanM??null},null,2));
