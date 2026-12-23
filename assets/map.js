'use strict';
(() => {
  const $ = id=>document.getElementById(id);
  const el = (tag,text,cls) => {
    const node=document.createElement(tag);
    if(text!=null) node.textContent=text;
    if(cls) node.className=cls;
    return node;
  };
  const button = (text,action,title)=>{
    const node=el('button',text);
    if(title){node.title=title;node.setAttribute('aria-label',title);}
    node.onclick=action;
    return node;
  };
  const {rail,gares,eau,territoire}=window;
  const zone = [[47,0],[51,5]];
  const map=L.map('map',{minZoom:8,maxZoom:17,maxBounds:zone,maxBoundsViscosity:1,preferCanvas:true,
    zoomControl:false,attributionControl:false,zoomSnap:.5,zoomDelta:1}).setView([48.859,2.351],12);
  L.control.zoom({position:'topright',zoomInTitle:'Zoom avant',zoomOutTitle:'Zoom arrière'}).addTo(map);
  const group=()=>L.layerGroup().addTo(map);
  const lines=group(),dots=group(),letters=group(),water=group(),sketch=group();
  map.createPane('rivers').style.zIndex='370';
  const base={interactive:false,lineJoin:'round',lineCap:'round'};
  L.polyline(territoire.borders,{...base,color:'#cad4c6',weight:1,opacity:.85}).addTo(map);
  for (const kind of [0,1]) {
    const paths=eau.filter(([type])=>type===kind).map(([,path])=>path);
    L.polyline(paths,{...base,pane:'rivers',color:'#91cbea',weight:kind?5:2,opacity:.89}).addTo(water);
  }
  $('water').onchange=()=> $('water').checked?water.addTo(map):water.removeFrom(map);
  $('home').onclick=()=>map.fitBounds([[48.12,1.44],[49.25,3.56]],{padding:[10,10]});
  $('paris').onclick=()=>map.setView([48.859,2.351],12);
  const phone=()=>matchMedia('(max-width:760px)').matches;
  function fold(reduce){
    $('content').hidden=reduce;
    $('fold').textContent=reduce?'Ouvrir':'Réduire';
    $('fold').setAttribute('aria-expanded',String(!reduce));
    map.invalidateSize();
  }
  $('fold').onclick=()=>fold(!$('content').hidden);
  new ResizeObserver(()=>map.invalidateSize({pan:false})).observe($('map'));
  window.addEventListener('resize',()=>{if(!phone() && $('content').hidden) fold(false);});
  $('info').onclick=$('sources').onclick=()=>$('details').showModal();
  $('close').onclick=()=>$('details').close();
  const sorted=Object.keys(rail).sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}));
  const full = name=>name.replace(/^METRO /,'Métro ').replace(/^TRAIN /,'Train ').replace(/^TRAM /,'Tram ').replace(/BIS$/,' bis').replace(/^FUNICULAIRE MONTMART$/,'Funiculaire Montmartre').replace(/^CABLE /,'Câble ');
  const tags = new Map();
  let selected='', editing=false, drawing=false;
  const groups = [['Métro','METRO'],['RER','RER'],['Train','TRAIN'],['Tramway','TRAM'],['Autres','']];
  for (const [title,prefix] of groups) {
    const content=el('div',null,'group');
    for (const name of sorted){
      if (prefix?!name.startsWith(prefix+' '):tags.has(name))continue;
      const color=rail[name].color;
      const short=prefix?name.slice(prefix.length+1).toLowerCase().replace(/^[a-z]$/,x=>x.toUpperCase()):full(name);
      const tag=button(short,()=>select(selected===name?'':name),full(name));
      tag.className='badge';
      tag.style.setProperty('--tint',color);
      const [r,g,b]=color.slice(1).match(/../g).map(c=>parseInt(c,16));
      tag.style.color=(r*299+g*587+b*114)/1000<142?'white':'#091832';
      tags.set(name,tag);
      content.append(tag);
    }
    $('lines').append(el('h3',title),content);
  }
  const stationIndex=new Map();
  for(const [name,line,lat,lng] of gares){
    const key=name+'|'+lat+'|'+lng;
    if(!stationIndex.has(key))stationIndex.set(key,{name,lat,lng,lines:[]});
    stationIndex.get(key).lines.push(line);
  }
  const stations=[...stationIndex.values()];
  function present(station) {
    const box=el('div');
    box.append(el('strong',station.name),el('small',station.lines.map(full).join(' · ')));
    box.append(button('Ajouter à ma ligne',()=>{
      map.closePopup();openEditor(true);addStop(station,station.name);
    }));
    L.popup({maxWidth:245}).setLatLng(station).setContent(box).openOn(map);
  }
  const taken=[];
  function label(name,position,town){
    const point=map.latLngToContainerPoint(position);
    const width=7*name.length+14, left=point.x+(town?-width/2:6), top=point.y-9;
    if(taken.some(([x,y,w])=>left<x+w && left+width>x && Math.abs(y-top)<22))return;
    taken.push([left,top,width]);
    L.marker(position,{interactive:false,keyboard:false,icon:L.divIcon({html:el('span',name),className:town?'place':'sname',
      iconSize:[width,18],iconAnchor:[town?width/2:-7,9]})}).addTo(letters);
  }
  function markers(){
    dots.clearLayers();letters.clearLayers();taken.length=0;
    const zoom=map.getZoom(), bounds=map.getBounds().pad(.08);
    if ($('stations').checked){
      for(const s of stations){
        if(!bounds.contains(s)|| (selected && !s.lines.includes(selected)))continue;
        if(!selected && zoom<10.5 && !s.lines.some(n=>/^(RER|TRAIN) /.test(n)))continue;
        const ring=L.circleMarker(s,{radius:zoom>=13?5:zoom>=11?3.5:2.5,color:'#233957',weight:zoom>=12?1.7:1.2,
          fillColor:'white',fillOpacity:1,bubblingMouseEvents:false}).addTo(dots);
        ring.bindTooltip(el('span',s.name+' · '+s.lines.map(full).join(', ')));
        ring.on('click',()=>drawing?addStop(s,s.name):present(s));
        if((zoom>=13 || selected) && (!selected || zoom>=9))label(s.name,s,false);
      }
    }
    if(zoom<14)for(const [name,pop,lat,lng,code] of territoire.centres){
      if(!bounds.contains([lat,lng]) || pop<(zoom<9.5?30000:zoom<11?12000:zoom<12?3500:0)) continue;
      if(code.startsWith('75') && zoom<11.5 && code!=='75101')continue;
      label(code.startsWith('75')?(zoom<11.5?'PARIS':name.replace('Arrondissement','')):name,[lat,lng],true);
    }
    sketch.eachLayer(layer=>layer.bringToFront());
  }
  map.on('moveend',markers);
  $('stations').onchange=markers;
  function select(name,focus=true){
    selected=name;
    lines.clearLayers();
    for(const [key,tag] of tags)tag.setAttribute('aria-pressed',String(key===selected));
    const paths=selected?[selected]:sorted;
    const weight=selected?5:3.3;
    for(const casing of [true,false])for(const key of paths){
      const item=rail[key];
      L.polyline(item.segments,{...base,weight:weight+(casing?2:0),color:casing?'#fff':item.color,opacity:1}).addTo(lines);
    }
    if (name && focus) {
      if(phone())fold(true);
      map.fitBounds(rail[name].segments.flat(),{padding:[35,35],maxZoom:14});
    }
    markers();
  }
  $('reset').onclick=()=>{select('');$('paris').click();};
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
  const lookup = [...stations,...territoire.centres.map(([name,pop,lat,lng,code])=>({name,pop,lat,lng,code}))]
    .map(item=>({...item,search:normalize(item.name)}));
  function clearSearch(){$('query').value='';$('results').hidden=true;}
  $('query').oninput=()=>{
    const str=normalize($('query').value), results=$('results');
    results.replaceChildren();results.hidden=!str;
    if(!str)return;
    const hits=lookup.filter(r=>r.search.includes(str)).sort((a,b)=>a.search.indexOf(str)-b.search.indexOf(str)||a.name.length-b.name.length);
    for(const hit of hits.slice(0,40)){
      const text=hit.lines?hit.lines.map(full).join(' · '):'Commune ou arrondissement · '+hit.code;
      const option=button(hit.name,()=>{
        clearSearch();
        if(phone())fold(true);
        if(hit.lines && selected && !hit.lines.includes(selected))select('',false);
        map.setView(hit,hit.lines?15:13,{animate:false});
        if(hit.lines){
          if(drawing)addStop(hit,hit.name);else present(hit);
        }else L.popup().setLatLng(hit).setContent(el('b',hit.name)).openOn(map);
      });
      option.append(el('small',text));results.append(option);
    }
    if(!hits.length) results.append(el('p','Aucun résultat dans cette édition.'));
  };
  $('query').onkeydown=e=>{
    if(e.key==='Escape')clearSearch();
    if(e.key==='Enter' && !$('results').hidden)$('results').querySelector('button')?.click();
  };
  const storeKey='transitlab.autonome.v0.1.0.projet';
  let project=Projet.empty();
  const status=msg=>{$('status').textContent=msg;};
  function warnStorage(){$('persist').textContent='Stockage local indisponible. Exportez le GeoJSON avant de fermer.';}
  try{
    const raw=localStorage.getItem(storeKey);
    if(raw) project=Projet.read(JSON.parse(raw),true);
  }catch{warnStorage();}
  function persist(){
    try{localStorage.setItem(storeKey,JSON.stringify(Projet.exportLine(project)));}catch{warnStorage();}
  }
  function drawProject(){
    sketch.clearLayers();
    const stops=project.stops,n=stops.length;
    let length=0;
    for(let i=1;i<n;i++) length+=map.distance(stops[i-1],stops[i]);
    $('summary').textContent=n+' arrêt'+(n>1?'s':'')+' · '+(length/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' km';
    $('fit').disabled=n===0;
    $('save').disabled=$('plan').disabled=n<2;
    $('stops').style.setProperty('--line',project.color);
    if(n>1){
      L.polyline(stops,{...base,color:'white',opacity:1,weight:10}).addTo(sketch);
      L.polyline(stops,{...base,color:project.color,opacity:1,weight:6}).addTo(sketch);
    }
    stops.forEach((s,i)=>L.circleMarker(s,{radius:6,color:'#152745',weight:2,fillColor:'white',fillOpacity:1,
      bubblingMouseEvents:false}).bindTooltip(el('span',(i+1)+' · '+s.name)).addTo(sketch));
  }
  function refresh(save=true){
    if(save)persist();
    drawProject();
    for(const key of ['name','color','mode'])$(key).value=project[key];
    $('stops').replaceChildren();
    project.stops.forEach((s,i)=>{
      const row=el('li',null,'stop'),field=el('input');
      field.value=s.name;field.maxLength=70;
      field.setAttribute('aria-label','Arrêt '+(i+1));
      field.oninput=()=>{s.name=field.value;persist();};
      field.onchange=()=>{s.name=s.name.trim()||'Arrêt '+(i+1);field.value=s.name;persist();drawProject();};
      const up=button('↑',()=>{
        const list=project.stops;
        [list[i],list[i-1]]=[list[i-1],list[i]];
        refresh();
      },'Monter l’arrêt '+(i+1));
      up.disabled=i===0;
      row.append(field,up,button('×',()=>{project.stops.splice(i,1);refresh();},'Retirer l’arrêt '+(i+1)));
      $('stops').append(row);
    });
  }
  function setDrawing(value){
    drawing=value;
    $('draw').textContent=value?'Terminer le tracé':'Tracer la ligne';
    $('draw').setAttribute('aria-pressed',String(value));
    $('guide').hidden=!value;
    $('map').classList.toggle('drawing',value);
    map.closePopup();
    if(phone() && editing)fold(value);
  }
  function openEditor(active){
    editing=active;
    $('network').hidden=active;$('editor').hidden=!active;
    $('project').setAttribute('aria-pressed',String(active));$('explore').setAttribute('aria-pressed',String(!active));
    if(!active)setDrawing(false);
    clearSearch();status('');
    if(active && phone() && !drawing) fold(false);
  }
  $('explore').onclick=()=>openEditor(false);
  $('project').onclick=()=>openEditor(true);
  $('draw').onclick=()=>setDrawing(!drawing);
  $('done').onclick=()=>setDrawing(false);
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && drawing)setDrawing(false);});
  function addStop(pos,name){
    if(project.stops.length>=Projet.max){setDrawing(false);status('La limite de 200 arrêts est atteinte.');return;}
    if(!L.latLngBounds(zone).contains(pos)){status('Point hors zone.');return;}
    project.stops.push({lat:pos.lat,lng:pos.lng,name:name || 'Arrêt '+(project.stops.length+1)});
    status('');refresh();
  }
  map.on('click',e=>{if(drawing)addStop(e.latlng);});
  for(const key of ['name','mode','color'])$(key).oninput=()=>{
    project[key]=$(key).value;persist();
    if(key==='color')drawProject();
  };
  $('fit').onclick=()=>{
    if(!project.stops.length)return;
    if(phone())fold(true);
    map.fitBounds(project.stops,{padding:[45,45],maxZoom:15});
  };
  const replaceOK=()=>!project.stops.length || confirm('Remplacer la ligne en cours ? Exportez-la d’abord si vous voulez la garder.');
  $('new').onclick=()=>{
    if(!replaceOK())return;
    setDrawing(false);project=Projet.empty();refresh();status('');$('name').select();
  };
  $('load').onclick=()=>$('file').click();
  $('file').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try{
      if(f.size>1000000)throw Error('Fichier trop volumineux (1 Mo maximum).');
      const imported=Projet.read(JSON.parse(await f.text()));
      if(!replaceOK())return;
      project=imported;setDrawing(false);refresh();$('fit').click();status('Ligne importée.');
    }catch(error){status(error instanceof SyntaxError?'Fichier JSON illisible.':error.message);}
    finally{e.target.value='';}
  };
  function download(ext,mime,contents){
    const link=el('a');
    link.href=URL.createObjectURL(new Blob([contents],{type:mime}));
    link.download=(normalize(project.name)||'transitlab')+'.'+ext;link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  $('save').onclick=()=>download('geojson','application/geo+json',JSON.stringify(Projet.exportLine(project),null,2));
  $('plan').onclick=()=>download('svg','image/svg+xml',Projet.plan(project));
  select('');refresh(false);$('startup').remove();
})();
