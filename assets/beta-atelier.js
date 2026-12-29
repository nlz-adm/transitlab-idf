import {renderReport} from './beta-report.js?v=14';
import {projectHistory} from './beta-balance.js?v=14';

const byId=id=>document.getElementById(id);
const code=line=>line.replace(/^METRO /,'M').replace(/^TRAM /,'T');
function stationStop(s) {
  return {name:s.name,lat:s.lat,lng:s.lng,stationKey:s.key,stationNames:s.names,stationLines:s.lines};
}
export function restoreOrigin(line,source,stations,meta) {
  delete line.extension;
  if(!source || typeof source!=='string' || !Object.hasOwn(meta,source) || meta[source].planned) return;
  const first=line.stops[0];
  const anchor=stations.find(s=>s.lines.includes(source) && first && Math.hypot(s.lat-first.lat,s.lng-first.lng)<.00001);
  if(!anchor) return;
  Object.assign(line,{extension:source,title:code(source),mode:meta[source].mode,color:meta[source].color});
  line.stops[0]=stationStop(anchor);
}

export function installAtelier({rawStations,map,lineMeta,lineNames,routeLayers,stations,activeLine,getLines,makeId,setDrawing,paths,activate}) {
  const record=projectHistory(getLines);
  const tabs=[...document.querySelectorAll('#atelierTabs button')];
  const scroll=document.querySelector('.side-scroll');
  const restored=getLines().find(l=>l.id===readSelection()) || getLines().find(l=>l.stops.length);
  function readSelection() {
    try{return localStorage.getItem('transitlab-beta-selection');}catch{return null;}
  }
  if(restored) activate(restored);
  const overlay=L.layerGroup().addTo(map);
  const routes=byId('sourceLine'), origin=byId('originStation');
  const available=lineNames.filter(n=>!lineMeta[n].planned && stations.some(s=>s.lines.includes(n)));
  const official=rawStations.filter(s=>!s.properties.planned)
    .map(({geometry:{coordinates:[lng,lat]},properties:{line}})=>({lat,lng,lines:[line]}));
  const buttons=byId('analyse'), status=byId('diagnosis');
  let page=restored && !restored.extension?'create':'extend', setup=!activeLine().extension, selected, worker, revision=0, signature;
  const closeMobile=()=>{if(innerWidth<=760) byId('sidebar').classList.remove('open');};
  function locate(line,extra=0) {
    const points=paths(line).flat().map(s=>[s.lat,s.lng]);
    if(!points.length) return;
    if(points.length===1) map.setView(points[0],14);
    else map.fitBounds(L.latLngBounds(points).pad(extra),{padding:[50,50],maxZoom:14});
  }
  function reset() {
    revision++;
    overlay.clearLayers();
    byId('report').replaceChildren();
    buttons.disabled=false;
    buttons.textContent='Analyser le projet';
    status.textContent='';
  }
  function sync() {
    const line=activeLine();
    if(!line) return;
    if(selected!==line.id) {
      if(selected && page!=='study') page=line.extension?'extend':'create';
      selected=line.id;
      try{localStorage.setItem('transitlab-beta-selection',selected);}catch{}
      setup=!line.extension;
    }
    const key=JSON.stringify([line.id,line.mode,line.extension,line.stops,line.branches,byId('radius').value]);
    if(signature!==key) {signature=key;reset();}
    const ext=page==='extend', study=page==='study', create=page==='create';
    const editing=create || (ext && !setup);
    const valid=line.stops.length>=2 || line.branches?.some(b=>b.stops.length);
    for(const t of tabs) t.setAttribute('aria-pressed',String(t.dataset.page===page));
    byId('networkPanel').hidden=page!=='network';
    byId('extendPanel').hidden=!ext;
    byId('studyPanel').hidden=!study;
    byId('setup').hidden=!setup;
    byId('project').hidden=setup;
    byId('analysisOptions').hidden=!valid;
    if(study && !valid) status.textContent='Trace un premier tronçon ou essaie l’exemple ci-dessous.';
    byId('projectPicker').hidden=page==='network' || !getLines().some(l=>l.stops.length);
    byId('examples').hidden=!(ext && setup || study && !valid);
    byId('editor').hidden=!editing;
    byId('identity').hidden=!create;
    byId('lineColor').parentElement.hidden=!create;
    byId('newLineButton').hidden=!create;
    if(line.extension) {
      byId('projectName').textContent=line.title+' · '+line.stops[0].name;
      byId('project').style.borderColor=line.color;
    }
  }
  function show(next) {
    if(page!==next) {setDrawing(false);reset();}
    page=next;
    const target=next==='create'?getLines().find(l=>!l.extension):next==='extend'?getLines().find(l=>l.extension):null;
    if(next==='create' && activeLine().extension) {
      activate(target || {id:makeId(),title:'M19',mode:'Metro',color:'#ec0016',stops:[]},!target);
    } else if(next==='extend' && !activeLine().extension && target) activate(target);
    if(next==='extend') setup=!activeLine().extension;
    sync();
    scroll.scrollTop=0;
  }
  for(const t of tabs) t.onclick=()=>show(t.dataset.page);
  byId('savedLines').addEventListener('change',()=>{
    if(page!=='study') show(activeLine().extension?'extend':'create');
    locate(activeLine());
  });
  const labels={Metro:'Métro',Transilien:'Transilien',Tramway:'Tramway',RER:'RER'};
  for(const mode of Object.keys(labels)) {
    const group=document.createElement('optgroup');
    group.label=labels[mode];
    for(const n of available.filter(n=>lineMeta[n].mode===mode).sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}))) {
      group.append(new Option(n.replace('METRO ','Métro ').replace('TRAIN ','Transilien ').replace('TRAM ','Tramway T'),n));
    }
    routes.append(group);
  }
  function fillStations() {
    const list=stations.filter(s=>s.lines.includes(routes.value));
    origin.replaceChildren(...list.map(s=>new Option(s.name,s.key)));
    const main=list.find(s=>s.name==='Château de Vincennes');
    if(main) origin.value=main.key;
    const meta=lineMeta[routes.value];
    byId('lineIcon').hidden=!meta.logo;
    if(meta.logo) byId('lineIcon').src=meta.logo;
    byId('setup').style.setProperty('--line',meta.color);
  }
  routes.onchange=fillStations;
  fillStations();
  origin.onchange=()=>{
    const s=stations.find(st=>String(st.key)===origin.value);
    if(s) map.setView([s.lat,s.lng],14);
  };
  function start(n,s,extra=[]) {
    const line={id:makeId(),stops:[stationStop(s),...extra]};
    restoreOrigin(line,n,stations,lineMeta);
    if(extra.length) line.example=true;
    const control=[...document.querySelectorAll('#layerGroups [data-line]')].find(row=>row.dataset.line===n.toLocaleLowerCase('fr'))?.querySelector('input');
    if(control && !control.checked) control.click();
    else if(!map.hasLayer(routeLayers[n])) routeLayers[n].addTo(map);
    activate(line,true);
    show('extend');
    locate(line);
    if(!extra.length) {setDrawing(true);closeMobile();}
  }
  byId('startExtension').onclick=()=>{
    const s=stations.find(st=>String(st.key)===origin.value && st.lines.includes(routes.value));
    if(s) start(routes.value,s);
  };
  byId('locate').onclick=()=>{locate(activeLine()); closeMobile();};
  byId('restart').onclick=()=>{setDrawing(false);setup=true;sync();scroll.scrollTop=0;};
  byId('radius').onchange=sync;
  function run() {
    reset();
    const line=activeLine(), radius=Number(byId('radius').value);
    activate(line);
    const trace=paths(line).map(p=>p.map(({name,lat,lng})=>({name,lat,lng})));
    const id=revision;
    buttons.disabled=true;
    status.textContent='Analyse du sol, des emplois et des temps de trajet…';
    locate(line,.3);
    const failure=()=>{reset(); worker?.terminate(); worker=null; status.textContent='Calcul interrompu. Recharge la bêta et réessaie.';};
    try {
      worker ||= new Worker(new URL('./beta-study-worker.js?v=14',import.meta.url),{type:'module'});
      worker.onerror=failure;
      worker.onmessage=({data})=>{
        if(data.id!==revision) return;
        buttons.disabled=false;
        buttons.textContent='Recalculer';
        status.textContent=data.error || '';
        if(!data.result) return;
        renderReport({host:byId('report'),result:data.result,line,radius,map,overlay,closeMobile,record});
      };
      worker.postMessage({id,paths:trace,mode:line.mode,radius,stations:official,extension:line.extension});
    } catch { failure(); }
  }
  buttons.onclick=run;
  const first=stations.find(s=>s.lines.includes('METRO 1') && s.names.includes('Château de Vincennes'));
  const last=stations.find(s=>s.lines.includes('RER A') && s.names.includes('Val de Fontenay'));
  if(!first || !last) byId('examples').replaceChildren();
  else byId('example').onclick=()=>{
    const existing=getLines().find(l=>l.example && l.stops.length>1);
    if(existing) activate(existing);
    else start('METRO 1',first,[{name:'Les Rigollots',lat:48.849,lng:2.452},{name:'Fontenay Centre',lat:48.8514,lng:2.4675},stationStop(last)]);
    show('study');run();
  };
  if(restored?.stops.length) locate(restored);
  return {sync};
}
