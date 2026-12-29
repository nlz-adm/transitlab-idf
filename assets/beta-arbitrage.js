// Les cartes orientent les investigations. Seule une revue de projet
// documentée par l'utilisateur change le statut technique d'une insertion.
import {types} from './beta-scenarios.js?v=14';
import {carbonInventory} from './beta-socioeco.js?v=14';

const finite=Number.isFinite;
const source=s=>typeof s==='string' && !!s.trim();
export const checks=[
  {name:'Emprise',actual:'width',limit:'minWidth',unit:'m',meaning:'disponible',threshold:'requise'},
  {name:'Rayon',actual:'radius',limit:'minRadius',unit:'m',meaning:'minimal du tracé',threshold:'minimal admissible'},
  {name:'Pente',actual:'grade',limit:'maxGrade',unit:'%',meaning:'maximale de la voie',threshold:'limite du matériel'}
];

export function technicalReview(file={}) {
  const issues=[],conflicts=[];
  for(const {name,actual,limit} of checks) {
    const a=file[actual],b=file[limit];
    if(a==null && b==null)continue; // Revue qualitative possible sur dossier externe.
    if(!finite(a)||!finite(b)||a<0||b<=0||(actual==='radius'&&a===0)){
      issues.push(name+' à compléter ou corriger');
    }else if(actual==='grade'?a>b:a<b){
      conflicts.push(name+' hors limite');
    }
  }
  if(file.invalidTechnical)issues.push('saisie hors limites');
  if(!file.invalidTechnical && file.status==='excluded'&&source(file.evidence)){
    return {state:'excluded',issues:conflicts};
  }
  issues.push(...conflicts);
  if(!source(file.evidence))issues.push('référence technique et motif attendus');
  if(file.status==='compatible'&&!file.reviewed)issues.push('revue du tracé à confirmer');
  if(file.status!=='compatible' && !issues.length)issues.push('avis technique attendu');
  return {state:issues.length?'pending':'compatible',issues,conflict:conflicts.length>0};
}

// Pas de cumul entre devis total et prix au km. Un début de saisie
// invalide le repli sur le barème, y compris pour la VAN.
export function works(file={},simulation=null) {
  const {low,mid,high}=file;
  if(file.invalidQuote)return {kind:'invalid',cost:null,comparable:false};
  if([low,mid,high].every(n=>n==null)&&!source(file.costSource)){
    return {kind:simulation?'simulation':'absent',cost:simulation,comparable:false};
  }
  if(![low,mid,high].every(finite)||low<=0||low>mid||mid>high||low===high)
    return {kind:'invalid',cost:null,comparable:false};
  return {kind:'quote',cost:{low,mid,high},comparable:source(file.costSource)&&file.scope===true};
}

export function carbonTest(cfg={}) {
  if(cfg.invalid)cfg={};
  const ledger=carbonInventory(cfg);
  const {serviceTonnes:s,maintenanceTonnes:m,constructionTonnes:c,endTonnes:e,
    horizon:h,carCo2:f,netVehicleKm:v,kmLow:lo,kmHigh:hi}=cfg;
  const required={netVehicleKm:'véhicules-km nets',carCo2:'facteur routier',constructionTonnes:'travaux et rames',
    serviceTonnes:'service',maintenanceTonnes:'entretien',endTonnes:'fin de période',horizon:'horizon'};
  const missing=Object.entries(required).filter(([k])=>!finite(cfg[k])).map(([,label])=>label);
  const threshold=[s,m,c,e,f].every(finite)&&c>=0&&e>=0&&Number.isInteger(h)&&h>0&&f>0?
    (s+m+(c+e)/h)*1e6/f:null;
  const valid=ledger.horizonTonnes!==null&&[lo,v,hi].every(finite)&&lo<=v&&v<=hi&&lo<hi;
  const value=km=>carbonInventory({...cfg,netVehicleKm:km}).horizonTonnes;
  const range=valid?{low:value(lo),mid:ledger.horizonTonnes,high:value(hi)}:null;
  return {ledger,missing,threshold,range,comparable:!!range&&source(cfg.carbonSource),horizon:h,factor:f};
}

export function reviewOptions(files={},balances={},simulations={}) {
  return Object.keys(types).map(type=>{
    const file=files[type],tech=technicalReview(file);
    const price=works(file,simulations[type]);
    const carbon=carbonTest(balances[type]);
    return {type,tech,price,carbon};
  });
}

function dominates(a,b) {
  const cost=a.price.cost.high-b.price.cost.low;
  const avoided=a.carbon.range.low-b.carbon.range.high;
  return cost<=0 && avoided>=0 && (cost<0||avoided>0);
}

// Aucune pondération implicite entre monnaie et carbone. Les deux
// dimensions sont comparées sur l'ensemble des scénarios déclarés.
export function arbitrate(rows) {
  const pending=rows.filter(r=>r.tech.state==='pending');
  const possible=rows.filter(r=>r.tech.state==='compatible');
  // Arbitrage partiel : les variantes compatibles sont comparées entre elles
  // même si une autre reste à examiner, sans masquer les pièces manquantes.
  if(pending.length&&possible.length)
    return {kind:'partial',pending,possible,partial:arbitrate(possible)};
  if(pending.length)return {kind:'investigate',pending,possible};
  if(!possible.length)return {kind:'redesign'};
  if(possible.length===1)return {kind:'only',option:possible[0]};
  const missing=possible.filter(r=>!r.price.comparable||!r.carbon.comparable);
  if(missing.length)return {kind:'incomplete',missing};
  if(possible.some(r=>r.carbon.horizon!==possible[0].carbon.horizon||
    r.carbon.factor!==possible[0].carbon.factor))return {kind:'basis'};
  const front=possible.filter(b=>!possible.some(a=>a!==b&&dominates(a,b)));
  const dominated=possible.filter(r=>!front.includes(r));
  if(front.length===1)return {kind:'preferred',option:front[0],dominated};
  const pairs=[];
  for(const [i,a] of front.entries())for(const b of front.slice(i+1)){
    const [cheap,other]=a.price.cost.mid<=b.price.cost.mid?[a,b]:[b,a];
    const costGap=other.price.cost.low-cheap.price.cost.high;
    const gain=other.carbon.range.low-cheap.carbon.range.high;
    const kind=costGap<0?'cost-overlap':gain>0?'tradeoff':'carbon-overlap';
    pairs.push({kind,cheap,other,costGap,gain});
  }
  return {kind:'compare',front,pairs,dominated};
}

// Ligne à instruire et premier contrôle local, pas un score de faisabilité.
export function groundDetail({lengths:l,quarry,gypsum}) {
  if(!l)return '';
  const metres=m=>m<1?'< 1 m':'≈ '+Math.round(m).toLocaleString('fr-FR')+' m';
  const labels=[];
  for(const [k,name,touch] of [['carriere','Carrières',quarry],['gypse','Gypse',gypsum],
    ['high','Argiles, exposition forte'],['medium','Argiles, exposition moyenne'],['unknown','Classe inconnue']]){
    if(l[k]>0)labels.push(name+' sur '+metres(l[k]));
    else if(touch)labels.push(name+' en limite');
  }
  return labels.length?labels.join(' · ')+'. ':'';
}

export function fieldPriority(segment) {
  const {quarry,gypsum,peak,terrain,missing,paris}=segment;
  if(quarry || gypsum) return {title:'Sous-sol à sonder',
    action:'Consulter l’Inspection générale des carrières, localiser les vides et vérifier appuis, accès et profondeur des ouvrages.'};
  if(terrain?.water?.length) return {title:'Franchissement à vérifier',
    action:'Vérifier les niveaux et les ouvrages sur '+terrain.water.join(', ')+'. Comparer la réutilisation d’un pont, un ouvrage aérien avec rampes et une traversée souterraine.'};
  if(peak===3) return {title:'Fondations à vérifier',
    action:'Reconnaître les argiles au droit de la plateforme, des appuis et des accès. Vérifier les variations de teneur en eau.'};
  if(missing || (paris && (quarry===null||gypsum===null)))return {title:'Sous-sol à documenter',
    action:'Compléter la cartographie locale, les sondages et la connaissance des nappes.'};
  if(!Array.isArray(terrain?.water)||!terrain.heights?.length||terrain.heights.includes(null))
    return {title:'Profil à compléter',action:'Obtenir un levé du terrain et identifier les franchissements et réseaux enterrés.'};
  if(peak===2)return {title:'Sol à reconnaître',action:'Vérifier la sensibilité aux mouvements du sol et le drainage de la plateforme.'};
  return {title:'Emprise à relever',action:'Relever emprises, réseaux, pentes projetées et rayons admissibles, y compris aux arrêts.'};
}

export function investigation(segments,mode,extension,available) {
  const target=segments.find(s=>s.quarry||s.gypsum)||
    segments.find(s=>s.terrain?.water?.length)||segments.find(s=>s.peak===3)||
    segments.find(s=>s.missing||s.paris&&(s.quarry===null||s.gypsum===null))||
    segments.find(s=>!Array.isArray(s.terrain?.water)||!s.terrain.heights?.length||s.terrain.heights.includes(null))||
    segments.find(s=>s.peak===2)||segments[0];
  const first=fieldPriority(target);
  let study='Comparer les emprises et les profils des variantes encore ouvertes.';
  if(mode==='Tramway'&&available.includes('surface'))
    study='Étudier d’abord la surface. Vérifier la largeur continue, les carrefours et les réseaux. C’est la seule insertion du tram avec trois repères de coût.';
  else if(mode==='Metro'&&available.includes('tunnel'))
    study='Chiffrer d’abord le souterrain, seul à disposer de trois références métro. Vérifier la profondeur des stations et comparer les emprises des autres variantes.';
  else if(['RER','Transilien'].includes(mode)&&available.includes('surface'))
    study='Examiner d’abord la réutilisation des emprises ferroviaires de surface, leur capacité et les raccordements. Aucune base de coût suffisante.';
  return {study,location:target.a.name+' → '+target.b.name,...first,detail:groundDetail(target),
    link:extension?'Contrôler le raccordement à la ligne existante, la capacité et les interruptions de service.':''};
}
