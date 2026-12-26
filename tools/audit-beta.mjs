// Audit hors ligne. Aucune valeur issue du contrôle n'entre dans l'étalonnage.
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {budget,assumptions} from '../assets/beta-scenarios.js';
import {trafficFit,equivalent,validations} from '../assets/beta-calibration.js';
import {socioDefaults,computeSocioEco,operatingCosts} from '../assets/beta-socioeco.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=f=>readFileSync(root+f);
const command=file=>JSON.parse(execFileSync(process.execPath,['--no-warnings','tools/'+file+'.mjs',file==='snapshot-beta'?'.':'--json'],{cwd:root}));
const old=JSON.parse(read('tools/fixtures/beta-7d3861f.json'));
const externalBefore=JSON.parse(read('tools/fixtures/holdout-7d3861f.json'));
const external=command('audit-beta-holdout');
const current=command('snapshot-beta');
const theoretical=command('audit-beta-times');
const metrics=(values,key='predicted')=>{
  const rows=values.filter(r=>Number.isFinite(r[key])&&r.target>0).map(r=>{
    const error=r[key]-r.target;
    return {...r,error,absolute:Math.abs(error),relativePct:error*100/r.target};
  });
  const mean=f=>rows.reduce((s,r)=>s+f(r),0)/rows.length;
  const rel=rows.map(r=>Math.abs(r.relativePct)).sort((a,b)=>a-b);
  const median=(rel[Math.floor((rel.length-1)/2)]+rel[Math.floor(rel.length/2)])/2;
  return {n:rows.length,refused:values.length-rows.length,mae:mean(r=>r.absolute),bias:mean(r=>r.error),
    rmse:Math.sqrt(mean(r=>r.error**2)),biasPct:mean(r=>r.relativePct),mapePct:mean(r=>Math.abs(r.relativePct)),
    mdapePct:median,wapePct:100*mean(r=>r.absolute)/mean(r=>r.target),
    covered:rows.every(r=>Number.isFinite(r.low)&&Number.isFinite(r.high))?
      rows.filter(r=>r.low<=r.target&&r.high>=r.target).length:null,rows};
};
const comparison={};
for(const radius of [500,800,1000]) {
  const valid=data=>data.details.filter(d=>d.radius===radius&&d.primary);
  const keys=valid(external).filter(r=>r.combined!==null).map(r=>r.key);
  const same=data=>valid(data).filter(r=>keys.includes(r.key)).map(r=>({...r,target:r.observed}));
  comparison[radius]={before:metrics(same(externalBefore),'combined'),after:metrics(same(external),'combined'),
    simple:metrics(same(external).map(({low,high,...r})=>r),'simple')};
}
const internal={};
for(const key of Object.keys(old.traffic)){
  const all=old.traffic[key],rows=current.traffic[key],keys=new Set(rows.map(r=>r.key));
  internal[key]={beforeAll:metrics(all),before:metrics(all.filter(r=>keys.has(r.key))),after:metrics(rows)};
}
// Choix de modèle sur les seules lignes restantes à chaque itération.
const nested={};
const {details}=command('check-beta-attractors');
const basins=command('measure-beta-catchments');
for(const row of basins)for(const [i,radius] of [500,800,1000].entries()){
  const mode=row.key.startsWith('M')?'Metro':'Tramway';
  for(const jobs of [false,true]){
    const fit=trafficFit(mode,radius,jobs);
    const ref=fit.tests.find(r=>r.key===row.key);
    if(!ref&&row.unlocated.length)continue;
    const weight=([fresh,shared])=>fresh+.5*shared;
    const value=weight(row.pools[i])+(jobs?weight(row.employment[i]):0);
    if(!ref||row.unlocated.length||ref.base!==value||ref.count!==row.count)throw Error(row.key+' · bassin incohérent');
  }
}
for(const radius of [500,800,1000]){
  const rows=details.filter(r=>r.mode==='Tramway'&&r.radius===radius&&r.model==='initial');
  const predict=(r,training,jobs)=>{
    const base=x=>x.residentIndex+(jobs?x.employmentIndex:0);
    const ratios=training.map(x=>x.observed/base(x)).sort((a,b)=>a-b);
    const mid=Math.floor(ratios.length/2);
    return base(r)*(ratios[mid]+ratios[ratios.length-1-mid])/2;
  };
  nested[radius]=metrics(rows.map(r=>{
    const others=rows.filter(o=>o.key!==r.key);
    const loss=jobs=>others.reduce((sum,t)=>sum+Math.abs(t.observed-
      predict(t,others.filter(o=>o.key!==t.key),jobs)),0);
    const jobs=loss(true)<loss(false);
    return {key:r.key,target:r.observed,jobs,predicted:predict(r,others,jobs)};
  }));
}
const semester=JSON.parse(read('tools/fixtures/idfm-2026-s1.json'));
const temporal={};
for(const key of Object.keys(internal)){
  const {before,after}=internal[key];
  const later=rows=>metrics(rows.map(({key,predicted})=>{
    const {days,expected,median}=semester.cases[key];
    if(days<.95*expected||!(median>0))throw Error(key+' · contrôle temporel incomplet');
    return {key,predicted,days,target:median};
  }));
  temporal[key]={before:later(before.rows),after:later(after.rows),
    residents:later(trafficFit(key.startsWith('Metro')?'Metro':'Tramway',Number(key.match(/[0-9]+/)[0]),false).tests)};
}
const time={};
for(const mode of new Set(theoretical.rows.map(r=>r.mode))) {
  const rows=theoretical.rows.filter(r=>r.mode===mode);
  time[mode]={fixed:metrics(rows),otherLines:metrics(rows,'cross')};
}
// IGEDD 010205-01 et 015447-01, références et précautions dans docs/AUDIT_SCIENTIFIQUE.md.
const ipc=[2.8,.1,1.5,2.1,2,.9,.5,0,.2,1,1.9,1.1,.5,1.6,5.2,4.9,2,.9];
const outside=[
  {key:'T3 Sud',km:7.9,stops:17,price:119.64+110.28,tp:567.2,year:2007,opex:9.52,share:2},
  {key:'T2 Nord',km:4.2,stops:7,price:278.5,tp:705.3,year:2013,opex:2.40+1.81+1.81+.36,share:7}
];
const works={};
for(const mode of ['Metro','Tramway']){
  const rows=data=>data.works.filter(r=>r.mode===mode&&r.type===(mode==='Metro'?'tunnel':'surface'));
  works[mode]={before:metrics(rows(old)),after:metrics(rows(current))};
}
const scenario=assumptions('Tramway');
scenario.lengthFactor=100;
works.external=metrics(outside.map(r=>{
  const {mid,low,high}=budget(r.km*1000,r.stops,'surface',scenario);
  return {...r,target:equivalent(r),predicted:mid,low,high};
}));
const operating=metrics(outside.map(r=>{
  const target=r.opex*ipc.slice(r.year-2007).reduce((a,p)=>a*(1+p/100),1);
  const predicted=operatingCosts({lengthMeters:r.km*1000,stopCount:r.stops,cfg:socioDefaults('Tramway')}).annualOpexM;
  return {key:r.key,target,predicted};
}));
const modalBefore=metrics(outside.map(({key,share})=>({key,target:share,predicted:10})));
const changes={before:{terrain:old.cases,singleOD:old.singleOD},after:{terrain:current.cases,singleOD:current.singleOD}};
// Cas arithmétique fictif, prix constants, sans réemploi des témoins.
// Rejouer exactement les hypothèses retirées de la bêta 8. Elles ne sont
// jamais proposées dans la carte actuelle.
const {netVehicleKm,...legacyDefaults}=socioDefaults('Metro');
const base={...legacyDefaults,carCo2:114,trafficOverride:60000,timeSavingOverride:8,carShare:5,excludedShare:10,
  tripLengthKm:8,constructionTonnes:50000,serviceTonnes:400,maintenanceTonnes:100,endTonnes:1000};
const sensitivities=[{}, {trafficOverride:30000},{trafficOverride:90000},{carShare:0},{carShare:15},
  {serviceTonnes:1500},{timeSavingOverride:4},{timeSavingOverride:12},{discountRate:0},{discountRate:5},
  {constructionTonnes:150000},{opexPerKm:4},{operatingDays:220},{trafficOverride:0}].map(inputs=>{
    const cfg={...base,...inputs,carbonGrowth:0};
    const oldGrams=cfg.trafficOverride*cfg.operatingDays*cfg.carShare/100*cfg.tripLengthKm*cfg.carCo2;
    cfg.carCo2=159;
    cfg.netVehicleKm=oldGrams/cfg.carCo2;
    const {mid,low,high}=computeSocioEco({lengthMeters:4000,stopCount:3,capex:{low:600,mid:800,high:1000},cfg});
    const {hoursSaved,annualCo2Tonnes,horizonTonnes,annualOpexM,vanM,thresholdMin}=mid;
    return {inputs,hoursSaved,annualCo2Tonnes,horizonTonnes,annualOpexM,vanM,thresholdMin,highCost:low.vanM,lowCost:high.vanM};
  });
const overlap=[];
for(const radius of [500,800,1000])for(const jobs of [false,true])for(const share of [0,50,100]){
  const input={stops:[{},{}],coverage:1,trips:{fresh:12000,shared:16000},employment:{fresh:4000,shared:6000}};
  const value=validations(input,trafficFit('Metro',radius,jobs),{overlap:share,intensity:100});
  overlap.push({radius,jobs,share,...value});
}
const hash=f=>createHash('sha256').update(read(f)).digest('hex');
const paths=['assets/beta-observed.js','assets/network-data.json','assets/hydrography.geojson.gz','assets/population-iris-index.json','assets/horaires/index.json',
  ...JSON.parse(read('assets/horaires/index.json')).lines.filter(l=>/^(METRO|TRAM|RER|TRAIN) /.test(l.line)).map(l=>'assets/horaires/'+l.file),
  ...['75','77','78','91','92','93','94','95'].map(n=>'assets/population-iris/'+n+'.geojson.gz'),
  ...readdirSync(root+'assets/etudes').map(f=>'assets/etudes/'+f)];
const sha256=Object.fromEntries(paths.sort().map(f=>[f,hash(f)]));
const report={reference:'7d3861f21fdce8bd9934ad82e9480564042cf516',validationData:'© Île-de-France Mobilités · ODbL 1.0',
  changes,works,operating,modalBefore,comparison,internal,basins,temporal,nested,external,time,base,sensitivities,overlap,sha256};
console.log(JSON.stringify(report,(_,v)=>typeof v==='number'?Number(v.toFixed(6)):v,2));
