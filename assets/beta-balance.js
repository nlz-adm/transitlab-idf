import {computeSocioEco,estimateTimeSaving,operatingCosts,socioDefaults} from './beta-socioeco.js?v=12';
import {carbonTest} from './beta-arbitrage.js?v=12';

const fmt=(n,d=0)=>n.toLocaleString('fr-FR',{maximumFractionDigits:d});
const sign=n=>n>0?'+':n<0?'−':'';
const money=n=>n==null?'n.d.':Math.abs(n)>=1000?fmt(n/1000,2)+' Md€':
  n!==0 && Math.abs(n)<.1?fmt(n*1000,1)+' k€':fmt(n,Math.abs(n)<1?2:1)+' M€';
const signed=n=>n==null?'n.d.':sign(n)+money(Math.abs(n));
const ratio=n=>n==null?'n.d.':n.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
const rate=n=>n==null?'—':fmt(n,1)+' %';
const hours=n=>n==null?'n.d.':Math.abs(n)>=1e6?fmt(n/1e6,2)+' million'+(n>=2e6?'s':'')+' h':fmt(n)+' h';
const key=l=>JSON.stringify([l.mode,l.extension,l.stops,l.branches]);

// Les projets supprimés ou redessinés ne doivent plus apparaître dans le comparatif.
export function projectHistory(getLines) {
  const history=new Map();
  return (line,report)=>{
    if(!report){history.delete(line.id);return [];}
    history.set(line.id,{...report,signature:key(line)});
    const list=[];
    for(const l of getLines()){
      const r=history.get(l.id);
      if(!r)continue;
      if(r.signature!==key(l)){history.delete(l.id);continue;}
      list.push({...r,title:l.title+' · '+l.stops.at(-1)?.name,current:l.id===line.id});
    }
    return list;
  };
}

export function balanceView({panel,add,line,radius,result,record,onChange}) {
  const section=add(panel,'details','','socioeco');
  section.open=true;
  add(section,'summary','Carbone et bilan socio-économique');
  const results=add(section,'div');
  const settings=add(section,'details','','balance-options');
  const caption=add(settings,'summary','Ajuster le bilan');
  const form=add(settings,'form');
  form.onsubmit=e=>e.preventDefault();
  const link=add(section,'a','Calculs, sources et limites ↗');
  link.href='https://github.com/nlz-adm/transitlab-idf/blob/main/docs/SOCIO_ECO.md';
  link.target='_blank';link.rel='noopener';
  const inferred=estimateTimeSaving(result.commutes,result.zones);
  let cfg,model;

  function inventory(){
    const {ledger:m,missing,threshold,range,comparable}=carbonTest(cfg);
    const net=m.annualCo2Tonnes;
    const emissions=add(results,'details');
    const balance=m.horizonTonnes;
    const label=balance===null?'Inventaire à compléter':balance===0?'Équilibre physique':
      fmt(Math.abs(balance),1)+' tCO₂e '+(balance>0?'évitées':'supplémentaires');
    add(emissions,'summary','Carbone à '+cfg.horizon+' ans · '+label);
    if(missing.length)add(emissions,'p','Manquent · '+missing.join(', ')+'. Une case vide reste inconnue.');
    add(emissions,'p','Projet comparé à la situation sans projet. Flux annuels constants.');
    for(const [label,value] of [['Route évitée nette / an',m.carTonnes],['Service net / an',cfg.serviceTonnes],
      ['Entretien et renouvellement / an',cfg.maintenanceTonnes],['Chantier et matériel initial',cfg.constructionTonnes],
      ['Fin de période',cfg.endTonnes]])add(emissions,'p',label+' · '+(!Number.isFinite(value)?'n.d.':fmt(value,1)+' tCO₂e'));
    if(net!==null)add(emissions,'strong',net===0?'Solde annuel nul':fmt(Math.abs(net),1)+' tCO₂e '+(net>0?'évitées':'supplémentaires')+' par an, hors travaux et fin de période.');
    if(threshold!==null) {
      add(emissions,'p',threshold>0?'Pour compenser l’ensemble sur '+cfg.horizon+' ans, éviter au moins '+fmt(Math.ceil(threshold))+' véhicules-km nets/an à facteur constant.':
        'Le bilan atteint l’équilibre sans réduction du trafic routier dans ce scénario. Seuil signé · '+fmt(Math.ceil(threshold))+' véhicules-km nets/an.');
    }else if(cfg.carCo2===0)add(emissions,'p','Facteur routier nul. Aucun seuil en véhicules-km ne peut être déduit.');
    if(range)add(emissions,'p','Sensibilité au trafic net sur '+cfg.horizon+' ans · '+fmt(range.low,1)+' à '+fmt(range.high,1)+' tCO₂e évitées. Une valeur négative indique un surplus.');
    if(!comparable)add(emissions,'p','Pour comparer, renseigner l’inventaire, deux bornes distinctes encadrant le trafic net et leur source.');
    if(cfg.constructionTonnes>0 && net!==null)add(emissions,'p',m.carbonPayback!==null&&m.carbonPayback<=cfg.horizon?
      'Chantier compensé en '+fmt(m.carbonPayback,1)+' ans avant fin de période.':'Chantier non compensé sur cet horizon.');
    if(m.carbonPayback!==null&&m.horizonTonnes<0)add(emissions,'p','La fin de période annule la compensation du chantier.');
  }
  function central(socio) {
    const {mid:m,low,high}=socio;
    const complete=m.vanM!==null;
    const net=m.annualCo2Tonnes;
    add(results,'div','Simulation partielle · '+cfg.horizon+' ans à '+rate(cfg.discountRate),'eyebrow');
    const verdict=add(results,'div','','socioeco-verdict');
    add(verdict,'strong',complete?'VAN partielle '+signed(m.vanM):'Bilan incomplet');
    const missing=[];
    if(!model.capex)missing.push('variante de travaux');
    if(m.annualOpexM===null)missing.push('charges');
    if(m.carTrips===null)missing.push('report automobile');
    if(m.comparableTrips===null)missing.push('part non comparable');
    if(m.hoursSaved===null)missing.push('gain de temps');
    if(m.carTonnes===null)missing.push('véhicules-km nets');
    if(!Number.isFinite(cfg.serviceTonnes))missing.push('service');
    if(!Number.isFinite(cfg.maintenanceTonnes))missing.push('maintenance');
    if(cfg.constructionTonnes===null)missing.push('chantier');
    if(cfg.endTonnes===null)missing.push('fin de période');
    add(verdict,'div',missing.length?'À préciser · '+missing.join(', ')+'.':
      'Ce solde porte sur les effets saisis. Il ne valide ni le choix du mode ni l’investissement.');
    const container=add(results,'div','','figures');
    function card(title,value,detail) {
      const row=add(container,'div');
      add(row,'span',title);add(row,'strong',value);add(row,'span',detail);
    }
    card('Charges simulées / an',money(m.annualOpexM),fmt(m.effectiveKm,2)+' km · '+socio.stopCount+' arrêt'+(socio.stopCount>1?'s':''));
    card(m.hoursSaved<0?'Temps perdu / an':'Temps gagné / an',hours(m.hoursSaved==null?null:Math.abs(m.hoursSaved)),
      socio.timeSavingMin===null?'Aucune moyenne saisie':fmt(socio.timeSavingMin,1)+' min par trajet comparable');
    card(net<0?'Surplus CO₂e / an':'CO₂e évité / an',net===null?'n.d.':fmt(Math.abs(net),1)+' t','Service et entretien, hors travaux');
    card('Bénéfices / coûts',ratio(m.bcr),m.bcr===null?'Ratio indisponible':'Équilibre à 1');
    add(results,'p',fmt(m.dailyTrips)+' voyages/jour saisis · '+fmt(m.annualTrips)+' par an. '+
      (m.comparableTrips===null?'':fmt(m.comparableTrips)+' trajets comparables par an. ')+
      'Hors achat et renouvellement financier des rames, décongestion et effets non valorisés.');
    if(m.thresholdMin!==null)add(results,'p','Gain requis pour une VAN au moins nulle · '+fmt(m.thresholdMin,1)+' min par trajet comparable.','breakpoint');
    if(!complete)return;
    const max=Math.max(m.pvBenefitsM,m.pvCostsM,1e-6);
    for(const [label,value,cls] of [['Bénéfices',m.pvBenefitsM,'benefit'],['Coûts',m.pvCostsM,'cost']]){
      const row=add(results,'div','','balance-bar '+cls);
      add(row,'span',label+' actualisés');add(row,'b',money(value));
      const track=add(row,'div');add(track,'div').style.width=100*value/max+'%';
    }
    const scenarios=add(results,'details');
    add(scenarios,'summary','Sensibilité au coût des travaux');
    const table=add(scenarios,'table');
    const top=add(add(table,'thead'),'tr');
    for(const label of ['Devis','VAN','B/C','TRI'])add(top,'th',label);
    const tbody=add(table,'tbody');
    for(const [label,data] of [['Haut',low],['Central',m],['Bas',high]]){
      const row=add(tbody,'tr','',data===m?'preferred':'');
      add(row,'th',label).scope='row';
      for(const v of [signed(data.vanM),ratio(data.bcr),rate(data.triPct)])add(row,'td',v);
    }
    add(scenarios,'p','Seuls les travaux varient. TRI non publié si un flux annuel est négatif ou si aucune racine unique n’est calculée.');
    add(scenarios,'p','Solde de première année après exploitation · '+signed(m.annualNetM)+'/an. VAN par euro de travaux · '+ratio(m.vanPerEuro)+' €.');
    add(scenarios,'p','Effet temps · '+signed(m.annualTimeBenefitM)+'/an. Effet climat au prix 2025 · '+signed(m.annualCo2BenefitM)+'/an.');
  }

  function render() {
    const open=[...results.querySelectorAll('details')].map(d=>d.open);
    results.replaceChildren();
    settings.hidden=!model.type;
    if(!model.type){
      add(results,'p','Sélectionne une insertion dans « Variante à étudier ». Chaque insertion possède son propre inventaire et son propre bilan.');
      record?.(line,null);return;
    }
    caption.textContent='Ajuster le bilan · '+model.label;
    if(cfg.invalid){
      add(results,'p','Corriger les valeurs du bilan avant toute comparaison.','error');
      record?.(line,null);return;
    }
    inventory();
    const params={lengthMeters:result.length,stopCount:result.stops.length,
      commutes:result.commutes,zones:result.zones,...model,cfg};
    const output=computeSocioEco(params);
    const m=output?.mid||operatingCosts(params);
    add(results,'p',model.capex?(model.quoted?'Devis saisi':'Travaux simulés')+' · '+model.label+' · '+money(model.capex.mid)+'.':'Travaux non chiffrés. Complète le devis de la variante pour calculer la VAN.');
    if(output)central(output);
    else {
      add(results,'strong','Charges simulées · '+money(m.annualOpexM)+'/an');
      add(results,'p','Les validations et les flux de salariés ne mesurent pas les voyages concernés. Renseigne le scénario dans « Ajuster le bilan ». Un champ vide signifie que la valeur est inconnue.');
    }
    const list=record?.(line,{m:{...m,...carbonTest(cfg).ledger},label:model.label,radius,rate:cfg.discountRate,horizon:cfg.horizon});
    if(list?.length>1){
      const compare=add(results,'details');
      add(compare,'summary','Comparer les '+list.length+' projets étudiés');
      add(compare,'p','Dernier scénario central de chaque projet analysé dans cet onglet. Vérifie que les hypothèses correspondent avant de comparer.');
      for(const row of list){
        const item=add(compare,'div','','compare-project'+(row.current?' active':''));
        add(item,'strong',row.title+' · '+row.label);
        add(item,'span',row.radius+' m · '+row.horizon+' ans à '+rate(row.rate)+' · VAN '+signed(row.m.vanM));
        add(item,'span','Par an · '+money(row.m.annualOpexM)+' de charges · '+hours(row.m.hoursSaved)+' gagnées · '+
          (row.m.annualCo2Tonnes==null?'CO₂e n.d.':fmt(Math.abs(row.m.annualCo2Tonnes))+' tCO₂e '+(row.m.annualCo2Tonnes>=0?'évitées':'en plus')));
      }
    }
    results.querySelectorAll('details').forEach((d,i)=>d.open=!!open[i]);
  }

  function fields(){
    form.replaceChildren();
    const inputs=[];
    const field=(title,key,min,max,step=1,hint)=>{
      const label=add(form,'label',title);
      const input=add(label,'input');
      input.name=key;input.type='number';input.min=min;input.max=max;input.step=step;input.required=hint===undefined;
      input.value=cfg[key]??'';input.placeholder=hint??'';
      inputs.push([input,key]);
    };
    add(form,'strong','Exploitation et voyages');
    const reference=line.mode==='Metro'?'M13':line.mode==='Tramway'?'T2':null;
    add(form,'p',reference?'Repère '+reference+' par km, installations comprises. Le supplément par arrêt est facultatif.':'Aucun coût d’exploitation étalonné pour ce mode. Renseigner un devis.');
    field('Ligne (M€/km/an)','opexPerKm',0,50,.01,'n.d.');
    field('Supplément par arrêt (M€/an)','opexPerStop',0,10,.01);
    field('Voyages simples par jour','trafficOverride',0,1e7,1,'n.d.');
    field('Jours équivalents par an','operatingDays',1,366);
    field('Part venant de la voiture (%)','carShare',0,100,.1,'n.d.');
    field('Autres trajets non comparables (%)','excludedShare',0,100,.1,'n.d.');
    field('Minutes gagnées par trajet comparable','timeSavingOverride',-180,180,.1,'n.d.');
    add(form,'p','Deux parts distinctes du trafic total. Exclure aussi les voyages induits ou sans référence. Le gain saisi doit couvrir tous les trajets restants, pertes comprises.');
    if(inferred.minutes!==null)add(form,'p','Diagnostic rail et marche · '+fmt(inferred.minutes,1)+' min sur '+inferred.sampleCount+'/'+inferred.pairCount+' relations. Cette moyenne partielle ne sert pas au bilan.');
    add(form,'strong','Carbone par rapport au scénario sans projet');
    field('Véhicules-km évités nets / an','netVehicleKm',-1e10,1e10,1,'n.d.');
    field('Borne basse des véhicules-km nets / an','kmLow',-1e10,1e10,1,'n.d.');
    field('Borne haute des véhicules-km nets / an','kmHigh',-1e10,1e10,1,'n.d.');
    add(form,'p','Les bornes ne font varier que les kilomètres routiers nets. Elles doivent encadrer la valeur centrale. Cette sensibilité ne couvre pas toute l’incertitude.');
    field('Voiture (gCO₂e/véhicule-km)','carCo2',0,500,.1);
    add(form,'p','Renseigne la circulation automobile sans projet moins celle avec projet. Intègre le covoiturage, les trajets de rabattement et le trafic réinduit. Un report de voyageurs ne prouve pas une baisse du trafic routier. Valeur négative si la circulation augmente.');
    field('Travaux et rames initiales (tCO₂e)','constructionTonnes',0,1e8,.1,'n.d.');
    field('Service net (tCO₂e/an)','serviceTonnes',-1e7,1e7,.1,'n.d.');
    field('Entretien et renouvellement (tCO₂e/an)','maintenanceTonnes',-1e7,1e7,.1,'n.d.');
    field('Fin de période (tCO₂e)','endTonnes',0,1e8,.1,'n.d.');
    add(form,'p','Service = traction, gares et variations d’offre des autres transports collectifs. La voiture est déjà comptée séparément. Évite les recouvrements entre postes. Inscris 0 uniquement pour un écart nul documenté.');
    add(form,'p','Repère modifiable de 159 g par véhicule-km pour la voiture moyenne en trajet court. Vérifier la flotte et son évolution sur la période.');
    const origin=add(form,'label','Source, périmètre et date de l’inventaire');
    origin.style.flexDirection='column';
    const ref=add(origin,'textarea','','field');
    ref.rows=2;ref.name='carbonSource';ref.maxLength=500;ref.value=cfg.carbonSource||'';
    add(form,'strong','Valeurs collectives');
    field('Temps (€/h)','valueOfTime',0,100,.01);
    field('Carbone de base 2025 (€/tCO₂e)','carbonPrice',0,3000,1);
    add(form,'p','Année zéro conventionnelle 2025. La valeur réelle du carbone augmente de 3,2 % par an jusqu’en 2060 puis reste fixe. Le taux d’actualisation se règle séparément.');
    field('Horizon (années)','horizon',10,60);
    field('Taux d’actualisation (%)','discountRate',0,15,.1);
    const status=add(form,'p');status.setAttribute('role','status');
    form.oninput=()=>{
      const next={...cfg,carbonSource:ref.value};
      for(const [field,key] of inputs)next[key]=field.value===''?null:field.valueAsNumber;
      const invalidShares=(next.carShare??0)+(next.excludedShare??0)>100;
      next.invalid=!form.checkValidity()||invalidShares;
      cfg=next;
      status.textContent=next.invalid?(invalidShares?'Les parts dépassent 100 %.':'Valeur hors limites.') :
        (next.kmLow!=null||next.kmHigh!=null)&&!carbonTest(next).range?'Sensibilité indisponible. Vérifie les bornes et l’inventaire.':'Bilan actualisé.';
      onChange(model.type,cfg);
    };
    const reset=add(form,'button','Rétablir les hypothèses du bilan','button small');
    reset.type='button';
    reset.onclick=()=>{cfg=socioDefaults(line.mode);fields();onChange(model.type,cfg);};
  }
  return data=>{
    const changed=!model||data.type!==model.type||model.balances!==data.balances;
    model=data;
    if(changed){
      cfg=model.balances[model.type]||socioDefaults(line.mode);
      fields();
    }
    render();
  };
}
