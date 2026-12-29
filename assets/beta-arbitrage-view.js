import {types} from './beta-scenarios.js?v=14';
import {arbitrate,checks,investigation} from './beta-arbitrage.js?v=14';

const label=row=>types[row.type];
const names=rows=>rows.map(label).join(', ');
const fmt=(n,d=1)=>n.toLocaleString('fr-FR',{maximumFractionDigits:d});
const technique={pending:'À vérifier',compatible:'Compatible',excluded:'Écartée'};
const need={
  surface:'Vérifier la continuité de la plateforme, les carrefours, les traversées et les déviations de réseaux.',
  air:'Vérifier les appuis, les fondations, les gabarits franchis, les rampes et l’insertion urbaine.',
  tunnel:'Vérifier la couverture, les nappes, les cavités, les stations profondes, les accès de secours et la ventilation.'
};

function conclusion(box,rows,add) {
  const d=arbitrate(rows);
  box.dataset.decision=d.kind;
  const title=text=>add(box,'h3',text);
  const note=text=>add(box,'p',text);
  const excluded=rows.filter(r=>r.tech.state==='excluded');
  switch(d.kind){
    case 'redesign':
      title('Revoir le tracé');
      note('Les trois insertions sont écartées dans les avis saisis. Étudier une autre emprise ou une variante mixte.');
      break;
    case 'only':
      title(label(d.option)+' · seule piste technique');
      note('Seule variante compatible selon les avis saisis. '+(!d.option.price.comparable||!d.option.carbon.comparable?
        'Compléter le devis et le bilan carbone avant de décider.':'Contrôler le financement et les impacts résiduels avant de décider.'));
      break;
    case 'incomplete':
      title('Compléter les dossiers');
      for(const row of d.missing)note(label(row)+' · '+[
        !row.price.comparable&&'devis sourcé à périmètre commun',
        !row.carbon.comparable&&'inventaire carbone sourcé et bornes de trafic'
      ].filter(Boolean).join(' et ')+' à renseigner.');
      break;
    case 'basis':
      title('Harmoniser les scénarios');
      note('Appliquer le même horizon et le même facteur routier aux variantes compatibles.');
      break;
    case 'preferred':
      title((d.option.carbon.range.high<0?'Impact à réduire pour ':'Privilégier ')+({air:'l’aérien',surface:'la surface',tunnel:'le souterrain'})[d.option.type]);
      note('Dans les plages saisies, cette option ne coûte pas plus cher et évite au moins autant de CO₂e que ses concurrentes. Au moins un critère est strictement meilleur.');
      break;
    case 'partial':{
      title('Arbitrage partiel · '+names(d.possible));
      const p=d.partial;
      if(p.kind==='preferred')note('Entre les variantes compatibles, '+label(p.option)+' ne coûte pas plus cher et évite au moins autant de CO₂e que ses concurrentes, dans les plages saisies.');
      else if(p.kind==='only')note(label(p.option)+' est la seule variante compatible à ce stade.');
      else if(p.kind==='compare')note('Entre les variantes compatibles, le choix reste à départager entre coût et climat.');
      else if(p.kind==='incomplete')for(const row of p.missing)note(label(row)+' · '+[
        !row.price.comparable&&'devis sourcé à périmètre commun',
        !row.carbon.comparable&&'inventaire carbone sourcé et bornes de trafic'
      ].filter(Boolean).join(' et ')+' à renseigner.');
      else if(p.kind==='basis')note('Appliquer le même horizon et le même facteur routier aux variantes compatibles.');
      for(const row of d.pending)
        note(label(row)+' reste à examiner · '+(row.tech.issues.join(', ')||'avis technique attendu')+'.');
      note('Ce classement partiel ne vaut pas choix final tant qu’une variante reste à examiner.');
      break;
    }
    case 'compare':
      title(d.pairs.every(p=>p.kind==='tradeoff')?'Choisir entre coût et climat':'Choix non départagé');
      for(const {kind,cheap,other,costGap,gain} of d.pairs){
        if(kind==='tradeoff')note(label(other)+' face à '+label(cheap)+' · surcoût minimal de '+fmt(costGap,2)+' M€ pour au moins '+fmt(gain)+' tCO₂e évitées en plus. Fixer la priorité entre budget et climat.');
        else note(label(cheap)+' et '+label(other)+' · '+(kind==='cost-overlap'?
          'les fourchettes de travaux se recoupent. Affiner les quantités et les risques.':
          'l’avantage carbone reste incertain. Vérifier le report routier et les émissions du chantier.'));
      }
      break;
  }
  if(d.option?.carbon.range?.low<0)
    note(d.option.carbon.range.high<0?'Cette option augmente les émissions sur toute la plage testée. Revoir le projet.':
      'Cette option peut aggraver le bilan carbone. Vérifier le scénario bas.');
  const dominated=d.dominated||d.partial?.dominated;
  if(dominated?.length)note('Moins favorables sur les critères comparés · '+names(dominated)+'.');
  if(excluded.length)note('Écartées selon les avis saisis · '+names(excluded)+'.');
}

function editFile(form,file,type,add,change) {
  form.replaceChildren();
  add(form,'strong','Avis technique · '+types[type]);
  add(form,'p',need[type]);
  const status=add(add(form,'label','Avis sur la variante'),'select');
  status.name='status';
  for(const [key,name] of Object.entries(technique))add(status,'option',name).value=key;
  status.value=file.status||'pending';
  const fields=[];
  function field(group,name,title,kind='number'){
    const label=add(group,'label',title);
    const input=add(label,kind==='text'?'textarea':'input');
    if(kind!=='text')input.type=kind;
    input.name=name;
    if(kind==='number'){
      input.min=0;input.step='any';input.placeholder='n.d.';
    }else if(kind==='text'){
      input.maxLength=500;input.placeholder='Référence';input.rows=2;input.className='field';
      label.style.flexDirection='column';
    }
    if(kind==='checkbox')input.checked=!!file[name];
    else input.value=file[name]??'';
    fields.push(input);
  }
  field(form,'evidence','Étude, date et motif de l’avis','text');
  field(form,'reviewed','Tracé complet vérifié sur dossier, y compris sous-sol, obstacles, profil, stations, raccordements et sécurité','checkbox');
  const pairs=add(form,'details');
  add(pairs,'summary','Contrôler les cotes du projet');
  add(pairs,'p','Facultatif si vérifié sur dossier. Renseigner les deux valeurs de chaque paire utilisée. La pente concerne la voie projetée en valeur absolue.');
  for(const check of checks){
    const group=add(pairs,'div','','priceGroup');
    field(group,check.actual,check.name+' '+check.meaning+' ('+check.unit+')');
    field(group,check.limit,check.name+' '+check.threshold+' ('+check.unit+')');
  }
  const diagnostic=add(form,'p');diagnostic.setAttribute('role','status');
  add(form,'strong','Devis total des travaux · M€ HT de décembre 2025');
  add(form,'p','Trois montants positifs, bas et haut distincts. Le devis remplace le barème. Inclure ouvrages, stations, équipements, foncier, études, aléas et raccordements, hors rames.');
  for(const [key,title] of [['low','Bas'],['mid','Central'],['high','Haut']])field(form,key,title+' (M€ HT)');
  field(form,'costSource','Source, périmètre et date du devis','text');
  field(form,'scope','Même service, scénario sans projet, périmètres des travaux et du carbone, date de prix et hypothèses communes vérifiés','checkbox');
  const feedback=add(form,'p');feedback.setAttribute('role','status');
  add(form,'p','Facultatif. Ces précisions sont sauvegardées dans ce navigateur pour cette ligne et exportables en JSON.');
  form.oninput=()=>{
    file.status=status.value;
    for(const input of fields){
      file[input.name]=input.type==='checkbox'?input.checked:input.type==='textarea'?input.value:
        input.value===''?null:input.valueAsNumber;
    }
    const invalid=fields.filter(input=>!input.validity.valid);
    const quote=n=>['low','mid','high'].includes(n.name);
    file.invalidQuote=invalid.some(quote);
    file.invalidTechnical=invalid.some(input=>!quote(input));
    change();
  };
  return row=>{
    diagnostic.textContent=technique[row.tech.state]+(row.tech.issues.length?' · '+row.tech.issues.join(', '):'');
    feedback.textContent=row.price.kind==='invalid'?'Devis incomplet ou invalide. Vérifier les montants et leur ordre.':
      row.price.kind!=='quote'?'Sans devis comparable.':row.price.comparable?'Devis pris en compte.':'Sourcer le devis et vérifier le périmètre commun.';
  };
}

function automaticTable(box,auto,add,mode,rows){
  const table=add(box,'table','','auto-comparison');
  const head=add(add(table,'thead'),'tr');
  for(const name of ['Insertion','Coût relatif','Ouvrage · tCO₂e'])add(head,'th',name);
  const body=add(table,'tbody');
  const tonnes=value=>value.toLocaleString('fr-FR',{maximumSignificantDigits:2});
  for(const {type,index:[lo,hi],concrete,steel} of auto.options){
    const row=rows.find(r=>r.type===type);
    const tr=add(body,'tr','',auto.choice===type?'preferred':'');
    const suffix=row?.tech.state==='excluded'?' · écartée':row?.tech.conflict?' · hors limite':'';
    add(tr,'th',types[type]+suffix).scope='row';
    add(tr,'td',lo===hi?'× '+fmt(lo):'× '+fmt(lo)+' à '+fmt(hi));
    add(tr,'td',tonnes(concrete)+(concrete===steel?'':' / '+tonnes(steel)));
  }
  add(box,'p','Comparaison sur toute la longueur. Aérien · béton / acier. Carbone indicatif des ouvrages seuls, hors stations, équipements et exploitation.','foot');
  if(mode==='Metro'){
    const [,air,tunnel]=auto.options;
    if(air&&tunnel){
      const price=r=>r.line18.map(v=>fmt(v,v<10?1:0)).join(' à ')+' M€';
      add(box,'p','Analogie ligne 18, section courante seule · aérien '+price(air)+', souterrain '+price(tunnel)+'. € HT 2012 hors gares, atelier et foncier.','foot');
    }
  }
  add(box,'p',(mode==='Metro'?'Indices historiques du métro neuf.':'Test par analogie avec le métro neuf, sans étalonnage pour ce mode.')+' Surface = 1. Le coût local du foncier peut inverser le choix.','foot');
  add(box,'p','Bâti © contributeurs OpenStreetMap · ODbL 1.0, janvier 2026. Maille ≈ 8 m.','foot');
}

export function decisionView({panel,add,line,result,change}) {
  const box=add(panel,'div','','estimate decision');
  const verdict=add(box,'div');verdict.setAttribute('aria-live','polite');
  const detail=add(box,'div');
  const selection=add(box,'form');selection.onsubmit=e=>e.preventDefault();
  const select=add(add(selection,'label','Examiner une variante'),'select');
  select.name='variant';
  for(const [k,v] of Object.entries({'':'Automatique',...types}))add(select,'option',v).value=k;
  select.onchange=()=>change(select.value);
  const dossier=add(panel,'details','','dossier');
  const caption=add(dossier,'summary');
  const form=add(dossier,'form');form.onsubmit=e=>e.preventDefault();
  let active,feedback;
  return (cfg,rows,auto)=>{
    const d=arbitrate(rows);
    const documented=['redesign','only','preferred','compare','partial'].includes(d.kind);
    const suggested=documented?(d.option||d.partial?.option)?.type:auto.choice;
    const choice=cfg.variant||suggested||'';
    select.options[0].textContent=suggested?'Auto · '+types[suggested]:'Automatique';
    select.value=cfg.variant||'';
    verdict.replaceChildren();detail.replaceChildren();
    add(verdict,'div',documented?'Arbitrage sur avis saisis':'Arbitrage automatique · pré-étude','eyebrow');
    if(cfg.invalid){
      verdict.dataset.decision='invalid';
      add(verdict,'h3','Corriger les hypothèses avant de comparer');
    }else if(documented)conclusion(verdict,rows,add);
    else {
      verdict.dataset.decision=d.kind==='investigate'?'automatic':d.kind;
      add(verdict,'h3',auto.title);
      add(verdict,'p',auto.reason,'benchmark');
      if(auto.where)add(detail,'strong','Point à vérifier · '+auto.where);
      if(auto.built>0)add(detail,'p','Axe dans des mailles bâties · environ '+fmt(auto.built,0)+' m au total.');
      if(auto.gaps.length)add(detail,'p','Données incomplètes · '+auto.gaps.join(', ')+'.');
      if(d.kind==='basis')add(detail,'p','Horizon ou facteur routier différent. Les bilans saisis ne sont pas comparables.');
      if(d.kind==='incomplete')add(detail,'p','Les données saisies sont partielles. Les repères automatiques restent utilisés.');
    }
    const available=rows.filter(r=>r.tech.state!=='excluded');
    if(!cfg.invalid&&!documented)automaticTable(detail,auto,add,line.mode,rows);
    if(available.length){
      const p=investigation(result.segments,line.mode,result.extension,available.map(r=>r.type));
      add(detail,'p',p.title+(p.location===auto.where&&!documented?'':' · '+p.location)+'. '+p.detail+p.action+(p.link?' '+p.link:''));
    }
    if(documented||rows.some(r=>r.tech.state!=='pending'||r.carbon.ledger.horizonTonnes!==null)){
      const table=add(detail,'table');
      const head=add(add(table,'thead'),'tr');
      for(const name of ['Insertion','Avis saisi','CO₂e évité'])add(head,'th',name);
      const body=add(table,'tbody');
      for(const row of rows) {
        const tr=add(body,'tr');
        add(tr,'th',label(row)).scope='row';
        add(tr,'td',technique[row.tech.state]);
        const {ledger,range,horizon}=row.carbon;
        const t=ledger.horizonTonnes;
        const value=range?fmt(range.low)+' à '+fmt(range.high):fmt(t??0);
        add(tr,'td',t===null?'n.d.':value+' t / '+horizon+' ans');
      }
      add(detail,'p','Inventaires saisis · un solde négatif signale des émissions supplémentaires. Seul le trafic routier net varie dans ces plages.','foot');
    }
    const link=add(detail,'a','Règles de décision et limites ↗');
    link.href='https://github.com/nlz-adm/transitlab-idf/blob/main/docs/ARBITRAGE_BETA.md';
    link.target='_blank';link.rel='noopener';
    dossier.hidden=!choice;
    if(choice){
      const file=cfg.files[choice]??={};
      caption.textContent='Facultatif · avis et devis · '+types[choice];
      if(file!==active)feedback=editFile(form,file,choice,add,()=>change(choice));
      active=file;
      feedback(rows.find(r=>r.type===choice));
    }
    return choice;
  };
}
