// Dossier de faisabilité : avis, devis, bilans et hypothèses saisis par
// l'utilisateur. Format versionné, exportable et réimportable en JSON,
// sauvegardé localement par ligne. Aucune donnée ne quitte le navigateur.
export const dossierVersion=1;
const types=['surface','air','tunnel'];
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const finiteOrNull=v=>Number.isFinite(v)?v:null;

function cleanFile(file={}) {
  const out={};
  for(const k of ['status','evidence','costSource'])if(typeof file[k]==='string')out[k]=file[k];
  for(const k of ['reviewed','scope'])if(typeof file[k]==='boolean')out[k]=file[k];
  for(const k of ['width','minWidth','radius','minRadius','grade','maxGrade','low','mid','high'])
    if(file[k]!=null)out[k]=finiteOrNull(file[k]);
  return out;
}
function cleanBalance(balance={}) {
  const out={};
  for(const [k,v] of Object.entries(plain(balance)))
    if(Number.isFinite(v)||typeof v==='string'||typeof v==='boolean')out[k]=v;
  return out;
}
export function encodeDossier(cfg={}) {
  const files={},balances={},rates={};
  for(const type of types){
    if(cfg.files?.[type])files[type]=cleanFile(cfg.files[type]);
    if(cfg.balances?.[type])balances[type]=cleanBalance(cfg.balances[type]);
    const rate=cfg.rates?.[type];
    if(Array.isArray(rate)&&rate.length===2&&rate.every(Number.isFinite))rates[type]=[...rate];
  }
  const settings={};
  for(const k of ['lengthFactor','spread','age','capture','overlap','other','intensity','headwayMin','speedKmh'])
    if(Number.isFinite(cfg[k]))settings[k]=cfg[k];
  if(typeof cfg.useJobs==='boolean')settings.useJobs=cfg.useJobs;
  const segmentInsertions=Array.isArray(cfg.segmentInsertions)?
    cfg.segmentInsertions.slice(0,200).map(t=>types.includes(t)?t:null):[];
  return {version:dossierVersion,variant:types.includes(cfg.variant)?cfg.variant:'',
    files,balances,rates,settings,segmentInsertions};
}
export function decodeDossier(data) {
  if(!data||typeof data!=='object'||data.version!==dossierVersion)return null;
  const cfg=encodeDossier({...data,...plain(data.settings),
    files:plain(data.files),balances:plain(data.balances),rates:plain(data.rates)});
  return {...cfg.settings,variant:cfg.variant,files:cfg.files,balances:cfg.balances,rates:cfg.rates,
    segmentInsertions:cfg.segmentInsertions};
}
export function loadDossier(storage,key) {
  try{return decodeDossier(JSON.parse(storage.getItem(key)));}catch{return null;}
}
export function saveDossier(storage,key,cfg) {
  try{storage.setItem(key,JSON.stringify(encodeDossier(cfg)));return true;}catch{return false;}
}
