const num=n=>Math.round(n).toLocaleString('fr-FR');
const volume=n=>n>0&&n<200?'< 200':num(Math.round(n/10)*10);
const line=s=>s.replace('METRO ','M').replace('TRAM ','T').replace('TRAIN ','Transilien ');
const xy=s=>[s.lat,s.lng];
const time=r=>r?num(r.minutes)+' min':'n.d.';
const delta=r=>r?.gain==null?null:Math.round(r.before.minutes)-Math.round(r.after.minutes);
const change=n=>n===0?'sans changement':n===1?'1 changement':n+' changements';

export function renderMobility({host,add,result,map,overlay,closeMobile}) {
  const data=result.commutes;
  if(!data){add(host,'p','Analyse des mobilités indisponible. Relance le calcul.');return;}
  const panel=add(host,'details','','commute');
  const summary=add(panel,'summary','Domicile-travail · temps simulés');
  const preview=add(summary,'span');
  const source=add(panel,'label','Arrêt étudié');
  const stops=add(source,'select','','field');
  data.studies.forEach((s,i)=>stops.add(new Option(result.stops[i].name+(s.market?' · '+s.market.name:''),i)));
  const context=add(panel,'div');
  const group=add(panel,'div','','journey-switch');
  group.setAttribute('role','group');group.setAttribute('aria-label','Trajets à comparer');
  const views=[['out','Départs'],['inc','Arrivées'],['jobs','Pôles d’emploi']];
  const body=add(panel,'div');
  const markers=L.layerGroup().addTo(overlay);
  let view='out';
  const actions=views.map(([key,label])=>{
    const b=add(group,'button',label);
    b.type='button';
    b.onclick=()=>{view=key;show();};return b;
  });
  const locate=(a,b)=>{
    markers.clearLayers();
    for(const [p,c] of [[a,'#006460'],[b,'#6143ac']]) {
      const label=document.createElement('span');label.textContent=p.name;
      L.circleMarker(xy(p),{radius:7,color:'#fff',weight:2,fillColor:c,fillOpacity:1})
        .addTo(markers).bindTooltip(label,{permanent:true,direction:p===a?'top':'bottom'});
    }
    map.fitBounds([xy(a),xy(b)],{padding:[65,65],maxZoom:15});closeMobile();
  };
  function details(row,title,r) {
    add(row,'strong',title+' · '+time(r));
    if(!r){add(row,'p','Aucun trajet calculable dans les limites du modèle.');return;}
    add(row,'span',!r.legs.length?'À pied uniquement':change(r.changes)+' · '+num(r.foot)+' min de marche');
    for(const leg of r.legs) {
      const step=add(row,'div','','leg');
      add(step,'b',line(leg.line)+(leg.project?' *':''));
      add(step,'span',leg.from+' → '+leg.to);
    }
  }
  function show() {
    markers.clearLayers();
    const i=stops.selectedIndex,stop=result.stops[i],s=data.studies[i],m=s.market;
    context.replaceChildren();body.replaceChildren();
    if(!m&&view!=='jobs')view='jobs';
    if(!s.jobs.length&&view==='jobs'&&m)view='out';
    actions.forEach((button,j)=>{
      button.disabled=j===2?!s.jobs.length:!m;
      button.setAttribute('aria-pressed',String(views[j][0]===view));
    });
    const first=s[view].find(d=>d.route?.gain!=null);
    const endpoints=first?[stop.name,first.point.name]:[];
    if(view==='inc')endpoints.reverse();
    preview.textContent=first?endpoints.join(' → ')+' · '+num(first.route.before.minutes)+' → '+time(first.route.after):
      'Comparer les trajets avec et sans le projet';
    if(m){
      const boxes=add(context,'div','','daily');
      for(const [n,title] of [[m.leaving,'sortants'],[m.entering,'entrants'],[m.local,'sur place']]){
        const cell=add(boxes,'div');add(cell,'strong',volume(n));add(cell,'span',title);
      }
      add(context,'p',m.name+' · Actifs de la commune ou de l’arrondissement, tous modes confondus. Même territoire, mêmes effectifs. Ne pas additionner ces flux aux validations.');
    } else add(context,'p',data.year?'Arrêt non localisé dans les territoires couverts.':'Flux Insee indisponibles. Relance le calcul.');
    if(!data.reference)add(context,'p','Réseau horaire indisponible. Relance le calcul.');
    else if(!data.connected)add(context,'p','Raccordement introuvable dans les horaires. Vérifie la gare d’origine.');
    else add(context,'p',s.links.length?'Correspondances possibles à 250 m · '+s.links.map(line).join(', ')+'.':'Aucune autre ligne repérée à 250 m.');
    const incoming=view==='inc';
    add(body,'p',view==='jobs'?'Depuis '+stop.name+' vers dix gares de pôles régionaux.':
      (incoming?'Principaux lieux de résidence des actifs travaillant à ':'Principaux lieux de travail des actifs habitant à ')+m.name+' en Île-de-France. Comparaison entre l’arrêt et une gare repère par territoire.');
    if(!s[view].length)add(body,'p','Aucune liaison renseignée pour ce choix.');
    const rows=[];
    for(const item of s[view]){
      const {title,n,point,route}=item;
      const row=add(body,'details','','od');
      rows.push(row);
      const head=add(row,'summary');
      const name=add(head,'div',title);
      add(name,'span',n!==undefined?volume(n)+' actifs':title===point.name?line(point.line):point.name);
      const gain=delta(route);
      const value=add(head,'div',gain===null?'n.d.':gain?'−'+gain+' min':'Stable',gain?'saves':'');
      add(value,'span',route?(route.before?num(route.before.minutes):'—')+' → '+time(route.after):'');
      if(!point){add(row,'p','Aucune gare repère dans ce territoire.');continue;}
      add(row,'p',incoming?point.name+' → '+stop.name:stop.name+' → '+point.name);
      if(route) {
        details(row,'Actuel',route.before);
        details(row,'Avec projet',route.after);
        if(route.after?.legs.some(l=>l.project))add(row,'span','* emprunte le projet');
      }
      const button=add(row,'button','Situer les deux points ↗','button small');
      button.type='button';button.onclick=()=>locate(stop,point);
      row.ontoggle=()=>{
        if(row.open){markers.clearLayers();for(const r of rows)if(r!==row)r.open=false;}
        else if(!rows.some(r=>r.open))markers.clearLayers();
      };
    }
  }
  stops.onchange=show;
  panel.ontoggle=()=>{if(!panel.open)markers.clearLayers();};
  const notes=add(panel,'details','','mob-notes');
  add(notes,'summary','Comment lire les résultats');
  add(notes,'p','Source · Insee, RP 2023, publié le 25 juin 2026. Actifs occupés de 15 ans et plus, y compris les flux hors région dans les totaux. Moins de 200 actifs, ordre de grandeur uniquement.');
  add(notes,'p','Extrait théorique IDFM du 23 décembre 2026, sans synchronisation des missions ni calendrier commun. Marche et réseau ferré uniquement, hors bus. Accès à pied jusqu’à 1,5 km, liaison à pied seule jusqu’à 2 km. Une gare représente chaque territoire, sans connaître les adresses des emplois.');
  add(notes,'p','Hypothèses · 3 à 8 min d’attente par ligne, 3 min et marche par changement. Projet à 18 km/h en tramway, 28 en métro, 45 en RER ou 50 en Transilien. Les écarts comparent les temps arrondis. Desserte directe supposée au raccordement, même hors terminus. Ces écarts entre points repères ne mesurent pas les gains porte à porte. Aucun gain chiffré sans trajet de référence.');
  const link=add(notes,'a','Sources et méthode de calcul ↗');
  link.href='https://github.com/nlz-adm/transitlab-idf/blob/main/docs/MOBILITES.md';
  link.target='_blank';link.rel='noopener';
  show();
}
