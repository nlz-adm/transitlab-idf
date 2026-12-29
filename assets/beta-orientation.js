// Pré-étude automatique. Les repères ne sont jamais injectés dans les devis,
// l'inventaire physique du projet ou la VAN. Voir docs/ARBITRAGE_BETA.md.
import {cell} from './beta-built.js?v=14';
import {types} from './beta-scenarios.js?v=14';

// Coût relatif métro neuf (Halcrow Fox), puis ouvrages double voie tCO₂e/km
// (SGP, CarbOptimum 2024). Les deux viaducs sont deux conceptions distinctes.
const references={
  surface:{index:[1,1],concrete:475,steel:475},
  air:{index:[2,2.5],concrete:5761,steel:20177},
  tunnel:{index:[4,6],concrete:14754,steel:14754}
};

export function comparators(length,mode,lengthFactor=100) {
  const km=length*lengthFactor/100000;
  if(!(km>0&&Number.isFinite(km)))return [];
  return Object.entries(references).map(([type,r])=>{
    // Ligne 18, section courante seulement, en M€ HT 2012. Hors gares et foncier.
    const line18=mode!=='Metro'||type==='surface'?null:
      (type==='air'?[50,60]:[90,100]).map(x=>x*km);
    return {type,index:r.index,line18,concrete:r.concrete*km,steel:r.steel*km};
  });
}

export function screen(s,mode) {
  const terrain=s.terrain,built=s.built;
  const gaps=[];
  if(!built?.complete)gaps.push('bâti');
  if(!Array.isArray(terrain?.water))gaps.push('cours d’eau');
  if(!terrain?.heights?.length||terrain.heights.some(z=>!Number.isFinite(z)))gaps.push('relief');
  if(s.missing)gaps.push('argiles');
  if(s.paris&&(s.quarry==null||s.gypsum==null))gaps.push('périmètres parisiens');
  // Seuil de résolution et non largeur réglementaire. Ne pas décider à partir
  // d'un contact isolé avec un pixel. Trois axes écartés d'environ 8 m.
  const barrier=built?.longest>=cell;
  const river=!!terrain?.water?.length;
  const sensitive=!!(s.quarry||s.gypsum);
  // Repère du dossier T7 à Juvisy. Le profil de voie peut s'écarter du sol.
  const slope=mode==='Tramway'&&terrain?.grade>7;
  const hint=barrier?'tunnel':river?'air':'surface';
  const action=barrier?'Vérifier un contournement du bâti ou un passage en tunnel.':
    river?'Examiner un pont existant ou un franchissement aérien local.':
    slope?'Rechercher une pente plus douce avant de maintenir la surface.':
    built?.axis>0?'Recaler l’axe de surface pour contourner les bâtiments repérés.':
    'Comparer la plateforme de surface aux emprises disponibles.';
  return {s,gaps,barrier,river,sensitive,slope,hint,action};
}

// Un coût moindre seul ne tranche pas si l'autre ouvrage émet moins.
// Le classement est rejoué pour le béton et l'acier, sans moyenne inventée.
export function winners(options,material){
  return options.filter(b=>!options.some(a=>{
    if(a===b)return false;
    const ah=a.index[1],bl=b.index[0];
    const cheaper=ah<=bl;
    const cleaner=a[material]<=b[material];
    return cheaper&&cleaner&&(ah<bl||a[material]<b[material]);
  })).map(o=>o.type);
}

export function orient(result,mode,rows,lengthFactor=100){
  const sections=result.segments.map(s=>screen(s,mode));
  const obstacles=sections.filter(s=>s.barrier);
  const water=sections.filter(s=>s.river);
  const built=sections.reduce((n,x)=>n+(x.s.built?.axis||0),0);
  const gaps=[...new Set(sections.flatMap(s=>s.gaps))];
  const slope=sections.find(s=>s.slope);
  const conflicts=sections.filter(x=>x.sensitive&&x.barrier);
  const target=conflicts[0]||obstacles[0]||water[0]||slope||sections.find(x=>x.sensitive)||
    sections.find(x=>x.s.peak===3)||sections.find(x=>x.s.built?.axis>0)||sections[0];
  const options=comparators(result.length,mode,lengthFactor);
  const eligible=options.filter(o=>{
    const tech=rows.find(r=>r.type===o.type)?.tech;
    if(tech?.state==='excluded'||tech?.conflict)return false;
    if(tech?.state==='compatible')return true;
    if(obstacles.length&&o.type!=='tunnel')return false;
    if(water.length&&o.type==='surface')return false;
    return true;
  });
  const concrete=winners(eligible,'concrete'),steel=winners(eligible,'steel');
  const first=concrete.length===1?concrete[0]:null;
  const conditional=!!first&&(steel.length!==1||steel[0]!==first);
  const where=target?target.s.a.name+' → '+target.s.b.name:'';
  const unknown=!!gaps.length;
  const flags={options,sections,where,gaps,built,conditional,concrete,steel,obstacles:obstacles.length,water:water.length};
  // Sans couverture du bâti et de l'eau, ne pas déduire une emprise libre.
  if(!first||!target)return {...flags,choice:null,title:'Revoir le tracé',reason:'Aucune des trois hypothèses ne permet de traiter les obstacles et les contraintes déclarées sur cet axe.'};
  if((gaps.includes('bâti')||gaps.includes('cours d’eau'))&&!obstacles.length&&!water.length)
    return {...flags,choice:null,title:'Comparaison partielle',reason:'Impossible de vérifier le passage en surface. Les repères de coût et de carbone restent disponibles.'};
  const verified=rows.some(r=>r.type===first&&r.tech.state==='compatible');
  let title=types[first]+' à étudier',reason='';
  if(first==='tunnel'&&obstacles.length){
    title=conflicts.length?'Décaler le tracé en priorité':'Souterrain si l’axe est maintenu';
    reason='Bâti détecté sur l’axe et ses deux décalages de 8 m dans '+obstacles.length+(obstacles.length>1?' tronçons':' tronçon')+' sur '+sections.length+
      '. Pour éviter les démolitions, étudier un tunnel. Tester aussi un détour en surface pour réduire le coût et le carbone.';
    if(conflicts.length)reason='Du bâti et un périmètre de carrière ou de gypse concernent le même tronçon. Tester un détour avant d’envisager un tunnel, plus coûteux et plus émetteur que la surface à longueur égale.';
  }else if(first==='surface'){
    title=slope?'Surface avec profil à reprendre':built>0&&!verified?'Surface avec ajustement du tracé':'Surface à privilégier';
    reason='À longueur égale, la surface minimise le coût relatif et le carbone des ouvrages dans les deux scénarios.';
    if(built>0&&!verified)reason+=' Vérifier le décalage nécessaire pour éviter le bâti.';
    else if(!verified)reason+=' L’absence de bâti détecté ne garantit pas une emprise libre.';
    if(slope)reason+=' La pente du sol sur 250 m dépasse le repère de 7 % du T7. Vérifier les rampes et l’altitude des quais.';
    if(verified&&(water.length||obstacles.length))reason+=' La revue technique saisie est prioritaire sur les obstacles cartographiques.';
  }else if(first==='air'){
    title=water.length?'Aérien au franchissement':'Aérien à étudier';
    reason=(water.length?'L’axe recoupe '+[...new Set(water.flatMap(w=>w.s.terrain.water))].join(', ')+'. Vérifier la réutilisation d’un pont avant de construire. ':'')+
      (conditional?'Le viaduc en béton est moins coûteux et moins émetteur que le tunnel selon les repères. Avec le viaduc acier, le tunnel émet moins.':'Les autres solutions présentent des contraintes à lever.');
  }else reason='Les autres solutions présentent des contraintes à lever. Contrôler la profondeur, les accès et les nappes.';
  if(unknown)title='Orientation provisoire · '+title;
  return {...flags,choice:conflicts.length&&first==='tunnel'?null:first,title,reason};
}
