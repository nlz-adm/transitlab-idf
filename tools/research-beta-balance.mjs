// Comparaisons de périmètre et tests de sensibilité. Le cas chiffré est fictif.
import {readFileSync} from 'node:fs';
import {computeSocioEco,annuityFactor,carbonInventory,priceFactor} from '../assets/beta-socioeco.js';
import {computeSocioEco as computeV8} from './fixtures/beta-socioeco-v8.mjs';
const original=JSON.parse(readFileSync(new URL('../docs/audit-beta.json',import.meta.url)));
const base={...original.base};
const model=(cfg,capex=800,compute=computeSocioEco)=>compute({lengthMeters:4000,lengthFactor:100,stopCount:3,capex:{mid:capex},cfg}).mid;
function simulate(change){
  const {capex=800,vehicleFraction=1,extraKm=0,...settings}=change;
  const cfg={...base,...settings};
  const shifted=cfg.trafficOverride*cfg.operatingDays*cfg.carShare/100;
  const allocated=shifted*cfg.tripLengthKm;
  // Exécuter le moteur historique complet, y compris ses règles de publication du TRI.
  const before=model(cfg,capex,computeV8);
  // Hypothèse de diagnostic, jamais employée pour remplir un champ dans la carte.
  const vehicleKm=vehicleFraction*allocated/1.4-extraKm;
  const after=model({...cfg,netVehicleKm:vehicleKm,carCo2:159},capex);
  const fields=m=>({annualOpexM:m.annualOpexM,hoursSaved:m.hoursSaved,annualCo2Tonnes:m.annualCo2Tonnes,
    horizonTonnes:m.horizonTonnes,carbonPayback:m.carbonPayback,pvTimeM:m.pvTimeM,pvCarbonM:m.pvCo2M,
    vanM:m.vanM,bcr:m.bcr,thresholdMin:m.thresholdMin,tri:m.triPct});
  return {change,vehicleKm,before:fields(before),after:fields(after)};
}
const sensitivity=[{}, {capex:600},{capex:1000},{opexPerKm:2},{opexPerKm:4},
  {timeSavingOverride:4},{timeSavingOverride:12},{timeSavingOverride:0},{timeSavingOverride:-2},
  {trafficOverride:30000},{trafficOverride:90000},{excludedShare:30},{operatingDays:220},
  {carShare:0},{carShare:15},{vehicleFraction:0},{vehicleFraction:.5},{extraKm:1e6},
  {serviceTonnes:1500},{maintenanceTonnes:400},{constructionTonnes:150000},{constructionTonnes:5000},
  {discountRate:0},{discountRate:5},{valueOfTime:10},{valueOfTime:20},{carbonPrice:0},
  {horizon:10},{horizon:60},{capex:600,timeSavingOverride:12,trafficOverride:90000},
  {capex:1000,timeSavingOverride:4,trafficOverride:30000}].map(simulate);
const breakEven=Object.fromEntries(['before','after'].map(key=>{
  const r=sensitivity[0][key],t=base.horizon;
  return [key,{capexM:800+r.vanM,annualOpexM:r.annualOpexM+r.vanM/annuityFactor(base.discountRate,t),
    minutes:r.thresholdMin}];
}));
const climate={
  price2025to2060:[0,5,25,35,45].map(year=>[2025+year,256*priceFactor(year)]),
  netKmForAnnualBalance:1e6*(base.serviceTonnes+base.maintenanceTonnes)/159,
  netKmForHorizonBalance:1e6*(base.serviceTonnes+base.maintenanceTonnes+
    (base.constructionTonnes+base.endTonnes)/base.horizon)/159,
  missingDelta:carbonInventory({...base,carCo2:159,netVehicleKm:null})
};
const reference=record=>{
  const {n,mae,bias,mdapePct,covered}=record,errors=record.rows.map(r=>r.error);
  return {projects:n,mae,bias,mdapePct,min:Math.min(...errors),max:Math.max(...errors),
    maxAbsolute:Math.max(...errors.map(Math.abs)),covered};
};
const unchanged={grossOperatingCosts:reference(original.operating)};
for(const [mode,stats] of Object.entries(original.time)){
  const {projects,...m}=reference(stats.fixed);
  unchanged[mode]={journeys:projects,projects:0,...m};
}
const report={reference:'fc214b4666a710f282b6f18174b4e84af80df376',scope:'Fictif, constantes de la bêta 8. Aucun résultat de trafic réel injecté.',
  unchanged,climate,breakEven,base,sensitivity};
console.log(JSON.stringify(report,(_,v)=>typeof v==='number'?Number(v.toFixed(6)):v,2));
