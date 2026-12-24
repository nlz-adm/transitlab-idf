import {clock,epoch,hhmm,prepare,services,match,position,decode} from './rail-motion.js?v=1';
import {fleet,paint} from './rail-models.js?v=2';
const icons={
 train:'M6 17h12a2 2 0 0 0 2-2V6c0-4-16-4-16 0v9a2 2 0 0 0 2 2ZM4 11h16M8 14h.1M16 14h.1M8 17l-3 4m11-4 3 4M12 4v7',
 close:'M6 6l12 12M6 18 18 6',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',fit:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 focus:'M12 2v3m0 14v3M2 12h3m14 0h3M5 12a7 7 0 1 1 14 0 7 7 0 1 1-14 0M11 12h2'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
const button=(id,label,k)=>'<button type="button" class="rail-icon" data-id="'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(k)+'</button>';
const label=name=>name.replace('METRO','Métro').replace('TRAIN','Train').replace('TRAM','Tram T').replace('Tram T ','Tram T').replace('BIS',' bis').replace('CABLE 1','Câble C1').replace('FUNICULAIRE MONTMART','Funiculaire de Montmartre');
const root='assets/horaires/';
const daily='https://raw.githubusercontent.com/nlz-adm/transitlab-idf/horaires-idfm/';
async function get(file,base=root){
  if(file!=='index.json'&&!/^[a-z0-9-]+\.txt$/.test(file))throw Error('Fichier invalide');
  const res=await fetch(base+file,{credentials:'omit',signal:AbortSignal.timeout(6000)});
  if(!res.ok)throw Error('Horaires indisponibles');
  return res.text();
}
export function install({map,apiBase,apiReady}){
  const container=map.getContainer(),ui=document.createElement('section');
  ui.className='rail-ui';ui.setAttribute('aria-label','Suivi des rames');
  ui.innerHTML=`
    <button class="rail-open" data-id="open" aria-expanded="false">${icon('train')} Rames 3D</button>
    <div class="rail-box" hidden>
      <div class="rail-row">${icon('train')}<div class="rail-title">Rames 3D <small>BÊTA</small></div>
        ${button('mini','Réduire le suivi','minus')}${button('close','Fermer le suivi','close')}</div>
      <div class="rail-row"><select class="rail-line" aria-label="Ligne à suivre"></select>${button('fit','Voir toute la ligne','fit')}</div>
      <div class="rail-preview"><canvas tabindex="0" aria-label="Modèle indicatif. Faire pivoter avec les flèches ou par glissement"></canvas>
        <span data-id="type"></span><small>Modèle indicatif · 360°</small></div>
      <div class="rail-stats"><span data-id="count"></span><span data-id="hour"></span></div>
      <div class="rail-info" role="status"><strong data-id="dest"></strong><span data-id="nextStop"></span><span class="rail-status"></span></div>
      <div class="rail-row rail-tools">${button('prev','Rame précédente','back')}<button class="rail-main" data-id="focus">${icon('focus')} Suivre la rame</button>${button('next','Rame suivante','next')}</div>
      <div class="rail-row rail-extra rail-clock"><input type="time" aria-label="Heure de simulation à Paris"><button data-id="demo">Simuler</button><button data-id="now">Maintenant</button></div>
      <p class="rail-notes">Positions estimées, susceptibles de différer de la réalité. <a target="_blank" rel="noopener" href="https://prim.iledefrance-mobilites.fr/jeux-de-donnees/offre-horaires-tc-gtfs-idfm">Île-de-France Mobilités</a> · GTFS <span data-id="date"></span> et PRIM · <a target="_blank" rel="noopener" href="https://cloud.fabmob.io/s/eYWWJBdM3fQiFNm">Licence Mobilité</a></p>
    </div>`;
  container.parentElement.append(ui);
  const el=q=>ui.querySelector(q),id=k=>el('[data-id="'+k+'"]');
  const box=el('.rail-box'),select=el('select'),input=el('input'),preview=el('canvas'),status=el('.rail-status');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.className='rail-track';
  const pane=map.createPane('rail-route');pane.style.zIndex=630;pane.style.pointerEvents='none';
  let source=root,catalog,line,data,model,color,tracks,fullBounds,day,trips=[],list=[],chosen,follow=false;
  let anchor=null;
  let generation=0,raf=0,timer,controller,offset=0,sim=false,angle=.41,requestAfter=0,visible=[],lastSecond=-1;
  let lastFrame=0,zooming=false,cache=new Map(),moving=false,expired=false,liveText='';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const time=()=>Date.now()/1000+offset;
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value};
  const hide=()=>{canvas.style.visibility='hidden';zooming=true};
  function resize(){
    const {x,y}=map.getSize(),dpr=Math.min(devicePixelRatio,2);
    canvas.style.width=x+'px';canvas.style.height=y+'px';
    canvas.width=x*dpr;canvas.height=y*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function show(){zooming=false;canvas.style.visibility='';lastFrame=0}
  function stopFollow(){follow=false;text(id('focus').lastChild,' Suivre la rame')}
  function stop(){
    ++generation;cancelAnimationFrame(raf);clearTimeout(timer);controller?.abort();
    if(tracks)tracks.remove();
    tracks=data=null;trips=[];list=[];visible=[];chosen=null;cache.clear();stopFollow();
    ctx.clearRect(0,0,canvas.width,canvas.height);lastSecond=-1;liveText='';
  }
  function buttons(){
    for(const k of ['prev','focus','next'])id(k).disabled=!list.length;
    id('fit').disabled=!data;
    id('now').setAttribute('aria-pressed',String(!sim));
    id('demo').setAttribute('aria-pressed',String(sim));
  }
  function drawPreview(){
    const w=preview.clientWidth,h=preview.clientHeight;
    if(!model||!w||!h)return;
    preview.width=w*2;preview.height=h*2;
    const c=preview.getContext('2d');c.scale(2,2);
    const size=Math.min(w*.90,(h-12)/(.28*Math.abs(Math.sin(angle))+.21),model.cars===1?98:260);
    paint(c,model,color,w/2,h*.45,size,angle,.30);
  }
  let drag;
  preview.onpointerdown=e=>{drag=[e.clientX,angle];preview.setPointerCapture(e.pointerId)};
  preview.onpointermove=e=>{if(drag){angle=drag[1]+(e.clientX-drag[0])*.023;drawPreview()}};
  preview.onlostpointercapture=()=>drag=null;
  preview.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();angle+=e.key==='ArrowRight'?.2:-.2;drawPreview()}};
  new ResizeObserver(drawPreview).observe(preview);
  function padding(){
    const mobile=innerWidth<=760,w=map.getSize().x;
    return {paddingTopLeft:[32,36],paddingBottomRight:mobile?[32,Math.min(box.offsetHeight+40,map.getSize().y*.5)]:[Math.min(box.offsetWidth+44,w*.45),40]};
  }
  function fit(){
    stopFollow();
    if(data)map.fitBounds(fullBounds,{...padding(),maxZoom:15,animate:false});
  }
  function updateTrips(){
    const today=clock(Date.now()).day;
    expired=today<line.first||today>line.last;
    day=sim?Math.max(line.first,Math.min(today,line.last)):today;
    if(sim){
      const [h,m]=(input.value||'14:00').split(':').map(Number);
      offset=epoch(day)+h*3600+m*60-Date.now()/1000;
    }else offset=0;
    trips=services(data,day);lastSecond=-1;
    text(id('date'),line.snapshot.split('-').reverse().join('/'));
  }
  function refresh(now){
    if(!sim&&clock(now*1000).day!==day)updateTrips();
    list=trips.filter(t=>now>=t.start-600&&now<=t.end+600).map(t=>position(t,now)).filter(Boolean);
    const center=anchor||map.getCenter();
    let sel=list.find(v=>v.trip===chosen);
    if(!sel){
      if(chosen)stopFollow();
      const rank=v=>Math.hypot((v.lng-center.lng)*.66,v.lat-center.lat)-(v.live?1:0);
      sel=list.reduce((a,b)=>!a||rank(b)<rank(a)?b:a,null);
      chosen=sel?.trip;
    }
    const live=list.filter(v=>v.live).length;
    text(id('count'),list.length+' en circulation'+(live?' · '+live+' PRIM':''));
    text(id('hour'),(sim?'Simulation · ':'Paris · ')+hhmm(now));
    text(id('dest'),sel?'Vers '+sel.trip.pattern.terminal:expired&&!sim?'Horaires à actualiser':'Aucune rame à cette heure');
    text(id('nextStop'),sel?(sel.dwell?'À quai · '+sel.prev.name+' → ':'Prochain arrêt · ')+sel.next.name+' · '+hhmm(sel.eta):'Choisis une heure puis « Simuler ».');
    status.classList.toggle('live',!!sel?.live);
    const date=new Date(day*86400000).toLocaleDateString('fr-FR',{timeZone:'UTC'});
    text(status,sim?'Simulation du '+date+' · horaires théoriques':sel?.live?'● Ajustée par PRIM · '+(sel.shift>=0?'+':'−')+Math.abs(Math.round(sel.shift))+' s':
      !sel&&expired?'Fin des données le '+new Date(line.last*86400000).toLocaleDateString('fr-FR',{timeZone:'UTC'}):'Estimation horaire'+(liveText?' · '+liveText:''));
    buttons();
    if(sel&&follow&&!moving){
      const pad=padding().paddingBottomRight,pt=map.latLngToContainerPoint([sel.lat,sel.lng]);
      const size=map.getSize();
      if(pt.x<80||pt.y<84||pt.x>size.x-pad[0]-42||pt.y>size.y-pad[1]-44)centerOn(sel,map.getZoom());
    }
  }
  function centerOn(p,z){
    const pad=padding().paddingBottomRight;
    const target=map.project([p.lat,p.lng],z).add([pad[0]/2-16,pad[1]/2-18]);
    map.setView(map.unproject(target,z),z,{animate:false});
  }
  function selectTrain(trip,lock){
    chosen=trip;stopFollow();follow=lock;
    if(lock){
      text(id('focus').lastChild,' Arrêter le suivi');
      const p=position(trip,time());
      if(p)centerOn(p,Math.max(map.getZoom(),15));
    }
    lastSecond=-1;
  }
  function sprite(angle,size){
    const key=Math.round(angle*24)+'/'+size;
    if(!cache.has(key)){
      const img=document.createElement('canvas'),n=size+16;
      img.width=img.height=n*2;
      const c=img.getContext('2d');c.scale(2,2);
      paint(c,model,color,n/2,n/2,size,Math.round(angle*24)/24);
      if(cache.size>240)cache.clear();
      cache.set(key,img);
    }
    return cache.get(key);
  }
  function draw(now){
    const {x:w,y:h}=map.getSize(),z=map.getZoom();
    ctx.clearRect(0,0,w,h);visible=[];
    
    for(const item of list){
      const v=position(item.trip,now);
      if(!v)continue;
      const pt=map.latLngToContainerPoint([v.lat,v.lng]);
      const lateral=z>=15?7:0;
      const x=pt.x-Math.sin(v.angle)*lateral,y=pt.y+Math.cos(v.angle)*lateral;
      if(x< -55||x>w+55||y< -55||y>h+55)continue;
      visible.push({...v,x,y,selected:v.trip===chosen});
    }
    visible.sort((a,b)=>Number(b.selected)-Number(a.selected)||Number(b.live)-Number(a.live));
    const drawn=[];
    for(const p of visible){
      if(drawn.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<(z<13?37:z<15?49:25)))continue;
      drawn.push(p);
    }
    visible=drawn;
    const main=visible.find(v=>v.selected);
    if(main&&z>=13){
      ctx.save();ctx.font='600 12px system-ui';ctx.textAlign='center';
      for(const call of [main.prev,main.next]){
        const stop=main.trip.pattern.route[call.at];
        const p=map.latLngToContainerPoint([stop.y/1e5,stop.x/1e5]);
        const x=p.x,y=p.y,dy=call===main.next?-1:1;
        const width=ctx.measureText(call.name).width+18;
        ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fillStyle='white';ctx.fill();
        ctx.lineWidth=2;ctx.strokeStyle='#193550';ctx.stroke();
        const off=(Math.hypot(x-main.x,y-main.y)<82?80:63)*dy;
        ctx.strokeStyle='#63768e';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y+5*dy);ctx.lineTo(x,y+off);ctx.stroke();
        ctx.beginPath();ctx.roundRect(x-width/2,y+off-12,width,24,8);
        ctx.fillStyle=dy===-1?'#102942':'#ffffffef';ctx.fill();ctx.strokeStyle='#10294244';ctx.stroke();
        ctx.fillStyle=dy===-1?'#fff':'#102942';ctx.fillText(call.name,x,y+off+4);
      }
      ctx.restore();
    }
    for(let i=visible.length-1;i>=0;i--){
      const {x,y,angle,selected,live}=visible[i],size=Math.max(32,Math.min(106,34+(z-12)*14))+(selected?26:0);
      const img=sprite(angle,size);
      ctx.save();ctx.translate(x,y);
      if(selected){
        ctx.beginPath();ctx.arc(0,0,size*.52,0,Math.PI*2);
        ctx.fillStyle='#ffffffab';ctx.fill();ctx.strokeStyle=live?'#01866c':'#10294277';ctx.lineWidth=2;ctx.stroke();
      }
      ctx.shadowColor='#18283c77';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
      ctx.drawImage(img,-size/2-8,-size/2-8,size+16,size+16);
      if(live){
        ctx.beginPath();ctx.arc(size*.28,-size*.27,5,0,Math.PI*2);
        ctx.fillStyle='#00ae85';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
      }
      ctx.restore();
    }
  }
  function frame(t){
    if(!data||document.hidden||box.hidden)return;
    if(!zooming&&t-lastFrame>=(moving?30:reduced.matches?1000:50)){
      const now=time();
      if(lastSecond!==Math.floor(now)){lastSecond=Math.floor(now);refresh(now)}
      draw(now);lastFrame=t;
    }
    raf=requestAnimationFrame(frame);
  }
  async function poll(){
    clearTimeout(timer);
    if(!data||document.hidden||box.hidden||sim||expired||!apiBase)return;
    const token=generation;
    if(!(await apiReady)?.passages||token!==generation||document.hidden||sim)return;
    if(Date.now()<requestAfter){timer=setTimeout(poll,requestAfter-Date.now()+30);return}
    const nearby=[...list].sort((a,b)=>map.distance(map.getCenter(),[a.lat,a.lng])-map.distance(map.getCenter(),[b.lat,b.lng]));
    const selected=nearby.find(p=>p.trip===chosen);
    const zones=[...new Set([selected,...nearby].map(p=>p?.next.zone).filter(Boolean))].slice(0,2);
    if(!zones.length){
      liveText='sans passage associé';timer=setTimeout(poll,61000);return;
    }
    requestAfter=Date.now()+61000;
    controller=new AbortController();
    const active=controller;
    const signal=AbortSignal.any([active.signal,AbortSignal.timeout(10000)]);
    const results=await Promise.allSettled(zones.map(async zone=>{
      const response=await fetch(apiBase+'/v1/rames/'+zone,{credentials:'omit',signal});
      if(!response.ok)throw Error('PRIM');
      const body=await response.json();
      if(token===generation&&!sim&&!signal.aborted)match(trips,zone,body.departures,Date.now()/1000);
    }));
    if(token!==generation||document.hidden||sim||active.signal.aborted)return;
    liveText=results.every(r=>r.status==='rejected')?'PRIM indisponible':'';
    lastSecond=-1;timer=setTimeout(poll,61000);
  }
  function changeTime(replay){
    if(!data)return;
    ++generation;controller?.abort();clearTimeout(timer);
    sim=replay;stopFollow();chosen=null;liveText='';updateTrips();refresh(time());poll();
  }
  async function load(){
    stop();buttons();const token=generation;
    text(id('dest'),'Chargement des horaires…');
    for(const node of [id('nextStop'),status,id('count'),id('hour')])text(node,'');
    try{
      if(!catalog){
        let index;
        if(apiBase){
          try{
            const live=JSON.parse(await get('index.json',daily));
            if(live.snapshot>='2026-12-23' && live.lines?.length>=40){
              index=live;source=daily;
            }
          }catch{/* Archive locale en cas de panne ou de branche pas encore publiée. */}
        }
        if(!index){index=JSON.parse(await get('index.json'));source=root}
        if(token!==generation)return;
        catalog=index;
        for(const row of catalog.lines)select.add(new Option(label(row.line),row.line));
        select.value='METRO 1';
      }
      line=catalog.lines.find(l=>l.line===select.value);
      color='#'+line.color;model=fleet(line.line);angle=.41;
      ui.style.setProperty('--line',color);text(id('type'),model.name);drawPreview();
      let raw;
      try{
        raw=await decode(await get(line.file,source));
        if(raw.snapshot!==catalog.snapshot||raw.line!==line.line)throw Error('Version');
      }catch(error){
        if(token!==generation)return;
        if(source===root)throw error;
        const backup=JSON.parse(await get('index.json'));
        if(token!==generation)return;
        const row=backup.lines.find(v=>v.line===line.line);
        if(!row)throw error;
        raw=await decode(await get(row.file));
        if(token!==generation)return;
        if(raw.snapshot!==backup.snapshot||raw.line!==row.line)throw error;
        line=row;
      }
      if(token!==generation)return;
      line={...line,snapshot:raw.snapshot};
      data=prepare(raw);
      const points=data.paths.map(path=>path.map(p=>[p.y/1e5,p.x/1e5]));
      const shared={pane:'rail-route',interactive:false,smoothFactor:.6};
      const route=L.polyline(points,{...shared,color,weight:4,opacity:.94});
      tracks=L.layerGroup([L.polyline(points,{...shared,color:'#fff',weight:8}),route]).addTo(map);
      fullBounds=route.getBounds();
      anchor=map.getZoom()<12?{lat:48.857,lng:2.35}:map.getCenter();
      show();updateTrips();refresh(time());anchor=null;
      if(chosen){
        const p=position(chosen,time());
        if(p)centerOn(p,15);else fit();
      }else fit();
      resize();buttons();
      raf=requestAnimationFrame(frame);poll();
    }catch(error){
      if(token!==generation)return;
      stop();buttons();text(id('dest'),'Horaires indisponibles');
      text(id('nextStop'),'Vérifie la connexion puis rouvre le suivi.');
      console.warn('TransitLab · horaires',error.message);
    }
  }
  function click(e){
    if(!data||zooming||e.target.closest('.leaflet-control,.leaflet-popup'))return;
    const p=map.mouseEventToContainerPoint(e);
    const nearest=visible.map(v=>[v,Math.hypot(p.x-v.x,p.y-v.y)]).sort((a,b)=>a[1]-b[1])[0];
    if(!nearest||nearest[1]>Math.max(23,(map.getZoom()-11)*9))return;
    e.stopPropagation();e.preventDefault();selectTrain(nearest[0].trip,true);
  }
  function moveStart(){moving=true}
  function moveEnd(){moving=false;lastFrame=0}
  const events={movestart:moveStart,moveend:moveEnd,zoomstart:hide,zoomend:show,resize,dragstart:stopFollow};
  function visibility(){
    cancelAnimationFrame(raf);clearTimeout(timer);controller?.abort();
    if(!document.hidden&&data){refresh(time());raf=requestAnimationFrame(frame);poll()}
  }
  id('open').onclick=()=>{
    id('open').hidden=true;id('open').setAttribute('aria-expanded','true');box.hidden=false;
    container.classList.add('rail-active');container.append(canvas);
    map.invalidateSize({animate:false});
    map.on(events);container.addEventListener('click',click,true);
    document.addEventListener('visibilitychange',visibility);
    sim=false;input.value='14:00';load();select.focus({preventScroll:true});
  };
  id('close').onclick=()=>{
    stop();map.off(events);moving=false;canvas.remove();
    container.removeEventListener('click',click,true);container.classList.remove('rail-active');
    map.invalidateSize({animate:false});
    document.removeEventListener('visibilitychange',visibility);
    id('open').hidden=false;id('open').setAttribute('aria-expanded','false');box.hidden=true;id('open').focus({preventScroll:true});
  };
  id('mini').onclick=()=>{
    const tiny=ui.classList.toggle('tiny');
    id('mini').innerHTML=icon(tiny?'plus':'minus');
    id('mini').setAttribute('aria-label',tiny?'Développer le suivi':'Réduire le suivi');
    id('mini').title=id('mini').getAttribute('aria-label');
  };
  select.onchange=load;id('fit').onclick=fit;
  id('demo').onclick=()=>changeTime(true);id('now').onclick=()=>changeTime(false);
  id('focus').onclick=()=>follow?stopFollow():chosen&&selectTrain(chosen,true);
  for(const [k,d] of [['prev',-1],['next',1]])id(k).onclick=()=>{
    const i=list.findIndex(v=>v.trip===chosen);
    if(list.length)selectTrain(list[(i+d+list.length)%list.length].trip,true);
  };
}
