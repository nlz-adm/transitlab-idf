import {observations} from './beta-observed.js?v=14';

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
  {"key":"M4a","count":1,"pools":[[10731,5185],[3951,40504],[0,74531]]},
  {"key":"M4b","count":2,"pools":[[18042,333],[14553,25713],[7094,49209]]},
  {"key":"M8","count":1,"pools":[[6975,0],[12822,2343],[14600,8665]]},
  {"key":"M11","count":6,"pools":[[39640,6992],[58821,24791],[58549,51891]]},
  {"key":"M12a","count":1,"pools":[[3650,384],[3567,9489],[1326,22129]]},
  {"key":"M12b","count":2,"pools":[[18702,171],[23861,14999],[11269,47032]]},
  {"key":"M13","count":2,"pools":[[10464,14735],[6313,44610],[3,70466]]},
  {"key":"M14","count":1,"pools":[[9704,32880],[0,96667],[0,127141]]},
  {"key":"T2","count":24,"pools":[[66947,101109],[44988,278670],[28662,406617]]},
  {"key":"T5","count":16,"pools":[[34684,32000],[26095,72812],[15492,102970]]},
  {"key":"T6","count":21,"pools":[[57192,18257],[75438,47200],[69084,83744]]},
  {"key":"T7","count":18,"pools":[[20160,11329],[18391,36363],[14910,55661]]},
  {"key":"T8","count":17,"pools":[[36420,32336],[18600,89129],[8398,125648]]},
  {"key":"T9","count":19,"pools":[[84280,48770],[71482,138395],[51656,211158]]},
  {"key":"T10","count":13,"pools":[[28774,8802],[35419,27038],[34805,44362]]},
  {"key":"T3a","count":25,"pools":[[53792,261640],[5404,559374],[1394,717296]]},
  {"key":"T3b","count":33,"pools":[[59396,381772],[1235,769878],[448,974272]]}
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
  T2:[[49525,104859],[37957,240698],[30003,329610]],
  T5:[[14134,9748],[8249,28531],[3677,40842]],
  T6:[[22636,7978],[32490,21410],[31963,37096]],
  T7:[[17231,6983],[17227,22340],[14321,34681]],
  T8:[[9615,12643],[6336,30600],[3864,44623]],
  T9:[[15748,19407],[13889,51530],[10250,77468]],
  T10:[[7911,3899],[9268,11470],[9077,17432]],
  M4a:[[6720,4551],[2636,26999],[0,46139]],
  M4b:[[8046,77],[5818,13198],[1906,26164]],
  M8:[[3067,0],[6199,856],[6862,3224]],
  M11:[[9489,1904],[16098,6908],[17375,13952]],
  M12a:[[3613,459],[2712,11256],[1052,22845]],
  M12b:[[6737,226],[7240,8628],[3202,22748]],
  M13:[[2431,2787],[1540,9771],[87,16735]],
  M14:[[3596,11847],[0,39392],[0,61454]]
};
export function metroInputs(radius) {
  const index=[500,800,1000].indexOf(radius);
  if(index<0)throw Error('Rayon non pris en charge');
  return observations.filter(o=>o.source.startsWith('METRO ')).map(o=>{
    const {pools,count}=basins.find(r=>r.key===o.key);
    const [fresh,shared]=pools[index],[newJobs,oldJobs]=employment[o.key][index];
    return {key:o.key,group:o.group,count,target:o.observed,fresh,shared,newJobs,oldJobs};
  });
}
export function trafficFit(mode,radius,withJobs=false,omitGroup=null) {
  const jobs=withJobs;
  const index=[500,800,1000].indexOf(radius);
  if(!['Metro','Tramway'].includes(mode) || index<0) return null;
  // Sans IRIS au point de certains arrêts. Appliquer le même refus aux témoins et aux projets.
  const rows=observations.filter(o=>o.group!==omitGroup).filter(o=>!['T3a','T3b'].includes(o.key)).filter(r=>r.source.startsWith(mode==='Metro'?'METRO ':'TRAM ')).map(r=>{
    const {pools,count}=basins.find(t=>t.key===r.key);
    const [extra,overlap]=jobs?employment[r.key][index]:[0,0];
    const fresh=pools[index][0]+extra,shared=pools[index][1]+overlap;
    return {key:r.key,group:r.group,count,target:r.observed,days:r.days,base:fresh+.5*shared};
  });
  const stats=fit(rows);
  // Enveloppe exploratoire. Refaire le calcul sans chaque ligne, y compris
  // pour les extrêmes des erreurs internes. Aucun témoin externe dans le calcul.
  const factors=[stats.min,stats.max,1];
  for(const group of new Set(rows.map(r=>r.group))) {
    const fold=fit(rows.filter(r=>r.group!==group));
    for(const scale of [fold.min,1,fold.max])factors.push(scale*fold.ratio/stats.ratio);
  }
  return {...stats,mode,jobs,min:Math.min(...factors),max:Math.max(...factors)};
}
// Échantillon compatible par sa nature et sa taille seulement.
export function trafficSupport(result,fit) {
  if(!fit)return 'Aucun échantillon pour ce mode.';
  if(result.unlocated || !(result.coverage>=.95) || !result.trips || result.trips.unknown)
    return 'Couverture statistique insuffisante.';
  if(result.branched)return 'Les projets à branches ne sont pas représentés.';
  if(fit.mode==='Metro'&&!result.extension)return 'Références limitées aux prolongements de métro.';
  if(fit.mode==='Tramway'&&result.extension)return 'Références tram limitées aux lignes entières.';
  const sizes=fit.tests.map(s=>s.count);
  if(result.stops.length<Math.min(...sizes)||result.stops.length>Math.max(...sizes))
    return 'Nombre d’arrêts hors de la plage de référence ('+Math.min(...sizes)+' à '+Math.max(...sizes)+').';
  if(fit.jobs&&!result.employment)return 'Emplois incomplets.';
  return null;
}
export function validations(result,fit,cfg) {
  if(!fit || !result.trips || result.unlocated || !(result.coverage>=.95) || result.trips.unknown || !result.stops.length) return null;
  if(fit.jobs && !result.employment)return null;
  const fresh=result.trips.fresh+(fit.jobs?result.employment.fresh:0);
  const shared=result.trips.shared+(fit.jobs?result.employment.shared:0);
  const mid=(fresh+shared*cfg.overlap/100)*fit.ratio*cfg.intensity/100;
  if(!Number.isFinite(mid)||mid<0||fresh+shared<=0) return null;
  return {mid,low:mid*fit.min,high:mid*fit.max};
}
