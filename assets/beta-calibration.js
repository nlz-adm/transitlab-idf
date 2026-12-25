import {observations} from './beta-observed.js?v=3';

// Bases de prix et périmètres dans docs/ETALONNAGE.md.
export const references=[
  {"key":"T2","mode":"Tramway","type":"surface","km":2.3,"stops":4,"price":108.7,"period":"2010","tp":649.116667,"url":"https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015101-01_rapport_2__cle794f1e.pdf#page=11","place":"Issy – Porte de Versailles · part SNCF reconstituée"},
  {"key":"T5","mode":"Tramway","type":"surface","km":6.6,"stops":16,"price":227,"period":"2014","tp":697.709075,"url":"https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015446-01_rapport-publie_cle5945ac.pdf#page=13","place":"Saint-Denis – Garges-Sarcelles · tramway sur pneus"},
  {"key":"T7","mode":"Tramway","type":"surface","km":11.2,"stops":18,"price":389.5,"period":"01/2014","tp":705.6,"url":"https://igedd.documentation.developpement-durable.gouv.fr/documents/Affaires-0013852/015757-01%20-%20Rapport_publie.pdf#page=12","place":"Villejuif – Athis-Mons"},
  {"key":"M12","mode":"Metro","type":"tunnel","km":1.5,"stops":2,"price":243,"period":"2006","tp":556.841667,"url":"https://www.iledefrance-mobilites.fr/medias/portail-idfm/cc160097-fa78-4c3f-bff9-374416027e8c_Rapport%2Benvironnemental%2B2023.pdf#page=12","place":"Mairie d’Aubervilliers · phase 2, montant publié par IDFM"},
  {"key":"M13","mode":"Metro","type":"tunnel","km":1.9,"stops":2,"price":177.8,"period":"01/2009","tp":615.9,"url":"https://igedd.documentation.developpement-durable.gouv.fr/documents/Affaires-0010615/011857-01_rapport-publie.pdf#page=15","place":"Les Courtilles · hors modernisation Ouragan"},
  {"key":"M14","mode":"Metro","type":"tunnel","km":0.7,"stops":1,"price":100.7,"period":"01/1999","tp":408,"url":"https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/no_010335-01_cle76428d.pdf#page=9","place":"Olympiades · tunnel de travaux, atelier repris"},
  {"key":"M8","mode":"Metro","type":"air","km":1.8,"stops":1,"price":108.1,"period":"01/2012","tp":693.4,"url":"https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/015448-01_rapport_publie_cle51f8d7.pdf#page=16","place":"Pointe du Lac · voirie et terminus inclus"},
  {"key":"RER E","mode":"RER","type":"tunnel","km":4,"stops":2,"price":1185,"period":"2003","tp":485.641667,"url":"https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/RER_E_cle2ea181-1.pdf#page=23","place":"EOLE · section centrale parisienne, foncier inclus"}
];
const basins=[
  {"key":"M4a","count":1,"pools":[[10735,5046],[4403,39862],[0,73403]]},
  {"key":"M4b","count":2,"pools":[[18045,291],[14249,25884],[7210,48836]]},
  {"key":"M8","count":1,"pools":[[6953,0],[12761,2351],[14659,8694]]},
  {"key":"M11","count":6,"pools":[[39682,6867],[58385,24741],[58514,51231]]},
  {"key":"M12a","count":1,"pools":[[3888,263],[3748,9532],[1219,22961]]},
  {"key":"M12b","count":2,"pools":[[18945,171],[23878,15288],[11273,47290]]},
  {"key":"M13","count":2,"pools":[[10658,13902],[6434,44784],[2,70672]]},
  {"key":"M14","count":1,"pools":[[9076,33597],[0,96534],[0,127583]]},
  {"key":"T2","count":24,"pools":[[66024,102037],[44694,281614],[28565,407493]]},
  {"key":"T5","count":16,"pools":[[34756,32019],[25983,73184],[15381,102946]]},
  {"key":"T6","count":21,"pools":[[57415,18237],[75034,47430],[68598,83944]]},
  {"key":"T7","count":18,"pools":[[20068,11230],[18290,36560],[15371,55541]]},
  {"key":"T8","count":17,"pools":[[36478,32395],[18672,88958],[8049,125970]]},
  {"key":"T9","count":19,"pools":[[83811,49598],[71337,139147],[51159,212729]]},
  {"key":"T10","count":13,"pools":[[28791,8906],[35679,27322],[34818,44674]]},
  {"key":"T3a","count":25,"pools":[[51871,260880],[5219,557272],[1562,711509]]},
  {"key":"T3b","count":33,"pools":[[59107,378528],[1188,767534],[448,972189]]}
];

export const equivalent=r=>r.price*130.3*6.5345/r.tp;
const median=values=>{
  const sorted=[...values].sort((a,b)=>a-b);
  if(!sorted.length) throw Error('Aucune référence');
  const i=Math.floor(sorted.length/2);
  return sorted.length%2 ? sorted[i] : (sorted[i-1]+sorted[i])/2;
};

// Laisser de côté la ligne entière, y compris les autres phases du même projet.
function fit(rows) {
  const ratio=median(rows.map(r=>r.target/r.base));
  const tests=rows.map(r=>{
    const others=rows.filter(o=>o.group!==r.group);
    const predicted=r.base*median(others.map(o=>o.target/o.base));
    const simple=r.count*median(others.map(o=>o.target/o.count));
    return {...r,predicted,simple};
  });
  const errors=tests.map(t=>t.target/t.predicted);
  const score=key=>median(tests.map(t=>Math.abs(t[key]/t.target-1)));
  return {ratio,tests,error:score('predicted'),simpleError:score('simple'),priorError:score('base'),
    min:Math.min(1,...errors),max:Math.max(1,...errors)};
}
export function costFit(mode,type,rates) {
  const set=references.filter(r=>r.mode===mode && r.type===type);
  if(set.length<3) return null;
  const [track,platform]=rates;
  const stats=fit(set.map(r=>({key:r.key,group:r.key,target:equivalent(r),
    base:r.km*track+r.stops*platform,count:r.km})));
  const ratios=stats.tests.map(r=>r.target/r.base);
  const factor=stats.error<stats.priorError?stats.ratio:1;
  return {...stats,factor,low:Math.min(...ratios)/factor,high:Math.max(...ratios)/factor};
}
// Potentiels EGT liés aux emplois salariés, hors rayon du réseau puis déjà desservis.
const employment={
 "M4a": [
  [6780,4529],
  [2857,26724],
  [0,45883]
 ],
 "M4b": [
  [8074,42],
  [5708,13325],
  [1899,26162]
 ],
 "M8": [
  [3067,0],
  [6190,857],
  [6827,3198]
 ],
 "M11": [
  [9487,1901],
  [16096,6870],
  [17396,13816]
 ],
 "M12a": [
  [3712,342],
  [2834,11178],
  [961,23311]
 ],
 "M12b": [
  [6833,226],
  [7219,8696],
  [3196,22852]
 ],
 "M13": [
  [2476,2614],
  [1501,9802],
  [70,16680]
 ],
 "M14": [
  [3370,11997],
  [0,39306],
  [0,61817]
 ]
};
export function trafficFit(mode,radius,withJobs=false) {
  const jobs=mode==='Metro' && withJobs;
  const index=[500,800,1000].indexOf(radius);
  if(!['Metro','Tramway'].includes(mode) || index<0) return null;
  const rows=observations.filter(r=>r.source.startsWith(mode==='Metro'?'METRO ':'TRAM ')).map(r=>{
    const {pools,count}=basins.find(t=>t.key===r.key);
    const [extra,overlap]=jobs?employment[r.key][index]:[0,0];
    const fresh=pools[index][0]+extra,shared=pools[index][1]+overlap;
    return {key:r.key,group:r.group,count,target:r.observed,days:r.days,base:fresh+.5*shared};
  });
  return {...fit(rows),jobs};
}
export function validations(result,fit,cfg) {
  if(!fit || !result.trips || result.coverage<.95 || result.trips.unknown || !result.stops.length) return null;
  if(fit.jobs && !result.employment)return null;
  const fresh=result.trips.fresh+(fit.jobs?result.employment.fresh:0);
  const shared=result.trips.shared+(fit.jobs?result.employment.shared:0);
  const mid=(fresh+shared*cfg.overlap/100)*fit.ratio*cfg.intensity/100;
  if(fresh+shared<=0) return null;
  return {mid,low:mid*fit.min,high:mid*fit.max};
}
