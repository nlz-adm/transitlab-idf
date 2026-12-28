import {types} from './beta-scenarios.js?v=9';
import {arbitrate,checks,investigation} from './beta-arbitrage.js?v=12';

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
    case 'investigate':
      title(d.pending.length===1?'À vérifier · '+label(d.pending[0]) :
        d.possible.length?'Choix à confirmer':'Études à engager');
      if(d.possible.length)note('Avis favorable déclaré pour '+names(d.possible)+'.');
      note('À instruire · '+names(d.pending)+'. Renseigner les avis techniques dans « Variante à étudier ».');
      break;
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
  if(d.dominated?.length)note('Moins favorables sur les critères comparés · '+names(d.dominated)+'.');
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
  add(form,'p','Compléter ensuite « Ajuster le bilan » pour cette insertion. Les dossiers restent en mémoire dans cet onglet jusqu’au rechargement.');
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

export function decisionView({panel,add,line,result,change}) {
  const box=add(panel,'div','','estimate decision');
  const verdict=add(box,'div');verdict.setAttribute('aria-live','polite');
  const detail=add(box,'div');
  const selection=add(box,'form');selection.onsubmit=e=>e.preventDefault();
  const select=add(add(selection,'label','Variante à étudier'),'select');
  select.name='variant';
  for(const [k,v] of Object.entries({'':'Choisir…',...types}))add(select,'option',v).value=k;
  select.onchange=()=>change(select.value);
  const dossier=add(panel,'details','','dossier');
  const caption=add(dossier,'summary');
  const form=add(dossier,'form');form.onsubmit=e=>e.preventDefault();
  let active,feedback;
  return (cfg,rows)=>{
    const choice=cfg.variant||'';
    select.value=choice;
    verdict.replaceChildren();detail.replaceChildren();
    add(verdict,'div','Arbitrage · pré-étude','eyebrow');
    if(cfg.invalid){
      verdict.dataset.decision='invalid';
      add(verdict,'h3','Corriger les hypothèses avant de comparer');
    }
    else conclusion(verdict,rows,add);
    const open=rows.filter(r=>r.tech.state!=='excluded');
    if(open.length){
      const priority=investigation(result.segments,line.mode,result.extension,open.map(r=>r.type));
      if(rows.every(r=>r.tech.state==='pending'))add(detail,'p',priority.study,'benchmark');
      add(detail,'strong',priority.title+' · '+priority.location);
      add(detail,'p',priority.detail+priority.action+(priority.link?' '+priority.link:''));
    }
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
    const hasCarbon=rows.some(r=>r.carbon.ledger.horizonTonnes!==null);
    if(hasCarbon)add(detail,'p','Un solde négatif signale des émissions supplémentaires. Seul le trafic routier net varie dans ces plages.','foot');
    else add(detail,'p','Carbone à renseigner par variante dans « Ajuster le bilan ».','foot');
    const link=add(detail,'a','Règles de décision et limites ↗');
    link.href='https://github.com/nlz-adm/transitlab-idf/blob/main/docs/ARBITRAGE_BETA.md';
    link.target='_blank';link.rel='noopener';
    dossier.hidden=!choice;
    if(choice){
      const file=cfg.files[choice]??={};
      caption.textContent='Avis technique et devis · '+types[choice];
      if(file!==active)feedback=editFile(form,file,choice,add,()=>change(choice));
      active=file;
      feedback(rows.find(r=>r.type===choice));
    }
  };
}
