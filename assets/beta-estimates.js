import {types,assumptions,variants,demand} from './beta-scenarios.js?v=2';
import {insertion} from './beta-terrain.js?v=2';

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
  add(card,'span','Sol IGN · '+num(min)+' à '+num(max)+' m'+(t.grade===null?'':' · pente max. ≈ '+t.grade.toFixed(1).replace('.',',')+' %'));
}

export function scenarios({host,line,result,add,map,closeMobile,overlay}) {
  const {segments,stops,length}=result;
  const mode=line.mode, cacheKey=line.id+'|'+mode;
  let cfg=preferences.get(cacheKey)||assumptions(mode);
  const options=segments.map(s=>insertion(s,mode));
  const distinct=new Set(options.map(o=>o.type));
  const choice=distinct.has(null)?null:distinct.size===1?options[0].type:'mix';
  const ref=choice || (mode==='Metro'?'tunnel':'surface');
  const panel=add(host,'section','','simulator');
  const summary=add(panel,'div','','estimate');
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
    metric('Travaux HT',money(selected.mid),money(selected.low)+' – '+money(selected.high));
    metric('Voyages / jour',projection?trips(projection.mid):'n.d.',projection?trips(projection.low)+' – '+trips(projection.high):'Couverture partielle');
    add(summary,'p','Scénarios indicatifs · '+num(selected.track)+' M€ de ligne + '+num(selected.platforms)+' M€ pour '+stops.length+' arrêt'+(stops.length>1?'s':'')+'. Hors rames, dépôt, foncier, aléas spécifiques et inflation.');
    add(summary,'p',projection?'Jour de semaine, dans les deux sens. Déplacements des résidents proches'+(cfg.other?' + '+num(cfg.other)+' voyages externes saisis':' uniquement')+'. Les correspondances et les visiteurs ne sont pas déduits des emplois.':'Estimation suspendue si moins de 95 % de la zone est renseignée ou si un arrêt est hors couverture.');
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
    add(summary,'p','Comparaison à tracé identique. Les montants et la fréquentation dépendent des hypothèses ci-dessous.','foot');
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
    add(form,'p','Prix de scénario en millions d’euros HT. Valeurs proposées par TransitLab, sans indexation.');
    for(const [type,[perKm,perStop]] of Object.entries(cfg.rates)) {
      const group=add(form,'div','','priceGroup');
      add(group,'span',types[type]);
      field(group,types[type]+' / km',perKm,1,2000,n=>cfg.rates[type][0]=n,.5);
      field(group,types[type]+' / arrêt',perStop,0,1000,n=>cfg.rates[type][1]=n,.5);
    }
    field(form,'Longueur retenue (% du tracé direct)',cfg.lengthFactor,100,200,n=>cfg.lengthFactor=n);
    field(form,'Variation du budget (± %)',cfg.spread,0,100,n=>cfg.spread=n);
    add(form,'strong','Voyages un jour de semaine');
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
  update();fields();
}
