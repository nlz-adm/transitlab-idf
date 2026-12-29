import {scenarios} from './beta-estimates.js?v=14';
import {renderMobility} from './beta-access.js?v=14';
const fmt=n=>n.toLocaleString('fr-FR');
const km=m=>(m/1000).toLocaleString('fr-FR',{maximumFractionDigits:2})+' km';
const residents=n=>n===null?'n.d.':n===0?'0':n<100?'< 100':'≈ '+fmt(Math.round(n/100)*100);
const pt=s=>[s.lat,s.lng];

export function advice({commutes,stops,segments,lengths,coverage,added,total,lines,towns,unlocated,unavailableLayers,interchanges,branched}) {
  const tips=[];
  if(unavailableLayers?.length)tips.push('Couches indisponibles pendant l’étude · '+unavailableLayers.join(', ')+'. Les résultats correspondants sont absents ou appauvris ; réessayer avant de comparer les variantes.');
  const near=seg=>seg.a.name+' → '+seg.b.name;
  for(const [field,label] of [['quarry','d’anciennes carrières'],['gypsum','de dissolution du gypse']]) {
    const seg=segments.find(s=>s[field]);
    if(seg) tips.push(near(seg)+' · Secteur '+label+'. Consulter l’Inspection générale des carrières et faire examiner le sous-sol avant de retenir cette variante.');
  }
  const clay=segments.find(s=>s.peak===3) || segments.find(s=>s.peak===2);
  if(clay) tips.push(near(clay)+' · Exposition '+(clay.peak===3?'forte':'moyenne')+' au retrait-gonflement. Vérifier les sols au droit des accès et des ouvrages de surface, puis comparer un autre tracé.');
  if(lengths.carriere===null || lengths.gypse===null)tips.push('Inventaire parisien partiellement ou totalement indisponible. Consulter les cartes de la Ville de Paris pour les sections concernées.');
  if(lengths.unknown) tips.push('Des portions restent sans classe d’exposition. Vérifier les cartes locales et demander des reconnaissances géotechniques.');
  if(!clay && !lengths.carriere && !lengths.gypse && !lengths.unknown) tips.push('Compléter les cartes par des sondages et une étude des nappes, des cavités et des réseaux enterrés.');
  if(coverage<1 || unlocated) tips.push('Couverture statistique partielle. Compléter les secteurs manquants avant de comparer les variantes.');
  if(total>0 && added!==null && !unlocated && coverage>=.98) tips.push(added*2>total?
    'La majorité des habitants estimés est hors du rayon du réseau ferré actuel. Vérifier les cheminements piétons et les besoins de rabattement en bus.':
    'Au moins la moitié des habitants estimés est déjà proche du réseau ferré. Comparer les temps de trajet gagnés avec une variante moins redondante.');
  if(interchanges?.length) for(const x of interchanges)
    tips.push('Correspondance possible à '+x.stop+' · '+x.lines.join(', ')+' à environ '+x.distance+' m à vol d’oiseau, soit de l’ordre de '+
      Math.max(1,Math.round(x.distance/80))+' min de marche hors cheminement réel, niveaux et attente. Capacité des quais non vérifiée ; le chiffrage paie le forfait d’arrêt complet, sans coût de correspondance différencié.');
  else if(lines.length) tips.push('Autres lignes à 250 m au plus à vol d’oiseau · '+lines.join(', ')+'. Mesurer les temps de correspondance et vérifier la capacité des quais.');
  else tips.push('Aucune autre ligne repérée à 250 m dans la base. Tester une variante desservant un pôle de correspondance.');
  if(branched)tips.push('Projet à branches · fréquentation par analogie et scénario EGT non calculés, faute de fréquence par branche. Les charges comptent la longueur totale ; affiner par branche avant de comparer.');
  const jobs=towns.filter(t=>t.jobs!=null).sort((a,b)=>b.jobs-a.jobs)[0];
  const benefit=commutes?.studies.flatMap((s,i)=>s.out.map(o=>({...o,i})))
    .filter(o=>o.n>=200 && o.route?.gain>=5).sort((a,b)=>b.n-a.n||b.route.gain-a.route.gain)[0];
  if(benefit)tips.push(stops[benefit.i].name+' → '+benefit.point.name+' · Gain simulé de '+(Math.round(benefit.route.before.minutes)-Math.round(benefit.route.after.minutes))+' min. Vérifier ce trajet aux heures de pointe en intégrant les bus et les accès piétons.');
  else if(jobs) tips.push('À '+jobs.name+', localiser les pôles d’emploi et étudier les flux domicile-travail aux heures de pointe.');
  const poverty=towns.filter(t=>t.poverty!=null).sort((a,b)=>b.poverty-a.poverty)[0];
  if(poverty) tips.push('À '+poverty.name+', vérifier avec les habitants si les arrêts améliorent l’accès aux services pour les ménages modestes.');
  return tips;
}
export function renderReport({host,result,line,radius,map,overlay,closeMobile,record}) {
  const {length,lengths,stops,segments,coverage,total,added,towns}=result;
  const add=(parent,tag,text='',cls='')=>{
    const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
  };
  const heading=text=>add(host,'h3',text);
  scenarios({host,line,result,radius,add,map,closeMobile,overlay,record});
  renderMobility({host,add,result,map,overlay,closeMobile});
  heading('Desserte du projet');
  const metrics=add(host,'div','','metrics');
  for(const [value,title] of [[km(length),'de tracé direct'],[String(stops.length),'arrêts étudiés'],[residents(total),'habitants proches'],[residents(added),'hors rayon actuel']]) {
    const cell=add(metrics,'div');
    add(cell,'strong',value);add(cell,'span',value==='1'?'arrêt étudié':title);
  }
  add(host,'p','Rayon de '+fmt(radius)+' m à vol d’oiseau'+(line.extension?', départ exclu':'')+'. Population 2022 sur '+fmt(Math.floor(coverage*100))+' % de la surface. Les zones communes sont comptées une fois. Le décompte porte uniquement sur les cellules documentées. « Hors rayon actuel » désigne les habitants proches du projet qui vivent plus loin que ce rayon de toute gare en service, hors bus.');
  heading('Points à vérifier');
  const tips=add(host,'ol');
  for(const tip of advice(result)) add(tips,'li',tip);
  heading('Sol par tronçon');
  const extent=value=>value===null?'n.d.':value===0?'0 m':value<1?'< 1 m':value<1000?'≈ '+fmt(Math.round(value))+' m':km(value);
  const summary=[];
  for(const [key,label] of [['high','forte'],['medium','moyenne'],['low','faible'],['unknown','non renseignée']]) {
    if(lengths[key]) summary.push(label+' sur '+extent(lengths[key]));
  }
  if(summary.length) add(host,'p','Exposition au retrait-gonflement des argiles (2026) '+summary.join(', ')+'.');
  if(lengths.paris) add(host,'p','Paris · '+extent(lengths.paris)+' hors carte des argiles.');
  if(lengths.paris || segments.some(s=>s.quarry||s.gypsum) || lengths.carriere===null || lengths.gypse===null)
    add(host,'p','Périmètres du PLU de Paris · anciennes carrières '+extent(lengths.carriere)+', dissolution du gypse '+extent(lengths.gypse)+'. Les deux peuvent se recouvrir. Un contact ponctuel peut représenter 0 m. Aucune couverture de ces deux risques hors Paris.');
  add(host,'p','Sélectionne un tronçon pour le situer. La couleur résume le tronçon entier, même si seule une partie est concernée.');
  for(const s of stops) L.circle(pt(s),{radius,color:'#007e86',fillOpacity:.07,weight:1,dashArray:'4 4',interactive:false}).addTo(overlay);
  for(const s of segments) {
    const pair=[pt(s.a),pt(s.b)];
    const color=s.quarry || s.gypsum || s.peak===3?'#c44226':s.peak===2?'#b46c00':s.missing||s.paris&&(s.quarry===null||s.gypsum===null)?'#657484':'#157588';
    L.polyline(pair,{color,weight:13,opacity:.36,interactive:false}).addTo(overlay);
    const button=add(host,'button','','segment');
    button.style.borderLeftColor=color;
    add(button,'strong',s.a.name+' → '+s.b.name);
    const labels=[km(s.size)];
    if(s.peak) labels.push('argiles · '+['','faible','moyen','fort'][s.peak]);
    if(s.quarry) labels.push('carrières');
    if(s.gypsum) labels.push('gypse');
    if(s.paris && s.quarry===false && s.gypsum===false) labels.push('Paris · aucun croisement PLU repéré');
    if(s.paris && (s.quarry===null||s.gypsum===null))labels.push('PLU incomplet');
    if(s.missing) labels.push('données lacunaires');
    add(button,'span',labels.join(' / '));
    button.onclick=()=>{map.fitBounds(pair,{padding:[65,65],maxZoom:16});closeMobile();};
  }
  heading('Communes des arrêts');
  add(host,'p','Insee 2023 · Emplois salariés et taux de pauvreté de toute la commune. Ces valeurs ne mesurent ni les emplois accessibles à pied ni le profil des voyageurs.');
  if(!towns.length) add(host,'p','Aucune commune identifiée.');
  for(const town of towns) {
    const item=add(host,'div','','town');
    add(item,'strong',town.name);
    add(item,'span',(town.jobs==null?'Emplois n.d.':fmt(town.jobs)+' emplois salariés')+' · '+(town.poverty==null?'Pauvreté n.d.':fmt(town.poverty)+' % de pauvreté'));
  }
  heading('Portée de l’étude');
  add(host,'p','Axe direct découpé aux limites des mailles d’argiles (environ 67 m) et des périmètres parisiens, sans profondeur ni largeur de chantier. La carte des argiles concerne la surface. Population répartie uniformément dans chaque IRIS, grille de 75 m. La VAN partielle exige un inventaire carbone saisi. Le mode, la capacité et la constructibilité restent à démontrer. Les bus, les effets d’agglomération et les externalités hors CO₂ restent à étudier.');
  const link=add(host,'a','Données, méthode et limites ↗');
  link.href='https://github.com/nlz-adm/transitlab-idf/blob/main/docs/BETA_ETUDES.md';
  link.target='_blank';link.rel='noopener';
}
