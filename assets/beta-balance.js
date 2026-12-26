import {computeSocioEco,estimateTimeSaving,operatingCosts,socioDefaults} from './beta-socioeco.js?v=7';

const prefs=new Map();
const fmt=(n,d=0)=>n.toLocaleString('fr-FR',{maximumFractionDigits:d});
const sign=n=>n>0?'+':n<0?'−':'';
const money=n=>Math.abs(n)>=1000?fmt(n/1000,2)+' Md€':
  n!==0 && Math.abs(n)<.1?fmt(n*1000,1)+' k€':fmt(n,Math.abs(n)<1?2:1)+' M€';
const signed=n=>n==null?'n.d.':sign(n)+money(Math.abs(n));
const ratio=n=>n==null?'n.d.':n.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
const rate=n=>n==null?'—':fmt(n,1)+' %';
const hours=n=>n==null?'n.d.':n>=1e6?fmt(n/1e6,2)+' million'+(n>=2e6?'s':'')+' h':fmt(n)+' h';
const key=l=>JSON.stringify([l.mode,l.extension,l.stops,l.branches]);

// Les projets supprimés ou redessinés ne doivent plus apparaître dans le comparatif.
export function projectHistory(getLines) {
  const history=new Map();
  return (line,report)=>{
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

export function balanceView({panel,add,line,radius,result,record}) {
  const id=line.id+'|'+line.mode;
  const section=add(panel,'details','','socioeco');
  section.open=true;
  add(section,'summary','Bilan socio-économique');
  const results=add(section,'div');
  const settings=add(section,'details','','balance-options');
  add(settings,'summary','Ajuster le bilan');
  const form=add(settings,'form');
  form.onsubmit=e=>e.preventDefault();
  const link=add(section,'a','Calculs, sources et limites ↗');
  link.href='https://github.com/nlz-adm/transitlab-idf/blob/main/docs/SOCIO_ECO.md';
  link.target='_blank';link.rel='noopener';
  const inferred=estimateTimeSaving(result.commutes,result.zones);
  let cfg=prefs.get(id)||socioDefaults(line.mode),model;

  function central(socio,source) {
    const {mid:m,low,high}=socio;
    const complete=m.vanM!==null;
    const net=m.annualCo2Tonnes;
    const years=cfg.horizon+' ans à '+rate(cfg.discountRate);
    add(results,'div','Scénario central · '+years,'eyebrow');
    const verdict=add(results,'div','','socioeco-verdict '+(complete&&m.vanM<0?'negative':'positive'));
    add(verdict,'strong',complete?'VAN collective '+signed(m.vanM):'Temps de référence manquant');
    add(verdict,'div',!complete?'Renseigne un gain moyen dans « Ajuster le bilan » pour calculer la rentabilité.':
      m.vanM<0?'Les gains chiffrés ne couvrent pas les coûts.':
      m.vanM>0?'Les gains chiffrés dépassent les coûts.':'Les coûts et les gains s’équilibrent.');
    const container=add(results,'div','','figures');
    function card(title,value,detail) {
      const row=add(container,'div');
      add(row,'span',title);add(row,'strong',value);add(row,'span',detail);
    }
    card('Exploitation annuelle',money(m.annualOpexM),fmt(m.effectiveKm,2)+' km · '+socio.stopCount+' arrêt'+(socio.stopCount>1?'s':''));
    card('Temps gagné / an',hours(m.hoursSaved),socio.timeSavingMin===null?'Aucune comparaison':fmt(socio.timeSavingMin,1)+' min par trajet comparable');
    card(net>=0?'CO₂e évité / an':'Surplus CO₂e / an',fmt(Math.abs(net),Math.abs(net)<10?2:0)+' t','Usage uniquement');
    card('Bénéfices / coûts',ratio(m.bcr),m.bcr===null?'Ratio indisponible':'Équilibre à 1');
    if(complete){
      const max=Math.max(m.pvBenefitsM,m.pvCostsM,1e-6);
      for(const [label,value,cls] of [['Bénéfices',m.pvBenefitsM,'benefit'],['Coûts',m.pvCostsM,'cost']]){
        const row=add(results,'div','','balance-bar '+cls);
        add(row,'span',label+' actualisés');add(row,'b',money(value));
        const track=add(row,'div');add(track,'div').style.width=100*value/max+'%';
      }
      if(m.thresholdMin!==null)add(results,'p',m.thresholdMin===0?
        'Le bilan atteint déjà l’équilibre sans gain de temps.':
        'À fréquentation constante, l’équilibre demande '+fmt(m.thresholdMin,1)+' min gagnées par trajet comparable.','breakpoint');
    }
    const traffic=cfg.trafficOverride!==null?'trafic saisi':source==='validations'?'validations estimées':'scénario résidentiel';
    add(results,'p',fmt(m.dailyTrips)+' voyages/jour · '+traffic+'. '+(socio.timeSource==='manual'?'Temps saisi.':
      'Temps comparables sur '+socio.timeSampleCount+' des '+socio.pairCount+' relations retenues. Bus exclus, gain potentiellement surestimé.'));
    add(results,'p','Pré-bilan partiel. '+(cfg.constructionTonnes===null?'Carbone des travaux exclu. ':'Carbone des travaux inclus. ')+'Hors achat des rames, renouvellement et décongestion.');
    const scenarios=add(results,'details');
    add(scenarios,'summary','Trois scénarios et rentabilité');
    const table=add(scenarios,'table');
    const top=add(add(table,'thead'),'tr');
    for(const label of ['Scénario','VAN','B/C','TRI'])add(top,'th',label);
    const tbody=add(table,'tbody');
    for(const [label,data] of [['Prudent',low],['Central',m],['Haut',high]]){
      const row=add(tbody,'tr','',data===m?'preferred':'');
      add(row,'th',label).scope='row';
      for(const v of [signed(data.vanM),ratio(data.bcr),rate(data.triPct)])add(row,'td',v);
    }
    add(scenarios,'p','Le scénario prudent combine le devis haut et le trafic bas. Le scénario haut fait l’inverse. Le trafic saisi reste fixe. Le TRI est le taux annulant la VAN. Le tiret indique qu’il n’existe pas de taux calculable.');
    if(complete){
      add(scenarios,'p','Solde annuel collectif après exploitation · '+signed(m.annualNetM)+'. '+(m.vanPerEuro===null?'':'VAN par euro de travaux · '+ratio(m.vanPerEuro)+' €. ')+(m.paybackYears===null?'Pas de retour brut sur cet horizon.':'Retour brut en '+fmt(m.paybackYears,1)+' ans avant actualisation.'));
    }
    const breakdown=add(results,'details');
    add(breakdown,'summary','Détail annuel et bilan carbone');
    add(breakdown,'p',money(m.opexTrackM)+' pour la ligne et '+money(m.opexStopsM)+' de charges par arrêt cumulées. Investissement initial en travaux de '+money(m.capexM)+'.');
    add(breakdown,'p',fmt(m.annualTrips)+' voyages/an dont '+fmt(m.carTrips)+' venant de la voiture. Temps valorisé sur les '+fmt(m.comparableTrips)+' autres voyages.'+(complete?' Gain collectif de temps de '+money(m.annualTimeBenefitM)+'/an.':''));
    add(breakdown,'p',fmt(m.carTonnes,1)+' tCO₂e routières évitées, moins '+fmt(m.railTonnes,1)+' tCO₂e pour les voyages sur le tronçon ('+fmt(m.railKm,2)+' km en moyenne). Effet climat annuel de '+signed(m.annualCo2BenefitM)+'.');
    add(breakdown,'p',m.horizonTonnes===null?'Saisis les émissions des travaux pour évaluer aussi le solde sur la période.':
      'Sur '+cfg.horizon+' ans, travaux compris · '+fmt(Math.abs(m.horizonTonnes))+' tCO₂e '+(m.horizonTonnes>=0?'évitées.':'supplémentaires.')+
      (cfg.constructionTonnes===0?'':m.carbonPayback!==null&&m.carbonPayback<=cfg.horizon?' Compensation des travaux en '+fmt(m.carbonPayback,1)+' ans.':' Les économies ne compensent pas les travaux sur cette période.'));
  }

  function render() {
    const open=[...results.querySelectorAll('details')].map(d=>d.open);
    results.replaceChildren();
    const params={lengthMeters:result.length,stopCount:result.stops.length,
      commutes:result.commutes,zones:result.zones,...model,cfg};
    const output=computeSocioEco(params);
    const m=output?.mid||operatingCosts(params);
    if(output)central(output,model.source);
    else {
      add(results,'strong',money(m.annualOpexM)+' d’exploitation par an');
      add(results,'p','Trafic indisponible. Saisis un volume journalier dans « Ajuster le bilan » pour compléter les autres indicateurs.');
    }
    const list=record?.(line,{m,radius,rate:cfg.discountRate,horizon:cfg.horizon});
    if(list?.length>1){
      const compare=add(results,'details');
      add(compare,'summary','Comparer les '+list.length+' projets étudiés');
      add(compare,'p','Dernier scénario central de chaque projet analysé dans cet onglet. Vérifie que les hypothèses correspondent avant de comparer.');
      for(const row of list){
        const item=add(compare,'div','','compare-project'+(row.current?' active':''));
        add(item,'strong',row.title);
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
      input.type='number';input.min=min;input.max=max;input.step=step;input.required=hint===undefined;
      input.value=cfg[key]??'';input.placeholder=hint??'';
      inputs.push([input,key]);
    };
    add(form,'strong','Exploitation et voyages');
    const reference=line.mode==='Metro'?'M13':line.mode==='Tramway'?'T2':null;
    add(form,'p',reference?'Repère '+reference+' par km, installations comprises. Le supplément par arrêt est facultatif.':'Coûts de scénario à confirmer auprès de l’exploitant.');
    field('Ligne (M€/km/an)','opexPerKm',0,50,.01);
    field('Supplément par arrêt (M€/an)','opexPerStop',0,10,.01);
    field('Voyages par jour','trafficOverride',0,1e7,1,'Auto');
    field('Jours équivalents par an','operatingDays',1,365);
    field('Minutes gagnées par trajet hors voiture','timeSavingOverride',0,180,.1,inferred.minutes===null?'n.d.':fmt(inferred.minutes,1));
    add(form,'p','Efface le trafic ou le gain saisi pour revenir au calcul automatique. Les anciens automobilistes sont exclus du gain de temps faute de trajet routier simulé.');
    add(form,'strong','Émissions d’usage et de construction');
    field('Part venant de la voiture (%)','carShare',0,100,.1);
    field('Distance routière évitée (km)','tripLengthKm',0,300,.1);
    field('Part moyenne du tracé parcourue (%)','railShare',0,100);
    field('Voiture (gCO₂e/voyageur-km)','carCo2',0,500,.1);
    field('Ligne (gCO₂e/voyageur-km)','railCo2',0,200,.1);
    field('Travaux (tCO₂e)','constructionTonnes',0,1e8,1,'Exclus');
    add(form,'strong','Valeurs collectives');
    field('Temps (€/h)','valueOfTime',0,100,.01);
    field('Carbone (€/tCO₂e)','carbonPrice',0,3000,1);
    field('Horizon (années)','horizon',10,60);
    field('Taux d’actualisation (%)','discountRate',0,15,.1);
    const status=add(form,'p');status.setAttribute('role','status');
    form.oninput=()=>{
      if(!form.checkValidity()){status.textContent='Valeur hors limites. Le bilan conserve les dernières valeurs valides.';return;}
      for(const [field,key] of inputs)cfg[key]=field.value===''?null:field.valueAsNumber;
      prefs.set(id,cfg);render();status.textContent='Bilan actualisé.';
    };
    const reset=add(form,'button','Rétablir les hypothèses du bilan','button small');
    reset.type='button';
    reset.onclick=()=>{cfg=socioDefaults(line.mode);prefs.delete(id);fields();render();};
  }
  fields();
  return data=>{model=data;render();};
}
