import {clock,epoch,hhmm,prepare,services,match,position,decode,articulation,applyFeed} from './rail-motion.js?v=14';
import {fleet,paint,miniature,paintMini} from './rail-models.js?v=14';
const icons={
 train:'M6 17h12a2 2 0 0 0 2-2V6c0-4-16-4-16 0v9a2 2 0 0 0 2 2ZM4 11h16M8 14h.1M16 14h.1M8 17l-3 4m11-4 3 4M12 4v7',
 close:'M6 6l12 12M6 18 18 6',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',fit:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 focus:'M12 2v3m0 14v3M2 12h3m14 0h3M5 12a7 7 0 1 1 14 0 7 7 0 1 1-14 0M11 12h2'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
const button=(id,label,k)=>'<button type="button" class="rail-icon" data-id="'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(k)+'</button>';
const label=name=>name.replace('METRO','Métro').replace('TRAIN','Train').replace('TRAM','Tram T').replace('Tram T ','Tram T').replace('BIS',' bis').replace('CABLE 1','Câble C1').replace('FUNICULAIRE MONTMART','Funiculaire de Montmartre');
// Replis navigateur : AbortSignal.timeout/any et roundRect absents des
// navigateurs anciens ne doivent pas casser le suivi.
function timeoutSignal(ms,extra){
  if(typeof AbortSignal.timeout==='function'&&typeof AbortSignal.any==='function')
    return extra?AbortSignal.any([extra,AbortSignal.timeout(ms)]):AbortSignal.timeout(ms);
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),ms);
  const done=()=>clearTimeout(timer);
  controller.signal.addEventListener('abort',done,{once:true});
  if(extra){
    if(extra.aborted)controller.abort();
    else extra.addEventListener('abort',()=>controller.abort(),{once:true});
  }
  return controller.signal;
}
function roundRectPath(ctx,x,y,w,h,r){
  if(typeof ctx.roundRect==='function'){ctx.roundRect(x,y,w,h,r);return;}
  ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
const root='assets/horaires/';
const daily='https://raw.githubusercontent.com/nlz-adm/transitlab-idf/horaires-idfm/';
async function get(file,base=root){
  if(file!=='index.json'&&!/^[a-z0-9-]+\.txt$/.test(file))throw Error('Fichier invalide');
  const res=await fetch(base+file,{credentials:'omit',signal:timeoutSignal(6000)});
  if(!res.ok)throw Error('Horaires indisponibles');
  return res.text();
}
export function install({map,apiBase,apiReady}){
  const container=map.getContainer(),ui=document.createElement('section');
  ui.className='rail-ui';ui.setAttribute('aria-label','Suivi des rames');
  ui.innerHTML=`
    <button class="rail-open" data-id="open" aria-expanded="false">${icon('train')} Rames 2D / 3D</button>
    <div class="rail-box" hidden>
      <div class="rail-row">${icon('train')}<div class="rail-title">Suivi des rames <small>BÊTA</small></div>
        ${button('mini','Réduire le suivi','minus')}${button('close','Fermer le suivi','close')}</div>
      <div class="rail-row rail-switch"><button data-id="flat" aria-pressed="false">Réseau 2D</button><button data-id="three" aria-pressed="true">Rame 3D</button></div>
      <div class="rail-network">
        <div class="rail-row"><strong data-id="overview"></strong>${button('extent','Recentrer le réseau','fit')}</div>
        <div class="rail-counts">${[['METRO','Métro'],['RER','RER'],['TRAM','Tram'],['TRAIN','Transilien']].map(([m,title])=>'<span>'+title+'<b data-id="'+m+'"></b><small data-id="n-'+m+'"></small></span>').join('')}</div>
        <div class="rail-info"><span data-id="details" role="status"></span><button class="rail-main" data-id="open3" hidden>Ouvrir en 3D</button></div>
        <div class="rail-row rail-tools">${button('prevMarker','Rame précédente du réseau','back')}<span>Choisir une rame au clavier</span>${button('nextMarker','Rame suivante du réseau','next')}</div>
        <p data-id="fresh"></p>
        <div class="rail-key">Chaque point reprend la couleur de sa ligne. Au zoom rapproché, le cercle vert signale une estimation ajustée par PRIM.</div>
      </div>
      <div class="rail-single">
      <div class="rail-row"><select class="rail-line" aria-label="Ligne à suivre"></select>${button('fit','Voir toute la ligne','fit')}</div>
      <div class="rail-preview"><canvas tabindex="0" aria-label="Miniature. Faire pivoter avec les flèches ou par glissement"></canvas>
        <span data-id="type"></span><small>Miniature · 360°</small>${button('enlarge','Agrandir le modèle 3D','fit')}</div>
      <dialog class="rail-studio" aria-labelledby="rail-model-name">
        <header><div><strong data-id="service"></strong><h2 id="rail-model-name"></h2></div>
          ${button('dismiss','Fermer le modèle','close')}</header>
        <canvas tabindex="0" aria-label="Tourner et incliner la rame par glissement ou avec les quatre flèches"></canvas>
        <div class="rail-row"><button data-id="miniView" aria-pressed="true">Miniature</button><button data-id="whole" aria-pressed="false">Rame entière</button><button data-id="cab" aria-pressed="false">Cabine</button>
          ${button('resetView','Réinitialiser la vue','focus')}</div>
        <p>Glisse ou utilise les flèches pour tourner et incliner la rame.</p>
        <small>Modèle de référence de la ligne. Les passages PRIM ne précisent pas quelle rame assure ce trajet.</small>
      </dialog>
      <div class="rail-stats"><span data-id="count"></span><span data-id="hour"></span></div>
      <div class="rail-info" role="status"><strong data-id="dest"></strong><span data-id="nextStop"></span><span class="rail-status"></span></div>
      <div class="rail-row rail-tools">${button('prev','Rame précédente','back')}<button class="rail-main" data-id="focus">${icon('focus')} Suivre la rame</button>${button('next','Rame suivante','next')}</div>
      <details class="rail-stops rail-extra"><summary>Attente aux prochains arrêts</summary><div data-id="waits"></div></details>
      <div class="rail-row rail-extra rail-clock"><input type="time" aria-label="Heure de simulation à Paris"><button data-id="demo">Simuler</button><button data-id="now">Maintenant</button></div>
      </div>
      <p class="rail-notes">Positions estimées, susceptibles de différer de la réalité. <a target="_blank" rel="noopener" href="https://prim.iledefrance-mobilites.fr/jeux-de-donnees/offre-horaires-tc-gtfs-idfm">Île-de-France Mobilités</a> · GTFS <span data-id="date"></span> et PRIM · <a target="_blank" rel="noopener" href="https://cloud.fabmob.io/s/eYWWJBdM3fQiFNm">Licence Mobilité</a></p>
    </div>`;
  container.parentElement.append(ui);
  const el=q=>ui.querySelector(q),id=k=>el('[data-id="'+k+'"]');
  const box=el('.rail-box'),select=el('select'),input=el('input'),preview=el('canvas'),status=el('.rail-status');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.className='rail-track';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Carte des rames estimées. Utiliser les boutons rame précédente et suivante pour choisir une rame au clavier.');
  const pane=map.createPane('rail-route');pane.style.zIndex=630;pane.style.pointerEvents='none';
  let source=root,catalog,line,data,model,mini,color,tracks,fullBounds,day,trips=[],list=[],chosen,follow=false;
  let network=false,worker,state,marker,globalTimer,latest,globalAfter=0;
  const modes=['METRO','RER','TRAM','TRAIN'];
  let anchor=null;
  let generation=0,raf=0,timer,controller,offset=0,sim=false,angle=.41,requestAfter=0,visible=[],lastSecond=-1;
  let lastFrame=0,zooming=false,moving=false,expired=false,liveText='';
  // Mesure de fluidité : durée moyenne et pire durée de dessin sur les
  // 60 dernières frames, et rames masquées par la déduplication d'écran.
  const frameStats={samples:[],hidden:0,painted:0};
  function recordFrame(ms,painted,hidden){
    frameStats.samples.push(ms);
    if(frameStats.samples.length>60)frameStats.samples.shift();
    frameStats.painted=painted;frameStats.hidden=hidden;
  }
  function frameSummary(){
    if(!frameStats.samples.length)return '';
    const avg=frameStats.samples.reduce((a,b)=>a+b,0)/frameStats.samples.length;
    const worst=Math.max(...frameStats.samples);
    return ' · dessin '+avg.toFixed(1).replace('.',',')+' ms en moyenne, pire '+worst.toFixed(1).replace('.',',')+' ms'+
      (frameStats.hidden?' · '+frameStats.hidden+' rame(s) regroupée(s) à l’écran':'');
  }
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
    ++generation;worker?.terminate();worker=null;state=null;clearTimeout(globalTimer);cancelAnimationFrame(raf);clearTimeout(timer);controller?.abort();
    if(tracks)tracks.remove();
    tracks=data=null;trips=[];list=[];visible=[];chosen=null;stopFollow();
    ctx.clearRect(0,0,canvas.width,canvas.height);lastSecond=-1;liveText='';
  }
  function buttons(){
    for(const k of ['prev','focus','next'])id(k).disabled=!list.length;
    id('fit').disabled=!data;
    id('now').setAttribute('aria-pressed',String(!sim));
    id('demo').setAttribute('aria-pressed',String(sim));
  }
  const studio=el('.rail-studio'),large=studio.querySelector('canvas');
  let detailAngle=.56,pitch=.32,viewMode="miniView";
  function render(target,rotation,incline,mode){
    const w=target.clientWidth,h=target.clientHeight;
    if(!model||!w||!h)return;
    const dpr=Math.min(devicePixelRatio||1,2);
    target.width=Math.round(w*dpr);target.height=Math.round(h*dpr);
    const c=target.getContext('2d');c.scale(dpr,dpr);
    const pane=target===large;
    if(mode==='miniView'){
      const u=Math.abs(Math.cos(rotation)),v=Math.abs(Math.sin(rotation));
      const span=mini.total*u+mini.width*v;
      const rise=(mini.total*v+mini.width*u)*incline+mini.height+1;
      const size=mini.total*Math.min(w*(pane?.85:.86)/span,h*(pane?.82:.74)/rise,w*.98/mini.total);
      paintMini(c,mini,color,w/2,h*(pane?.54:.45),size,rotation,incline);
      return;
    }
    const near=mode==='cab';
    const length=near?Math.min(model.total,Math.min(model.lengths.at(-1),9)+2):model.total;
    const wide=length*Math.abs(Math.cos(rotation))+model.width*Math.abs(Math.sin(rotation));
    const high=(length*Math.abs(Math.sin(rotation))+model.width*Math.abs(Math.cos(rotation)))*incline+model.height+2;
    const k=Math.min(w*.90/wide,h*(pane?.87:.73)/high);
    paint(c,model,color,w/2,h*(pane?.53:.46),model.total*k,rotation,incline,null,near);
  }
  function drawPreview(){render(preview,angle,.27,'miniView')}
  const views=['miniView','whole','cab'];
  function showModel(){
    if(!studio.open)return;
    for(const key of views)id(key).setAttribute('aria-pressed',String(viewMode===key));
    const count=model.units===2?'2 × '+model.perUnit:model.cars;
    const composition=model.tyres?' · '+(count-2)+' modules voyageurs et 2 cabines':model.cars>1?' · '+count+(model.tram?' sections':' voitures'):'';
    text(id('service'),label(line.line)+(viewMode==='miniView'?' · Miniature':composition));
    render(large,detailAngle,pitch,viewMode);
  }
  function camera(mode){
    viewMode=mode;
    detailAngle=mode==='miniView'?.59:mode==='cab'?.92:.28;
    pitch=mode==='miniView'?.32:.24;
    showModel();
  }
  id('enlarge').onclick=()=>{
    if(!model)return;
    text(el('#rail-model-name'),model.name);
    studio.showModal();camera('miniView');large.focus({preventScroll:true});
  };
  id('dismiss').onclick=()=>studio.close();
  for(const key of views)id(key).onclick=()=>camera(key);
  id('resetView').onclick=()=>camera(viewMode);
  for(const target of [preview,large]){
    const pane=target===large;
    let drag;
    function turn(dx,dy){
      if(pane){
        detailAngle+=dx;pitch=Math.max(.035,Math.min(.78,pitch+dy));showModel();
      }else{angle+=dx;drawPreview()}
    }
    target.onpointerdown=e=>{drag=e;target.setPointerCapture(e.pointerId)};
    target.onpointermove=e=>{
      if(!drag||drag.pointerId!==e.pointerId)return;
      turn((e.clientX-drag.clientX)*(pane?.012:.023),(drag.clientY-e.clientY)*.005);drag=e;
    };
    target.onlostpointercapture=()=>drag=null;
    target.onkeydown=e=>{
      const delta={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,.06],ArrowDown:[0,-.06]}[e.key];
      if(!delta||!pane&&delta[1])return;
      e.preventDefault();e.stopPropagation();turn(...delta);
    };
    new ResizeObserver(pane?showModel:drawPreview).observe(target);
  }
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
    list=trips.filter(t=>now>=t.start-900&&now<=t.end+900).map(t=>position(t,now)).filter(Boolean);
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
    text(id('nextStop'),sel?(sel.dwell?'À quai à '+sel.prev.name+' · départ dans '+wait(sel.departure,now):sel.next.name+' dans '+wait(sel.eta,now)):'Choisis une heure puis « Simuler ».');
    const details=el('.rail-stops');
    details.hidden=!sel;
    if(sel&&details.open){
      const calls=sel.trip.pattern.calls,start=calls.indexOf(sel.next);
      const fix=sel.live?sel.trip.fix:null;
      const rows=calls.slice(start,start+4).map((call,n)=>{
        const i=start+n,point=fix?.points.get(i);
        const row=document.createElement('div'),name=document.createElement('span'),count=document.createElement('b');
        const t=point?.a||point?.d||fix?.rows[i].a||sel.trip.start+call.a;
        name.textContent=call.name;
        count.textContent=(point?'PRIM · ':fix?'Estimé · ':'Prévu · ')+wait(t,now);
        row.append(name,count);return row;
      });
      id('waits').replaceChildren(...rows);
    }
    status.classList.toggle('live',!!sel?.live);
    const date=new Date(day*86400000).toLocaleDateString('fr-FR',{timeZone:'UTC'});
    text(status,sim?'Simulation du '+date+' · horaires théoriques':sel?.live?'● PRIM · '+sel.observations+' arrêt'+(sel.observations>1?'s':'')+' · '+(sel.announced?'passage annoncé':'horaire ajusté'):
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
  function switchMode(flat){
    if(flat===network)return;
    const target=flat?null:selectedMarker();
    network=flat;sim=false;
    ui.classList.toggle('network',network);
    container.classList.toggle('rail-overview',network);
    id('flat').setAttribute('aria-pressed',String(flat));
    id('three').setAttribute('aria-pressed',String(!flat));
    if(target)select.value=target.line;
    load(target?.key);
  }
  function selectedMarker(){
    return state?.markers.find(m=>m.line+'|'+m.key===marker);
  }
  function startNetwork(){
    state=null;marker=null;resize();show();
    id('overview').textContent='Chargement des lignes…';
    id('details').textContent='Sélectionne un point pour suivre sa course.';
    id('open3').hidden=true;
    id('fresh').textContent='';
    for(const mode of modes){id(mode).textContent='…';id('n-'+mode).textContent=''}
    id('extent').onclick=()=>centerOn({lat:48.859,lng:2.35},11);
    const cycleMarker=step=>{
      const rows=state?.markers||[];
      if(!rows.length)return;
      const at=rows.findIndex(row=>row.line+'|'+row.key===marker);
      const row=rows[(at+step+rows.length)%rows.length];
      marker=row.line+'|'+row.key;
      id('open3').hidden=false;
      text(id('details'),label(row.line)+' → '+row.terminal+' · '+row.next+' · '+hhmm(row.eta)+(row.live?' · PRIM':' · théorique'));
      centerOn(row,Math.max(map.getZoom(),13));
    };
    id('prevMarker').onclick=()=>cycleMarker(-1);
    id('nextMarker').onclick=()=>cycleMarker(1);
    id('extent').onclick();
    worker=new Worker(new URL('./rail-network.js?v=14',import.meta.url),{type:'module'});
    worker.onmessage=({data:result})=>{
      if(!network||!worker)return;
      state=result;
      const {markers,done,failed,total,now,at}=result;
      const counts=Object.fromEntries(modes.map(m=>[m,0]));
      const adjusted={...counts};
      let live=0;
      for(const row of markers){
        const mode=row.line.split(' ')[0];
        counts[mode]++;
        if(row.live){live++;adjusted[mode]++}
      }
      for(const mode of modes){
        text(id(mode),String(counts[mode]));
        text(id('n-'+mode),adjusted[mode]+' PRIM');
      }
      text(id('overview'),done<total?'Chargement · '+done+' / '+total:
        markers.length+' rames · '+(markers.length?Math.round(live*100/markers.length):0)+' % PRIM');
      const current=selectedMarker();
      if(marker&&!current)marker=null;
      id('open3').hidden=!current;
      text(id('details'),current?label(current.line)+' → '+current.terminal+' · '+(current.dwell?'À quai à '+current.station+' · départ dans '+wait(current.departure,now):current.next+' dans '+wait(current.eta,now))+
        (current.live?' · PRIM':' · théorique'):'Sélectionne un point pour afficher sa destination et le prochain arrêt.');
      text(id('fresh'),live+' ajustées · '+(markers.length-live)+' théoriques · '+(done-failed)+'/'+total+' lignes'+(failed?' · '+failed+' indisponibles':'')+
        (at&&now-at<165?' · PRIM à '+hhmm(at):' · horaires théoriques')+frameSummary());
    };
    worker.onerror=()=>{text(id('overview'),'Réseau indisponible. Rouvre le suivi.')};
    worker.postMessage({index:catalog,base:source===daily?daily:''});
    globalPoll();raf=requestAnimationFrame(frame);
  }
  function project(lat,lng){
    return map.layerPointToContainerPoint(map.project([lat,lng]).subtract(map.getPixelOrigin()));
  }
  function drawNetwork(){
    const {x:w,y:h}=map.getSize(),z=map.getZoom();
    ctx.clearRect(0,0,w,h);visible=[];
    if(!state)return;
    const f=Math.min(1,Math.max(0,Date.now()/1000-state.now));
    const radius=z<=10?2.8:z===11?3.9:z<14?5.4:7.8;
    const origin=map.containerPointToLatLng([0,0]),corner=map.containerPointToLatLng([w,h]);
    for(const row of state.markers){
      if(row.lng<origin.lng-.005||row.lng>corner.lng+.005||row.lat>origin.lat+.005||row.lat<corner.lat-.005)continue;
      const pt=project(row.lat+(row.lat1-row.lat)*f,row.lng+(row.lng1-row.lng)*f);
      const lateral=z>=15?6:0;
      visible.push({row,x:pt.x-Math.sin(row.angle)*lateral,y:pt.y+Math.cos(row.angle)*lateral,selected:row.line+'|'+row.key===marker});
    }
    visible.sort((a,b)=>a.selected-b.selected||a.row.live-b.row.live);
    for(const {row,x,y,selected} of visible){
      const r=selected?radius+3:radius;
      ctx.save();ctx.translate(x,y);
      if(selected||row.live&&z>=12){
        ctx.beginPath();ctx.arc(0,0,r+(selected?4:1.5),0,Math.PI*2);
        ctx.strokeStyle=selected?'#0c2946':'#00876b';ctx.lineWidth=selected?2.5:1.6;ctx.stroke();
      }
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
      ctx.fillStyle=row.color;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=z>=12?1.6:1;ctx.stroke();
      if(z>=13||selected){
        ctx.rotate(row.angle);
        ctx.beginPath();ctx.moveTo(-r*.25,-r*.43);ctx.lineTo(r*.38,0);ctx.lineTo(-r*.25,r*.43);
        ctx.strokeStyle='#102039';ctx.lineWidth=1.6;ctx.stroke();
      }
      ctx.restore();
    }
  }
  function wait(epoch,now){
    const sec=Math.max(0,Math.ceil(epoch-now));
    return (sec>=60?Math.floor(sec/60)+' min ':'')+(sec%60)+' s';
  }
  async function globalPoll(){
    clearTimeout(globalTimer);
    if(sim||document.hidden||box.hidden||!apiBase||(!network&&!data))return;
    const token=generation;
    if(latest&&latest.at>Date.now()/1000-165)useFeed(latest);
    if(Date.now()>=globalAfter){
      globalAfter=Date.now()+30000;
      try{
        const res=await fetch(apiBase+'/v1/reseau',{credentials:'omit',signal:timeoutSignal(49000)});
        if(!res.ok)throw Error();
        const feed=await res.json();
        if(feed.at>Date.now()/1000-165&&Array.isArray(feed.journeys)){
          latest=feed;globalAfter=Math.max(Date.now()+8000,(feed.at+122)*1000);
          if(!sim&&!document.hidden&&!box.hidden)useFeed(feed);
        }
      }catch{globalAfter=Date.now()+61000}
    }
    if(token===generation&&!document.hidden&&!sim&&!box.hidden)
      globalTimer=setTimeout(globalPoll,Math.max(2000,globalAfter-Date.now()+100));
  }
  function useFeed(feed){
    if(network)worker?.postMessage({feed});
    else if(data){
      const ids=new Set(data.patterns.map(p=>p.id));
      const forLine=j=>ids.has(j[0]);
      applyFeed(trips,feed.journeys.filter(forLine),feed.at,(feed.recent||[]).filter(forLine));
      lastSecond=-1;
    }
  }
  function draw(now){
    const {x:w,y:h}=map.getSize(),z=map.getZoom();
    ctx.clearRect(0,0,w,h);visible=[];
    
    for(const item of list){
      const v=position(item.trip,now);
      if(!v)continue;
      const pt=project(v.lat,v.lng);
      const lateral=z>=15?7:0;
      let angle=v.angle;
      if(lateral){
        const [start,end]=articulation(v,1,26,z);
        angle=Math.atan2(end.y-start.y,end.x-start.x);
      }
      const x=pt.x-Math.sin(angle)*lateral,y=pt.y+Math.cos(angle)*lateral;
      if(x< -55||x>w+55||y< -55||y>h+55)continue;
      visible.push({...v,x,y,selected:v.trip===chosen});
    }
    visible.sort((a,b)=>Number(b.selected)-Number(a.selected)||Number(b.live)-Number(a.live));
    const drawn=[],cell=z<13?37:z<15?49:25,grid=new Map();
    for(const p of visible){
      const gx=Math.floor(p.x/cell),gy=Math.floor(p.y/cell);
      let close=false;
      for(let i=-1;i<=1&&!close;i++)for(let j=-1;j<=1&&!close;j++)
        for(const q of grid.get((gx+i)+','+(gy+j))||[])
          if(Math.hypot(p.x-q.x,p.y-q.y)<cell){close=true;break;}
      if(close)continue;
      drawn.push(p);
      const key=gx+','+gy;
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(p);
    }
    frameStats.hidden=visible.length-drawn.length;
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
        ctx.beginPath();roundRectPath(ctx,x-width/2,y+off-12,width,24,8);
        ctx.fillStyle=dy===-1?'#102942':'#ffffffef';ctx.fill();ctx.strokeStyle='#10294244';ctx.stroke();
        ctx.fillStyle=dy===-1?'#fff':'#102942';ctx.fillText(call.name,x,y+off+4);
      }
      ctx.restore();
    }
    for(let i=visible.length-1;i>=0;i--){
      const {x,y,angle,selected,live}=visible[i],size=Math.max(32,Math.min(106,34+(z-12)*14))+(selected?26:0);
      const joints=articulation(visible[i],mini.lengths,size,z);
      ctx.save();ctx.translate(x,y);
      if(selected){
        ctx.beginPath();ctx.arc(0,0,size*.52,0,Math.PI*2);
        ctx.fillStyle='#ffffffab';ctx.fill();ctx.strokeStyle=live?'#01866c':'#10294277';ctx.lineWidth=2;ctx.stroke();
      }
      paintMini(ctx,mini,color,0,0,size,angle,.68,joints);
      if(live){
        ctx.beginPath();ctx.arc(size*.28,-size*.27,5,0,Math.PI*2);
        ctx.fillStyle='#00ae85';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
      }
      ctx.restore();
    }
  }
  function frame(t){
    if((!network&&!data)||document.hidden||box.hidden)return;
    if(!zooming&&t-lastFrame>=(moving?30:reduced.matches?1000:network?95:50)){
      const now=time(),started=performance.now();
      if(network)drawNetwork();
      else{
        if(lastSecond!==Math.floor(now)){lastSecond=Math.floor(now);refresh(now)}
        draw(now);
      }
      recordFrame(performance.now()-started,visible.length,network?0:frameStats.hidden);
      lastFrame=t;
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
    const zones=[...new Set([selected?.prev.zone,selected?.next.zone,...nearby.map(p=>p.next.zone)].filter(Boolean))].slice(0,2);
    if(!zones.length){
      liveText='sans passage associé';timer=setTimeout(poll,61000);return;
    }
    requestAfter=Date.now()+61000;
    controller=new AbortController();
    const active=controller;
    const signal=timeoutSignal(10000,active.signal);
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
    sim=replay;stopFollow();chosen=null;liveText='';updateTrips();refresh(time());poll();globalPoll();
  }
  async function load(key){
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
      if(network){
        text(id('date'),catalog.snapshot.split('-').reverse().join('/'));
        startNetwork();return;
      }
      line=catalog.lines.find(l=>l.line===select.value);
      color='#'+line.color;model=fleet(line.line);mini=miniature(model);angle=.5;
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
      show();updateTrips();
      if(key)chosen=trips.find(t=>t.key===key);
      if(!sim&&latest&&latest.at>Date.now()/1000-165)useFeed(latest);
      refresh(time());anchor=null;
      if(chosen){
        const p=position(chosen,time());
        if(p)centerOn(p,15);else fit();
      }else fit();
      resize();buttons();
      raf=requestAnimationFrame(frame);poll();globalPoll();
    }catch(error){
      if(token!==generation)return;
      stop();buttons();text(id('overview'),'Données indisponibles');text(id('dest'),'Horaires indisponibles');
      text(id('nextStop'),'Vérifie la connexion puis rouvre le suivi.');
      console.warn('TransitLab · horaires',error.message);
    }
  }
  function click(e){
    if((!data&&!network)||zooming||e.target.closest('.leaflet-control,.leaflet-popup'))return;
    const p=map.mouseEventToContainerPoint(e);
    const nearest=visible.map(v=>[v,Math.hypot(p.x-v.x,p.y-v.y)]).sort((a,b)=>a[1]-b[1])[0];
    if(!nearest||nearest[1]>(network?17:Math.max(23,(map.getZoom()-11)*9)))return;
    e.stopPropagation();e.preventDefault();
    if(network){
      const row=nearest[0].row;
      marker=row.line+'|'+row.key;
      id('open3').hidden=false;
      text(id('details'),label(row.line)+' → '+row.terminal+' · '+row.next+' · '+hhmm(row.eta));
      return;
    }
    selectTrain(nearest[0].trip,true);
  }
  function moveStart(){moving=true}
  function moveEnd(){moving=false;lastFrame=0}
  const events={movestart:moveStart,moveend:moveEnd,zoomstart:hide,zoomend:show,resize,dragstart:stopFollow};
  function visibility(){
    cancelAnimationFrame(raf);clearTimeout(timer);controller?.abort();
    clearTimeout(globalTimer);worker?.postMessage({paused:document.hidden});
    if(!document.hidden&&(data||worker)){
      if(data){refresh(time());poll()}
      raf=requestAnimationFrame(frame);globalPoll();
    }
  }
  id('open').onclick=()=>{
    id('open').hidden=true;id('open').setAttribute('aria-expanded','true');box.hidden=false;
    container.classList.toggle('rail-overview',network);
    container.classList.add('rail-active');container.append(canvas);
    map.invalidateSize({animate:false});
    map.on(events);container.addEventListener('click',click,true);
    document.addEventListener('visibilitychange',visibility);
    sim=false;input.value='14:00';load();(network?id('flat'):select).focus({preventScroll:true});
  };
  id('close').onclick=()=>{
    stop();map.off(events);moving=false;canvas.remove();
    container.removeEventListener('click',click,true);container.classList.remove('rail-active','rail-overview');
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
  el('.rail-stops').ontoggle=()=>{lastSecond=-1};
  id('three').onclick=id('open3').onclick=()=>switchMode(false);
  id('flat').onclick=()=>switchMode(true);
  select.onchange=()=>load();id('fit').onclick=fit;
  id('demo').onclick=()=>changeTime(true);id('now').onclick=()=>changeTime(false);
  id('focus').onclick=()=>follow?stopFollow():chosen&&selectTrain(chosen,true);
  for(const [k,d] of [['prev',-1],['next',1]])id(k).onclick=()=>{
    const i=list.findIndex(v=>v.trip===chosen);
    if(list.length)selectTrain(list[(i+d+list.length)%list.length].trip,true);
  };
}
