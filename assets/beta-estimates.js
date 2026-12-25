import {references,equivalent,trafficFit,validations} from './beta-calibration.js?v=4';
import {types,assumptions,variants,demand} from './beta-scenarios.js?v=3';
import {insertion} from './beta-terrain.js?v=2';
import {computeSocioEco,estimateTimeSaving,socioDefaults} from './beta-socioeco.js?v=1';

const money=n=>n>=1000?(n/1000).toLocaleString('fr-FR',{maximumFractionDigits:2})+' Md€':
  n.toLocaleString('fr-FR',{maximumFractionDigits:n<10?1:0})+' M€';
const signedMoney=n=>(n>0?'+':n<0?'−':'')+money(Math.abs(n));
const num=n=>Math.round(n).toLocaleString('fr-FR');
const trips=n=>n===0?'0':n<100?'< 100':num(Math.round(n/100)*100);
const labels={Metro:'Métro',Transilien:'Transilien',RER:'RER',Tramway:'Tramway'};
const colors={surface:'#0b8d78',air:'#306bcb',tunnel:'#9451ca'};
const preferences=new Map();
const socioPreferences=new Map();

function drawProfile(card,t,add) {
  if(!t.heights.length || t.heights.includes(null)) return;
  const min=Math.min(...t.heights), max=Math.max(...t.heights);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 280 42');svg.setAttribute('aria-hidden','true');
  const poly=document.createElementNS(svg.namespaceURI,'polyline');
  poly.setAttribute('points',t.heights.map((z,i)=>[2+276*i/(t.heights.length-1),38-33*(z-min)/Math.max(10,max-min)].join(',')).join(' '));
  poly.setAttribute('stroke','currentColor');poly.setAttribute('stroke-width',2.3);poly.setAttribute('fill','none');
  svg.append(poly);card.append(svg);
  add(card,'span','Sol IGN · '+num(min)+' à '+num(max)+' m'+(t.grade===null?'':' · pente max. ≈ '+t.grade.toFixed(1).replace('.',',')+' %'));
}

export function scenarios({host,line,result,radius,add,map,closeMobile,overlay}) {
  const {segments,stops,length}=result;
  const mode=line.mode, cacheKey=line.id+'|'+mode;
  let cfg=preferences.get(cacheKey)||assumptions(mode);
  let socioCfg=socioPreferences.get(cacheKey)||socioDefaults(mode);
  const options=segments.map(s=>insertion(s,mode));
  const distinct=new Set(options.map(o=>o.type));
  const choice=distinct.has(null)?null:distinct.size===1?options[0].type:'mix';
  const ref=choice || (mode==='Metro'?'tunnel':'surface');
  const panel=add(host,'section','','simulator');
  const summary=add(panel,'div','','estimate');
  const initial=trafficFit(mode,radius);
  const enriched=mode==='Metro'&&result.employment?trafficFit(mode,radius,true):null;
  const evidenceModel=()=>enriched && cfg.useJobs!==false?enriched:initial;
  const socioPanel=add(panel,'details','','socioeco');
  socioPanel.open=true;
  add(socioPanel,'summary','Bilan socio-économique (exploratoire)');
  const socioBody=add(socioPanel,'div');
  const socioControls=add(socioPanel,'form');
  socioControls.onsubmit=e=>e.preventDefault();
  const evidence=add(panel,'details','','evidence');
  const controls=add(panel,'details','','parameters');
  add(controls,'summary','Modifier les hypothèses');
  const form=add(controls,'form');
  form.onsubmit=e=>e.preventDefault();
  const routes=add(panel,'details','','profiles');
  add(routes,'summary','Terrain et choix par tronçon ('+segments.length+')');
  add(routes,'p','Profils du sol, échelles verticales propres à chaque tronçon. Pentes calculées sur au moins 250 m. Ce ne sont pas les pentes des voies.');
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
    const selected=estimates[ref];
    add(summary,'div',labels[mode]+' · '+(choice?'Option à étudier':'Choix à préciser'),'eyebrow');
    add(summary,'h3',choice==='mix'?'Tracé mixte':types[choice] || 'Terrain à compléter');
    if(choice==='mix') {
      const parts=Object.keys(types).filter(k=>distinct.has(k)).map(k=>{
        const m=segments.reduce((n,s,i)=>n+(options[i].type===k?s.size:0),0);
        return types[k]+' '+num(m)+' m';
      });
      add(summary,'p',parts.join(' · ')+'. Vérifier les transitions et les rampes, hors chiffrage.');
    } else if(!choice) add(summary,'p','Arbitrage incomplet. Budget de comparaison en '+types[ref].toLowerCase()+'.');
    else add(summary,'p',options[0].reason);
    const box=add(summary,'div','','figures');
    function metric(title,central,range) {
      const row=add(box,'div');add(row,'span',title);add(row,'strong',central);add(row,'span',range);
    }
    const tuned=cfg.benchmarks[ref];
    const byMode=references.filter(r=>r.mode===mode);
    const defaults=assumptions(mode);
    const standard=JSON.stringify(defaults.rates)===JSON.stringify(cfg.rates);
    const traffic=evidenceModel();
    const estimate=validations(result,traffic,cfg);
    const measured=mode==='Metro'?'Entrées / jour':'Validations / jour';
    metric('Travaux HT',money(selected.mid),money(selected.low)+' – '+money(selected.high));
    metric(traffic?measured:'Voyages / jour',traffic?(estimate?trips(estimate.mid):'n.d.'):projection?trips(projection.mid):'n.d.',
      traffic?(estimate?trips(estimate.low)+' – '+trips(estimate.high):'Base insuffisante'):projection?trips(projection.low)+' – '+trips(projection.high):'Couverture partielle');
    if(tuned) {
      const central=variants(result,options,{...defaults,lengthFactor:cfg.lengthFactor})[ref].mid;
      add(summary,'p','Repère des 3 chantiers · '+money(central*tuned.ratio)+' en prix de décembre 2025. '+(standard?'Scénario initial conservé car plus précis lors du test.':'Prix personnalisés. Le repère reste indépendant.'),'benchmark');
    } else add(summary,'p','Coût de scénario · '+(choice==='mix'?'Combinaison sans référence globale comparable.':'Pas assez de chantiers comparables pour étalonner cette variante.'));
    add(summary,'p',money(selected.track)+' de ligne + '+money(selected.platforms)+' pour '+stops.length+' arrêt'+(stops.length>1?'s':'')+'. Hors rames et inflation future. Les dépenses annexes varient selon les projets.');
    if(traffic) {
      add(summary,'p','IDFM 2025 · '+traffic.tests.length+(mode==='Metro'?' prolongements. Entrées directes aux nouveaux arrêts, hors correspondances internes.':' lignes complètes. Validations embarquées, sans correction de la non-validation.')+' Lundi à vendredi. À '+num(radius)+' m, l’erreur médiane du test atteint '+num(100*traffic.error)+' %.');
      if(mode==='Metro')add(summary,'p',traffic.jobs?'Le calcul tient compte des emplois salariés répartis uniformément dans chaque commune. Leur emplacement exact reste inconnu.':enriched?'Calcul sur les résidents seuls.':'Base résidentielle seule, données d’emploi incomplètes.');
      const counts=traffic.tests.map(t=>t.count);
      if(stops.length<Math.min(...counts)||stops.length>Math.max(...counts)||mode==='Tramway'&&line.extension||mode==='Metro'&&!line.extension) {
        add(summary,'p','Extrapolation · Les références diffèrent de ce projet par leur taille ou par leur nature.','benchmark');
      }
    }
    add(summary,'p',projection?'Scénario de voyages distinct · '+trips(projection.mid)+' par jour de semaine ('+trips(projection.low)+' à '+trips(projection.high)+'), selon les déplacements des résidents'+(cfg.other?' et les apports saisis':'')+'. '+(traffic?'Ne pas ajouter aux validations.':'Aucun étalonnage disponible pour ce mode.'):'Projection résidentielle indisponible sur ce périmètre.');
    evidence.replaceChildren();
    add(evidence,'summary','Références et précision des tests');
    const info=add(evidence,'a','Méthode et sources ↗');
    info.href='https://github.com/nlz-adm/transitlab-idf/blob/main/docs/ETALONNAGE.md';
    info.target='_blank';info.rel='noopener';
    add(evidence,'p','Coûts ramenés à décembre 2025 avec l’index TP01. Les longueurs et prestations ne sont pas strictement équivalentes.');
    for(const r of byMode) {
      const row=add(evidence,'a',r.key+' · '+money(equivalent(r))+' · '+r.km.toLocaleString('fr-FR')+' km ↗','sourceRow');
      row.href=r.url;row.target='_blank';row.rel='noopener';
      add(row,'span',r.place);
    }
    for(const [type,stats] of Object.entries(cfg.benchmarks)) {
      add(evidence,'p',types[type]+' · erreur absolue médiane du barème initial '+num(100*stats.priorError)+' %, contre '+num(100*stats.error)+' % en recalant chaque projet sur les deux autres. La fourchette inclut les écarts historiques.');
    }
    if(!Object.keys(cfg.benchmarks).length) add(evidence,'p','Moins de trois références comparables. Les prix de ce mode restent des hypothèses.');
    if(traffic) {
      add(evidence,'strong','Validations par jour de semaine');
      if(enriched)add(evidence,'p','À '+num(radius)+' m, l’erreur médiane sur les huit exemples passe de '+(Math.round(initial.error*1000)/10).toLocaleString('fr-FR')+' % avec les résidents seuls à '+(Math.round(enriched.error*1000)/10).toLocaleString('fr-FR')+' % en incluant les emplois. Échantillon exploratoire, sans garantie sur un nouveau projet.');
      if(mode==='Tramway')add(evidence,'p','Modèle résidentiel conservé. Le poids des emplois augmente l’erreur cumulée sur les neuf tramways.');
      const more=add(evidence,'a','Essais avec emplois et correspondances ↗');
      more.href='https://github.com/nlz-adm/transitlab-idf/blob/main/docs/MOBILITES.md';
      more.target='_blank';more.rel='noopener';
      add(evidence,'p','Médiane des jours complets en 2025. Chaque test retire la ligne entière avant estimation. Les intervalles reprennent les écarts extrêmes des tests, sans garantie statistique.');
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
    for(const label of ['Variante','Central','Fourchette HT']) add(tr,'th',label);
    const body=add(table,'tbody');
    for(const [type,estimate] of Object.entries(estimates)) {
      const row=add(body,'tr','','scenario'+(type===choice?' preferred':''));
      const label=add(row,'th',types[type]||'Mixte');
      label.scope='row';
      add(row,'td',money(estimate.mid));
      add(row,'td',money(estimate.low)+' – '+money(estimate.high));
    }
    add(summary,'p','Comparaison à tracé identique. Les chiffres sont des ordres de grandeur.','foot');
    renderSocio(selected,estimate||projection,estimate?'validations':projection?'residential':'none');
  }
  function renderSocio(selected,dailyTrips,demandSource) {
    socioBody.replaceChildren();
    const socio=computeSocioEco({
      lengthMeters:length,
      lengthFactor:cfg.lengthFactor,
      stopCount:stops.length,
      capex:selected,
      dailyTrips,
      commutes:result.commutes,
      cfg:socioCfg,
    });
    if(!socio) {
      add(socioBody,'p','Fréquentation indisponible sur ce périmètre : bilan socio-économique suspendu.');
      return;
    }
    const {mid,low,high}=socio;
    const positive=mid.vanM>=0;
    add(socioBody,'div',positive
      ?'VAN collective positive ('+signedMoney(mid.vanM)+') sous ces hypothèses'
      :'VAN collective négative ('+signedMoney(mid.vanM)+') sous ces hypothèses',
      'socioeco-verdict '+(positive?'positive':'negative'));
    const grid=add(socioBody,'div','','figures');
    const card=(title,value,detail)=>{
      const box=add(grid,'div');add(box,'span',title);add(box,'strong',value);add(box,'span',detail);
    };
    const hoursLabel=mid.hoursSaved>=1e6
      ?(mid.hoursSaved/1e6).toLocaleString('fr-FR',{maximumFractionDigits:2})+' Mh / an'
      :num(mid.hoursSaved)+' h / an';
    const bcrLabel=mid.bcr===null?'n.d.':mid.bcr.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
    const triLabel=mid.triPct===null?'< 0 % ou n.r.':mid.triPct.toLocaleString('fr-FR',{maximumFractionDigits:1})+' %';
    card('Exploitation / an',money(mid.annualOpexM),money(mid.opexTrackM)+' ligne + '+money(mid.opexStopsM)+' arrêts');
    card('Heures économisées',hoursLabel,money(mid.annualTimeBenefitM)+' / an · '+socio.timeSavingMin.toLocaleString('fr-FR',{maximumFractionDigits:1})+' min/voy.');
    card('CO₂ évité / an',num(mid.annualCo2Tonnes)+' tCO₂e',money(mid.annualCo2BenefitM)+' / an · '+num(socioCfg.carbonPrice)+' €/t');
    card('Rentabilité (B/C)',bcrLabel,'TRI '+triLabel+' · '+num(socioCfg.horizon)+' ans à '+socioCfg.discountRate.toLocaleString('fr-FR')+' %');
    const table=add(socioBody,'table');
    const thead=add(add(table,'thead'),'tr');
    for(const label of ['Scénario','VAN','B/C','TRI']) add(thead,'th',label);
    const tbody=add(table,'tbody');
    for(const [label,row,cls] of [['Défavorable',low,''],['Central',mid,'preferred'],['Favorable',high,'']]) {
      const tr=add(tbody,'tr','',cls);
      const th=add(tr,'th',label);th.scope='row';
      add(tr,'td',signedMoney(row.vanM));
      add(tr,'td',row.bcr===null?'n.d.':row.bcr.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2}));
      add(tr,'td',row.triPct===null?'n.r.':row.triPct.toLocaleString('fr-FR',{maximumFractionDigits:1})+' %');
    }
    const demandLabel=demandSource==='validations'?'validations IDFM estimées':'scénario résidentiel EGT';
    const timeLabel=socio.timeSource==='manual'?'gain moyen saisi manuellement'
      :socio.timeSource==='gtfs'?'gain moyen pondéré GTFS ('+socio.timeSampleCount+' trajets)'
      :'aucun gain GTFS mesuré (0 min par défaut — ajustable ci-dessous)';
    add(socioBody,'p','Base : '+demandLabel+', '+num(socioCfg.operatingDays)+' jours ouvrés équivalents/an, '+timeLabel+'. Actualisation : '+money(mid.pvCostsM)+' de coûts (travaux '+money(mid.capexM)+' + exploitation actualisée '+money(mid.pvOpexM)+') contre '+money(mid.pvBenefitsM)+' d’avantages.','foot');
    if(mid.vanPerEuro!==null) add(socioBody,'p','VAN par euro investi : '+(mid.vanPerEuro>=0?'+':'−')+Math.abs(mid.vanPerEuro).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' €/€ · '+(mid.paybackYears===null?'non amorti sur l’horizon.':('retour brut ≈ '+mid.paybackYears.toLocaleString('fr-FR',{maximumFractionDigits:1})+' ans.')));
    add(socioBody,'p','Ordre de grandeur exploratoire : hors recettes tarifaires (transferts neutres), carbone de construction, bus, congestion routière, pollution locale et bruit.');
    const doc=add(socioBody,'a','Méthode, sources et limites socio-économiques ↗');
    doc.href='https://github.com/nlz-adm/transitlab-idf/blob/main/docs/SOCIO_ECO.md';
    doc.target='_blank';doc.rel='noopener';
  }
  function socioFields() {
    socioControls.replaceChildren();
    const inferred=estimateTimeSaving(result.commutes);
    const items=[];
    const numField=(title,value,min,max,set,step=1,optional=false)=>{
      const label=add(socioControls,'label',title);
      const input=add(label,'input');
      input.type='number';input.required=!optional;input.min=min;input.max=max;input.step=step;
      input.value=value===null?'':String(value);
      if(optional)input.placeholder=inferred.minutes.toLocaleString('fr-FR',{maximumFractionDigits:1});
      items.push([input,set,optional]);
    };
    add(socioControls,'strong','Hypothèses socio-économiques · '+labels[mode]);
    numField('Coût d’exploitation (M€/km/an)',socioCfg.opexPerKm,0,50,n=>socioCfg.opexPerKm=n,.1);
    numField('Coût par arrêt (M€/arrêt/an)',socioCfg.opexPerStop,0,10,n=>socioCfg.opexPerStop=n,.05);
    numField('Gain de temps moyen (min/voy., vide = GTFS)',socioCfg.timeSavingOverride,0,60,n=>socioCfg.timeSavingOverride=n,.5,true);
    numField('Valeur du temps (€/h)',socioCfg.valueOfTime,0,100,n=>socioCfg.valueOfTime=n,1);
    numField('Report depuis la voiture (%)',socioCfg.carShare,0,100,n=>socioCfg.carShare=n,1);
    numField('Distance moyenne parcourue (km)',socioCfg.tripLengthKm,0.5,60,n=>socioCfg.tripLengthKm=n,.5);
    numField('Émissions voiture (gCO₂e/voy.-km)',socioCfg.carCo2,0,500,n=>socioCfg.carCo2=n,1);
    numField('Émissions ligne (gCO₂e/voy.-km)',socioCfg.railCo2,0,100,n=>socioCfg.railCo2=n,.1);
    numField('Valeur du CO₂ (€/tCO₂e)',socioCfg.carbonPrice,0,1000,n=>socioCfg.carbonPrice=n,1);
    numField('Horizon d’évaluation (ans)',socioCfg.horizon,10,60,n=>socioCfg.horizon=n,1);
    numField('Taux d’actualisation (%)',socioCfg.discountRate,0,12,n=>socioCfg.discountRate=n,.1);
    numField('Jours ouvrés équivalents / an',socioCfg.operatingDays,200,365,n=>socioCfg.operatingDays=n,1);
    const msg=add(socioControls,'p','','error');
    msg.setAttribute('role','status');
    socioControls.oninput=()=>{
      if(!socioControls.checkValidity()){msg.textContent='Valeur hors limites. Les derniers paramètres valides sont conservés.';return;}
      for(const [input,set,optional] of items) set(optional&&input.value===''?null:input.valueAsNumber);
      socioPreferences.set(cacheKey,socioCfg);
      msg.textContent='Bilan socio-économique actualisé.';
      update();
    };
    const resetBtn=add(socioControls,'button','Rétablir le bilan socio-économique','button small');
    resetBtn.type='button';
    resetBtn.onclick=()=>{socioCfg=socioDefaults(mode);socioPreferences.delete(cacheKey);socioFields();update();};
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
    add(form,'p','Prix en M€ HT. Pour les variantes étalonnées, la marge minimale est élargie si les observations sortent de la fourchette.');
    for(const [type,[perKm,perStop]] of Object.entries(cfg.rates)) {
      const group=add(form,'div','','priceGroup');
      add(group,'span',types[type]);
      field(group,types[type]+' / km',perKm,1,2000,n=>cfg.rates[type][0]=n,.5);
      field(group,types[type]+' / arrêt',perStop,0,1000,n=>cfg.rates[type][1]=n,.5);
    }
    field(form,'Longueur retenue (% du tracé direct)',cfg.lengthFactor,100,200,n=>cfg.lengthFactor=n);
    field(form,'Marge minimale du budget (± %)',cfg.spread,0,100,n=>cfg.spread=n);
    if(initial) {
      add(form,'strong','Validations · référence IDFM 2025');
      if(enriched) {
        const option=add(form,'label','Inclure les emplois salariés');
        const input=add(option,'input');input.type='checkbox';input.checked=cfg.useJobs!==false;
        input.oninput=()=>{cfg.useJobs=input.checked;};
      }
      field(form,'Demande relative (% de la référence)',cfg.intensity,0,300,n=>cfg.intensity=n);
      add(form,'p','La captation relative des zones déjà desservies agit sur les deux calculs.');
    }
    add(form,'strong','Scénario résidentiel de voyages');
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
      preferences.set(cacheKey,cfg);update();
    };
    const reset=add(form,'button','Rétablir les hypothèses','button small');
    reset.type='button';
    reset.onclick=()=>{cfg=assumptions(mode);preferences.delete(cacheKey);fields();update();};
  }
  update();fields();socioFields();
}
