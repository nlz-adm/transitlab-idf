import {estimateMetro,names as metroLabels} from './beta-metro.js?v=14';
import {references,equivalent,trafficFit,validations,trafficSupport} from './beta-calibration.js?v=14';
import {types,assumptions,variants,demand} from './beta-scenarios.js?v=14';
import {insertion} from './beta-terrain.js?v=14';
import {balanceView} from './beta-balance.js?v=14';
import {fieldPriority,groundDetail,reviewOptions} from './beta-arbitrage.js?v=14';
import {decisionView} from './beta-arbitrage-view.js?v=14';
import {orient,screen} from './beta-orientation.js?v=14';
import {encodeDossier,decodeDossier,loadDossier,saveDossier} from './beta-dossier.js?v=14';
import {servicePlan,serviceDefaults} from './beta-service.js?v=14';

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
  const fresh=()=>({...assumptions(mode),files:{},balances:{},variant:''});
  const storageKey='transitlab-beta-dossier:'+cacheKey;
  const restored=preferences.get(cacheKey)?null:loadDossier(localStorage,storageKey);
  let cfg=preferences.get(cacheKey)||(restored?{...fresh(),...restored,
    rates:{...fresh().rates,...restored.rates}}:fresh());
  const persist=()=>{preferences.set(cacheKey,cfg);saveDossier(localStorage,storageKey,cfg);};
  const baseOptions=segments.map(s=>insertion(s,mode));
  const options=()=>baseOptions.map((o,i)=>({...o,type:cfg.segmentInsertions?.[i]||null}));
  const panel=add(host,'section','','simulator');
  function change(type){
    cfg.variant=type;
    persist();
    update();
  }
  const decision=decisionView({panel,add,line,result,change});
  const summary=add(panel,'div','','estimate');
  const initial=trafficFit(mode,radius);
  const enriched=result.employment?trafficFit(mode,radius,true):null;
  const evidenceModel=()=>enriched && (cfg.useJobs??(mode==='Metro'||radius===800))?enriched:initial;
  const refreshBalance=balanceView({panel,add,line,radius,result,record,onChange(type,settings){
    cfg.balances[type]=settings;
    change(type);
  }});
  const evidence=add(panel,'details','','evidence');
  const controls=add(panel,'details','','parameters');
  add(controls,'summary','Modifier les hypothèses');
  const form=add(controls,'form');
  form.onsubmit=e=>e.preventDefault();
  const dossierBox=add(panel,'details','','dossier-export');
  add(dossierBox,'summary','Dossier · sauvegarde, export et import');
  add(dossierBox,'p','Avis, devis, bilans et hypothèses sont sauvegardés dans ce navigateur pour cette ligne. L’export JSON permet de les archiver ou de les transférer ; l’import remplace le dossier courant de la ligne.');
  const exportButton=add(dossierBox,'button','Exporter le dossier JSON','button small');
  exportButton.type='button';
  exportButton.onclick=()=>{
    const blob=new Blob([JSON.stringify(encodeDossier(cfg),null,2)],{type:'application/json'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download='transitlab-dossier.json';
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const importLabel=add(dossierBox,'label','Importer un dossier JSON');
  const importInput=add(importLabel,'input');
  importInput.type='file';importInput.accept='application/json,.json';
  const dossierStatus=add(dossierBox,'p','','error');
  dossierStatus.setAttribute('role','status');
  importInput.onchange=async()=>{
    try{
      const data=decodeDossier(JSON.parse(await importInput.files[0].text()));
      if(!data)throw Error('format');
      cfg={...fresh(),...data,rates:{...fresh().rates,...data.rates}};
      persist();fields();update();
      dossierStatus.textContent='Dossier importé.';
    }catch{dossierStatus.textContent='Fichier de dossier invalide ou version non prise en charge.';}
  };
  const routes=add(panel,'details','','profiles');
  panel.insertBefore(routes,summary);
  add(routes,'summary','Contraintes par tronçon ('+segments.length+')');
  add(routes,'p','Profils du sol, échelles verticales propres à chaque tronçon. Pentes calculées sur des fenêtres de 250 et 500 m. Ce ne sont pas les pentes des voies.');
  const highlight=L.layerGroup().addTo(overlay);
  for(const [i,s] of segments.entries()) {
    const {reason,warnings}=baseOptions[i];
    const type=cfg.segmentInsertions?.[i]||null;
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
    const insertionLabel=add(card,'label','Insertion retenue pour ce tronçon');
    const insertionSelect=add(insertionLabel,'select');
    for(const [value,label] of [['','Non précisée'],...Object.entries(types)]){
      const option=add(insertionSelect,'option',label);
      option.value=value;
    }
    insertionSelect.value=type||'';
    insertionSelect.onchange=()=>{
      cfg.segmentInsertions=segments.map((_,j)=>cfg.segmentInsertions?.[j]||null);
      cfg.segmentInsertions[i]=insertionSelect.value||null;
      card.style.setProperty('--route',colors[insertionSelect.value]||'#758292');
      persist();update();
    };
    const priority=fieldPriority(s);
    const analysis=screen(s,mode);
    add(card,'strong',priority.title+' · '+num(s.size)+' m');
    add(card,'p',analysis.action);
    if(s.built?.complete)add(card,'p','Axe dans une maille bâtie · '+num(s.built.axis)+' m. Présence sur les trois axes · '+num(s.built.persistent)+' m.');
    else add(card,'p','Couverture du bâti incomplète.');
    drawProfile(card,s.terrain,add);
    add(card,'p',groundDetail(s)+priority.action+' '+reason);
    if(warnings.length) add(card,'p',warnings.join(' '),'precaution');
  }
  routes.addEventListener('toggle',()=>{if(!routes.open)highlight.clearLayers();});

  function update() {
    summary.replaceChildren();
    const projection=demand(result,cfg);
    const estimates=variants(result,options(),cfg);
    const simulations=Object.fromEntries(Object.keys(cfg.benchmarks).map(k=>[k,estimates[k]]));
    const rows=reviewOptions(cfg.files,cfg.balances,cfg.invalid?{}:simulations);
    const auto=orient(result,mode,rows,cfg.lengthFactor);
    const choice=decision(cfg,rows,auto),price=rows.find(r=>r.type===choice)?.price;
    const selected=cfg.invalid?null:price?.cost;
    const quoted=price?.kind==='quote';
    add(summary,'div',labels[mode]+' · mode saisi','eyebrow');
    add(summary,'h3','Coûts et fréquentation');
    const box=add(summary,'div','','figures');
    function metric(title,central,range) {
      const row=add(box,'div');add(row,'span',title);add(row,'strong',central);add(row,'span',range);
    }
    const byMode=references.filter(r=>r.mode===mode);
    const defaults=assumptions(mode);
    const standard=type=>JSON.stringify(defaults.rates[type])===JSON.stringify(cfg.rates[type]);
    function local(type){
      const sites=byMode.filter(r=>r.type===type);
      const within=(key,x)=>x>=Math.min(...sites.map(r=>r[key]))&&x<=Math.max(...sites.map(r=>r[key]));
      return !!cfg.benchmarks[type]&&!result.branched&&(mode!=='Metro'||!!result.extension)&&
        within('km',length*cfg.lengthFactor/100000)&&within('stops',stops.length);
    }
    const traffic=evidenceModel();
    const reason=trafficSupport(result,traffic);
    const estimate=reason||!cfg.showAnalogy?null:mode==='Metro'&&traffic.jobs?
      estimateMetro(result,radius,cfg):validations(result,traffic,cfg);
    const measured=mode==='Metro'?'Entrées / jour':'Validations / jour';
    metric('Travaux HT',selected?money(selected.mid):'À préciser',selected?types[choice]+(quoted?' · devis saisi':' · barème simulé'):choice?'Total indisponible':'Pas de total fiable');
    metric(traffic?measured:'Fréquentation',estimate?trips(estimate.mid):'n.d.',
      estimate?'Test · '+trips(estimate.low)+' – '+trips(estimate.high):reason?'Hors modèle':'Sur hypothèse');
    if(estimates.mix){
      const used=[...new Set(options().map(o=>o.type))];
      const calibrated=used.every(t=>cfg.benchmarks[t]);
      add(summary,'p','Insertion mixte saisie par tronçon ('+used.map(t=>types[t]).join(', ')+') · '+
        money(estimates.mix.mid)+' ('+money(estimates.mix.low)+' – '+money(estimates.mix.high)+'), hors rames. '+
        (calibrated?'Barèmes des insertions utilisées.':'Au moins une insertion sans barème : hypothèse de travail, pas un chiffrage validé.')+
        ' Rampes de transition entre insertions non chiffrées séparément.','benchmark');
    }else if(options().some(o=>o.type)&&!options().every(o=>o.type)){
      add(summary,'p','Insertion précisée sur une partie des tronçons seulement : le total mixte exige une insertion par tronçon.','benchmark');
    }
    const service=servicePlan({lengthM:length*cfg.lengthFactor/100,mode,
      headwayMin:cfg.headwayMin,speedKmh:cfg.speedKmh,
      branches:result.branched?(line.branches?.length||2):1});
    if(service)add(summary,'p','Service dimensionné à titre indicatif · intervalle de pointe '+
      service.headwayMin.toLocaleString('fr-FR')+' min ('+Math.round(service.trainsPerHour)+' rames/h/sens), vitesse commerciale '+
      service.speedKmh.toLocaleString('fr-FR')+' km/h, aller simple ≈ '+Math.round(service.oneWayMin)+' min, cycle ≈ '+
      Math.round(service.cycleMin)+' min retournements inclus. Parc : '+service.inService+' rames en ligne + '+
      service.reserve+' de réserve = '+service.fleet+' rames. Matériel roulant ≈ '+money(service.rollingStock[0])+' – '+
      money(service.rollingStock[1])+' ('+service.trainNote+'), capacité de dépôt à prévoir ≈ '+money(service.depotCapacity)+
      '. Ordres de grandeur du registre matériel roulant et dépôts, bases de prix hétérogènes, hors coût d’infrastructure ci-dessus et hors renouvellement. Pour un prolongement, le parc réel dépend du service existant.'+
      (service.branches>1?' Projet à branches : en alternance régulière, l’intervalle par branche ressort à environ '+
        service.branchHeadwayMin.toLocaleString('fr-FR')+' min ; le parc ci-dessus suppose la longueur totale exploitée à l’intervalle de pointe, borne haute à affiner par branche.':''),'benchmark');
    if(selected&&quoted)add(summary,'p','Devis total saisi, hors rames. Le facteur de longueur ne modifie pas ce total.'+(price.comparable?'':' Source ou périmètre à confirmer.'));
    if(selected&&!quoted){
      add(summary,'p',(local(choice)&&standard(choice)?'Barème dans la plage des trois références, prestations différentes.':!standard(choice)?'Prix modifiés à la main.':'Extrapolation hors du domaine des trois références.')+' '+money(selected.track)+' pour le linéaire + '+money(selected.platforms)+' au forfait pour '+stops.length+' arrêt(s). Ces forfaits ne ventilent pas les lots réels. Hors rames et inflation future.');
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
    for(const label of ['Insertion','Total HT','Fourchette']) add(tr,'th',label);
    const body=add(table,'tbody');
    for(const {type,price} of rows) {
      const row=add(body,'tr','','scenario'+(type===choice?' preferred':''));
      const label=add(row,'th',types[type]);
      label.scope='row';
      const estimate=cfg.invalid?null:price.cost;
      const origin=price.kind==='quote'?'devis':!standard(type)?'test manuel':local(type)?'test':'test extrapolé';
      add(row,'td',estimate?money(estimate.mid)+' · '+origin:'n.d.');
      add(row,'td',estimate?money(estimate.low)+' – '+money(estimate.high):price.kind==='invalid'?'À corriger':'Sans barème');
    }
    add(summary,'p','Ces totaux incluent des arrêts. Le comparatif automatique des ouvrages est présenté séparément.');
    add(summary,'p','Devis en € HT de décembre 2025, hors rames. Les tests de barème sont exploratoires, sans probabilité de couverture et exclus de l’arbitrage.','foot');
    const chosen=rows.find(r=>r.type===choice);
    if(chosen?.tech.state==='excluded')add(summary,'p','Insertion écartée selon l’avis saisi. Son bilan reste consultable pour comparaison.','benchmark');
    if(mode==='Tramway')add(summary,'p','Contrôle externe · le T2 Nord a coûté environ 2,1 fois le barème de surface.','benchmark');
    refreshBalance({capex:selected,label:types[choice],lengthFactor:cfg.lengthFactor,type:choice,balances:cfg.balances,quoted});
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
    add(form,'p','Seuls les barèmes avec trois références peuvent être simulés. Pour les autres variantes, utiliser « Avis technique et devis ». Le facteur de longueur est commun aux barèmes et aux charges par km.');
    for(const [type,[perKm,perStop]] of Object.entries(cfg.rates)) {
      if(!cfg.benchmarks[type])continue;
      const group=add(form,'div','','priceGroup');
      add(group,'span',types[type]);
      field(group,types[type]+' / km',perKm,1,2000,n=>cfg.rates[type][0]=n,.5);
      field(group,types[type]+' / arrêt',perStop,0,1000,n=>cfg.rates[type][1]=n,.5);
    }
    field(form,'Longueur retenue (% du tracé direct)',cfg.lengthFactor,100,200,n=>cfg.lengthFactor=n);
    add(form,'strong','Service de pointe');
    field(form,'Intervalle de pointe (min)',cfg.headwayMin??serviceDefaults[mode].headwayMin,1,60,n=>cfg.headwayMin=n,.5);
    field(form,'Vitesse commerciale (km/h)',cfg.speedKmh??serviceDefaults[mode].speedKmh,5,100,n=>cfg.speedKmh=n);
    if(Object.keys(cfg.benchmarks).length)field(form,'Variation de prix testée (± %)',cfg.spread,0,100,n=>cfg.spread=n);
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
      cfg.invalid=!form.checkValidity();
      if(cfg.invalid){message.textContent='Valeur hors limites. Corriger avant de chiffrer.';update();return;}
      message.textContent='Résultats actualisés.';
      for(const [input,set] of controls) set(input.valueAsNumber);
      cfg.showEGT=toggle.checked;
      persist();update();
    };
    const reset=add(form,'button','Rétablir les hypothèses','button small');
    reset.type='button';
    reset.onclick=()=>{
      cfg={...fresh(),variant:cfg.variant,files:cfg.files,balances:cfg.balances};
      persist();fields();update();
    };
  }
  update();fields();
}
