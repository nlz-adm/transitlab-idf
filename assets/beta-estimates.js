import {estimateMetro,names as metroLabels} from './beta-metro.js?v=9';
import {references,equivalent,trafficFit,validations,trafficSupport} from './beta-calibration.js?v=9';
import {types,assumptions,variants,demand} from './beta-scenarios.js?v=9';
import {insertion} from './beta-terrain.js?v=8';
import {balanceView} from './beta-balance.js?v=9';

const money=n=>n>=1000?(n/1000).toLocaleString('fr-FR',{maximumFractionDigits:2})+' Md€':
  n.toLocaleString('fr-FR',{maximumFractionDigits:n<10?1:0})+' M€';
const num=n=>Math.round(n).toLocaleString('fr-FR');
const trips=n=>n===0?'0':n<100?'< 100':num(Math.round(n/100)*100);
const labels={Metro:'Métro',Transilien:'Transilien',RER:'RER',Tramway:'Tramway'};
const colors={surface:'#0b8d78',air:'#306bcb',tunnel:'#9451ca'};
const preferences=new Map();

function drawProfile(card,t,add) {
  if(!t.heights.length || t.heights.includes(null)) return;
  const min=Math.min(...t.heights), max=Math.max(...t.heights);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 280 42');svg.setAttribute('aria-hidden','true');
  const poly=document.createElementNS(svg.namespaceURI,'polyline');
  poly.setAttribute('points',t.heights.map((z,i)=>[2+276*i/(t.heights.length-1),38-33*(z-min)/Math.max(10,max-min)].join(',')).join(' '));
  poly.setAttribute('stroke','currentColor');poly.setAttribute('stroke-width',2.3);poly.setAttribute('fill','none');
  svg.append(poly);card.append(svg);
  add(card,'span','Sol IGN · '+num(min)+' à '+num(max)+' m'+(t.grade===null?'':' · max. sur 250 m ≈ '+t.grade.toFixed(1).replace('.',',')+' %'));
}

export function scenarios({host,line,result,radius,add,map,closeMobile,overlay,record}) {
  const {segments,stops,length}=result;
  const mode=line.mode, cacheKey=JSON.stringify([line.id,mode,line.extension,line.stops,line.branches]);
  let cfg=preferences.get(cacheKey)||assumptions(mode);
  const options=segments.map(s=>insertion(s,mode));
  const panel=add(host,'section','','simulator');
  const summary=add(panel,'div','','estimate');
  const initial=trafficFit(mode,radius);
  const enriched=result.employment?trafficFit(mode,radius,true):null;
  const evidenceModel=()=>enriched && (cfg.useJobs??(mode==='Metro'||radius===800))?enriched:initial;
  const refreshBalance=balanceView({panel,add,line,radius,result,record});
  const evidence=add(panel,'details','','evidence');
  const controls=add(panel,'details','','parameters');
  add(controls,'summary','Modifier les hypothèses');
  const form=add(controls,'form');
  form.onsubmit=e=>e.preventDefault();
  const routes=add(panel,'details','','profiles');
  add(routes,'summary','Contraintes par tronçon ('+segments.length+')');
  add(routes,'p','Profils du sol, échelles verticales propres à chaque tronçon. Pentes calculées sur des fenêtres de 250 et 500 m. Ce ne sont pas les pentes des voies.');
  const highlight=L.layerGroup().addTo(overlay);
  for(const [i,s] of segments.entries()) {
    const {type,reason,warnings}=options[i];
    const card=add(routes,'article','','profile');
    card.style.setProperty('--route',colors[type]||'#758292');
    const locate=add(card,'button',s.a.name+' → '+s.b.name+' ↗');
    locate.type='button';
    locate.onclick=()=>{
      const pair=[s.a,s.b].map(p=>[p.lat,p.lng]);
      highlight.clearLayers();
      L.polyline(pair,{interactive:false,weight:19,color:colors[type]||'#758292',opacity:.36}).addTo(highlight);
      map.fitBounds(pair,{padding:[70,70],maxZoom:16});closeMobile();
    };
    add(card,'strong',(types[type]||'À arbitrer')+' · '+num(s.size)+' m');
    drawProfile(card,s.terrain,add);
    add(card,'p',reason);
    if(warnings.length) add(card,'p',warnings.join(' '),'precaution');
  }
  routes.addEventListener('toggle',()=>{if(!routes.open)highlight.clearLayers();});

  function update() {
    summary.replaceChildren();
    const projection=demand(result,cfg);
    const estimates=variants(result,options,cfg);
    const choice=cfg.variant,selected=estimates[choice];
    add(summary,'div',labels[mode]+' · mode saisi','eyebrow');
    add(summary,'h3','Scénarios de pré-étude');
    add(summary,'p','Insertion à étudier. Il manque notamment les emprises, les sondages et la charge en pointe. Le terrain seul ne permet pas de trancher.');
    const box=add(summary,'div','','figures');
    function metric(title,central,range) {
      const row=add(box,'div');add(row,'span',title);add(row,'strong',central);add(row,'span',range);
    }
    const tuned=cfg.benchmarks[choice];
    const byMode=references.filter(r=>r.mode===mode);
    const defaults=assumptions(mode);
    const standard=JSON.stringify(defaults.rates)===JSON.stringify(cfg.rates);
    const traffic=evidenceModel();
    const reason=trafficSupport(result,traffic);
    const estimate=reason||!cfg.showAnalogy?null:mode==='Metro'&&traffic.jobs?
      estimateMetro(result,radius,cfg):validations(result,traffic,cfg);
    const measured=mode==='Metro'?'Entrées / jour':'Validations / jour';
    metric('Travaux HT',selected?money(selected.mid):'À préciser',selected?types[choice]+' · simulation':'Aucune insertion retenue');
    metric(traffic?measured:'Fréquentation',estimate?trips(estimate.mid):'n.d.',
      estimate?'Test · '+trips(estimate.low)+' – '+trips(estimate.high):reason?'Hors modèle':'Sur hypothèse');
    if(selected){
      const sites=byMode.filter(r=>r.type===choice);
      const within=key=>value=>value>=Math.min(...sites.map(r=>r[key])) && value<=Math.max(...sites.map(r=>r[key]));
      const local=tuned&&within('km')(length*cfg.lengthFactor/100000)&&within('stops')(stops.length);
      add(summary,'p',(local&&standard?'Barème dans la plage des trois références, prestations différentes.':!standard?'Prix modifiés à la main.':'Extrapolation ou références insuffisantes.')+' '+money(selected.track)+' pour le linéaire + '+money(selected.platforms)+' au forfait pour '+stops.length+' arrêt(s). Ces forfaits ne ventilent pas les lots réels. Hors rames et inflation future.');
    }
    if(!estimate)add(summary,'p',reason||(cfg.showAnalogy?'Bassin inexploitable. Aucun volume publié.':'Pas de prévision validée. Simulation par analogie disponible dans « Modifier les hypothèses ».'),'benchmark');
    else {
      add(summary,'p','Simulation par analogie IDFM 2025 · '+traffic.tests.length+
        (mode==='Metro'?' prolongements. Entrées directes, hors correspondances internes.':' lignes complètes. Validations embarquées, sans correction de la non-validation.')+
        ' En semaine. Enveloppe exploratoire sans probabilité de couverture.','benchmark');
      if(mode==='Metro'){
        const detail=estimate.model?metroLabels[estimate.model]+'. Emplois répartis uniformément par commune. ':'Résidents seuls. ';
        const note=radius===500?'Le choix varie fortement selon la ligne écartée.':radius===1000?'Les emplois reçoivent un demi-poids dans le réglage de référence.':'Sur trois phases M3 et M9 réservées, erreur médiane de 31 % et une seule observation dans l’enveloppe.';
        add(summary,'p',detail+(estimate.model?note:'Variante de sensibilité, hors contrôle du modèle retenu.'));
      }else add(summary,'p',(traffic.jobs?'Avec emplois. ':'Résidents seuls. ')+'À 800 m avec emplois, 5 lignes sur 7 dans l’enveloppe de contrôle. Le T1 est hors domaine. Aucun prolongement de tram validé.');
    }
    if(projection&&cfg.showEGT)add(summary,'p','Simulation EGT indépendante · '+trips(projection.mid)+' voyages par jour ('+trips(projection.low)+' à '+trips(projection.high)+'). Captation postulée, sans validation externe. Ne pas additionner aux entrées.');
    else if(cfg.showEGT)add(summary,'p','Couverture insuffisante pour la simulation résidentielle.');
    evidence.replaceChildren();
    add(evidence,'summary','Références et précision des tests');
    const info=add(evidence,'a','Méthode et sources ↗');
    info.href='https://github.com/nlz-adm/transitlab-idf/blob/main/docs/AUDIT_BETA9.md';
    info.target='_blank';info.rel='noopener';
    add(evidence,'p','Coûts ramenés à décembre 2025 avec l’index TP01. Les longueurs et prestations ne sont pas strictement équivalentes.');
    const prices=add(evidence,'a','Lots, foncier, rames et contrôles par ouvrage ↗');
    prices.href='https://github.com/nlz-adm/transitlab-idf/blob/main/docs/VALIDATION_COUTS.md';
    prices.target='_blank';prices.rel='noopener';
    if(!traffic)add(evidence,'p','Les tests suburbains concernent des gares existantes. Ils ne valident pas les entrées d’un projet neuf.');
    for(const r of byMode) {
      const row=add(evidence,'a',r.key+' · '+money(equivalent(r))+' · '+r.km.toLocaleString('fr-FR')+' km ↗','sourceRow');
      row.href=r.url;row.target='_blank';row.rel='noopener';
      add(row,'span',r.place);
    }
    for(const [type,stats] of Object.entries(cfg.benchmarks)) {
      add(evidence,'p',types[type]+' · erreur absolue médiane du barème initial '+num(100*stats.priorError)+' %, contre '+num(100*stats.error)+' % en recalant chaque projet sur les deux autres. Les écarts historiques ne bornent pas un devis futur.');
    }
    if(!Object.keys(cfg.benchmarks).length) add(evidence,'p','Moins de trois références comparables. Les prix de ce mode restent des hypothèses.');
    if(traffic) {
      add(evidence,'strong','Référence bêta 8 · validations par jour de semaine');
      if(enriched)add(evidence,'p','À '+num(radius)+' m, l’erreur médiane sur les '+traffic.tests.length+' exemples passe de '+(Math.round(initial.error*1000)/10).toLocaleString('fr-FR')+' % avec les résidents seuls à '+(Math.round(enriched.error*1000)/10).toLocaleString('fr-FR')+' % en incluant les emplois. Échantillon exploratoire, sans garantie sur un nouveau projet.');
      if(mode==='Tramway')add(evidence,'p','Emplois proposés uniquement par défaut à 800 m. T8 possède des branches. T3a et T3b écartés car des arrêts ne sont pas localisés dans les IRIS.');
      const more=add(evidence,'a','Essais avec emplois et correspondances ↗');
      more.href='https://github.com/nlz-adm/transitlab-idf/blob/main/docs/MOBILITES.md';
      more.target='_blank';more.rel='noopener';
      add(evidence,'p','Médiane des jours complets en 2025. Chaque test retire la ligne entière avant estimation. L’enveloppe reprend aussi les variations de réglage en retirant successivement chaque ligne. Les tests sont internes au jeu de réglage.');
      const grid=add(evidence,'table');
      const row=add(add(grid,'thead'),'tr');
      for(const field of ['Projet','Observé','Test','Jours']) add(row,'th',field);
      const body=add(grid,'tbody');
      for(const t of traffic.tests) {
        const tr=add(body,'tr');
        add(tr,'th',t.key);add(tr,'td',num(t.target));add(tr,'td',num(t.predicted));add(tr,'td',num(t.days));
      }
      add(evidence,'p','© Île-de-France Mobilités · ODbL 1.0. Les références ne suivent pas les modifications manuelles des hypothèses.');
    }
    const table=add(summary,'table');
    const head=add(table,'thead'), tr=add(head,'tr');
    for(const label of ['Hypothèse','Barème HT','Sensibilité']) add(tr,'th',label);
    const body=add(table,'tbody');
    for(const [type,estimate] of Object.entries(estimates)) {
      const row=add(body,'tr','','scenario'+(type===choice?' preferred':''));
      const label=add(row,'th',types[type]||'Mixte');
      label.scope='row';
      const show=!!cfg.benchmarks[type]||type===choice;
      add(row,'td',show?money(estimate.mid):'n.d.');
      add(row,'td',show?money(estimate.low)+' – '+money(estimate.high):'Sans base');
    }
    add(summary,'p','Prix constants de 2025. Les variations de prix testent une hypothèse. Ce ne sont pas des bornes de devis.','foot');
    if(mode==='Tramway')add(summary,'p','Contrôle externe · le T2 Nord a coûté environ 2,1 fois le barème de surface.','benchmark');
    refreshBalance({capex:selected,label:types[choice],lengthFactor:cfg.lengthFactor});
  }
  function fields() {
    form.replaceChildren();
    const controls=[];
    const field=(parent,title,value,min,max,set,step=1)=>{
      const label=add(parent,'label',title);
      const input=add(label,'input');
      input.type='number'; input.required=true; input.min=min; input.max=max; input.step=step; input.value=value;
      controls.push([input,set]);
    };
    add(form,'strong','Travaux · '+labels[mode]);
    const variant=add(form,'label','Insertion simulée');
    const select=add(variant,'select');
    for(const [k,v] of Object.entries({'':'Sans choix',...types}))add(select,'option',v).value=k;
    select.value=cfg.variant||'';
    add(form,'p','Choix manuel pour le bilan. Les prix en M€ HT sans références sont des hypothèses à remplacer par un devis. Le test de sensibilité inclut les écarts du barème historique.');
    for(const [type,[perKm,perStop]] of Object.entries(cfg.rates)) {
      const group=add(form,'div','','priceGroup');
      add(group,'span',types[type]);
      field(group,types[type]+' / km',perKm,1,2000,n=>cfg.rates[type][0]=n,.5);
      field(group,types[type]+' / arrêt',perStop,0,1000,n=>cfg.rates[type][1]=n,.5);
    }
    field(form,'Longueur retenue (% du tracé direct)',cfg.lengthFactor,100,200,n=>cfg.lengthFactor=n);
    field(form,'Variation de prix testée (± %)',cfg.spread,0,100,n=>cfg.spread=n);
    if(initial) {
      add(form,'strong','Validations · référence IDFM 2025');
      const analogy=add(add(form,'label','Simuler par analogie'),'input');
      analogy.type='checkbox';analogy.checked=!!cfg.showAnalogy;
      controls.push([analogy,()=>cfg.showAnalogy=analogy.checked]);
      if(enriched) {
        const option=add(form,'label','Inclure les emplois salariés');
        const input=add(option,'input');input.type='checkbox';input.checked=cfg.useJobs??(mode==='Metro'||radius===800);
        controls.push([input,()=>cfg.useJobs=input.checked]);
      }
      field(form,'Demande relative (% de la référence)',cfg.intensity,0,300,n=>cfg.intensity=n);
      add(form,'p',mode==='Metro'&&radius===500?'À 500 m avec emplois, le modèle conserve toutes les zones. La captation ne modifie alors que le scénario résidentiel.':'La captation relative des zones déjà desservies agit sur les deux calculs.');
    }
    add(form,'strong','Scénario résidentiel de voyages');
    const toggle=add(add(form,'label','Simuler la captation EGT'),'input');
    toggle.type='checkbox';toggle.checked=!!cfg.showEGT;
    add(form,'p','Base EGT H2020 selon le lieu de résidence. Les scénarios bas et haut font varier la captation de moitié autour du scénario central.');
    field(form,'Part de la population de 6 ans et plus (%)',cfg.age,0,100,n=>cfg.age=n);
    field(form,'Part des déplacements en transports collectifs captée (%)',cfg.capture,0,100,n=>cfg.capture=n);
    field(form,'Captation relative si déjà desservi (%)',cfg.overlap,0,100,n=>cfg.overlap=n);
    field(form,'Voyages externes et correspondances / jour',cfg.other,0,1000000,n=>cfg.other=n);
    const message=add(form,'p','','error');
    message.setAttribute('role','status');
    form.oninput=()=>{
      if(!form.checkValidity()) {message.textContent='Valeur hors limites. Les résultats gardent les dernières hypothèses valides.';return;}
      message.textContent='Résultats actualisés.';
      for(const [input,set] of controls) set(input.valueAsNumber);
      cfg.variant=select.value;cfg.showEGT=toggle.checked;
      preferences.set(cacheKey,cfg);update();
    };
    const reset=add(form,'button','Rétablir les hypothèses','button small');
    reset.type='button';
    reset.onclick=()=>{cfg=assumptions(mode);preferences.delete(cacheKey);fields();update();};
  }
  update();fields();
}
