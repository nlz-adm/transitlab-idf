const LINE_IDS={
  'METRO 1':'C01371','METRO 2':'C01372','METRO 3':'C01373','METRO 3BIS':'C01386',
  'METRO 4':'C01374','METRO 5':'C01375','METRO 6':'C01376','METRO 7':'C01377',
  'METRO 7BIS':'C01387','METRO 8':'C01378','METRO 9':'C01379','METRO 10':'C01380',
  'METRO 11':'C01381','METRO 12':'C01382','METRO 13':'C01383','METRO 14':'C01384',
  'RER A':'C01742','RER B':'C01743','RER C':'C01727','RER D':'C01728','RER E':'C01729',
  'TRAIN H':'C01737','TRAIN J':'C01739','TRAIN K':'C01738','TRAIN L':'C01740',
  'TRAIN N':'C01736','TRAIN P':'C01730','TRAIN R':'C01731','TRAIN U':'C01741','TRAIN V':'C02711',
  'TRAM 1':'C01389','TRAM 2':'C01390','TRAM 3A':'C01391','TRAM 3B':'C01679',
  'TRAM 4':'C01843','TRAM 5':'C01684','TRAM 6':'C01794','TRAM 7':'C01774',
  'TRAM 8':'C01795','TRAM 9':'C02317','TRAM 10':'C02528','TRAM 11':'C01999',
  'TRAM 12':'C02529','TRAM 13':'C02344','TRAM 14':'C02732'
};
const API_URL='https://prim.iledefrance-mobilites.fr/marketplace/requete-ligne';
const API_GLOBAL_URL='https://prim.iledefrance-mobilites.fr/marketplace/estimated-timetable';
const KEY_STORAGE='transitlabPrimApiKey';
const REFRESH_MS=120000;
const MOTION_MS=10000;

function valueOf(value){
  if(value==null)return '';
  if(Array.isArray(value))return valueOf(value[0]);
  if(typeof value==='object'){
    if('value'in value)return valueOf(value.value);
    return '';
  }
  return String(value);
}
function asArray(value){return value==null?[]:Array.isArray(value)?value:[value]}
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))}
function normalizeName(value){
  return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr')
    .replace(/[’']/g,' ').replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim()
    .replace(/^(paris|ile de france)\s+/,'');
}
function stationNameKeys(value){
  const base=normalizeName(value),keys=[base];
  for(const prefix of ['gare de ','gare du ','gare des ','gare d ','station '])if(base.startsWith(prefix))keys.push(base.slice(prefix.length));
  return [...new Set(keys.filter(Boolean))];
}
function haversine(a,b){
  const rad=Math.PI/180,lat1=a[1]*rad,lat2=b[1]*rad,dLat=(b[1]-a[1])*rad,dLng=(b[0]-a[0])*rad;
  const h=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLng/2)**2;
  return 6371000*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
}
function coordinatesOf(feature){
  const geometry=feature?.geometry;
  if(geometry?.type==='LineString')return [geometry.coordinates||[]];
  if(geometry?.type==='MultiLineString')return geometry.coordinates||[];
  return [];
}
function parseDate(value){
  const text=valueOf(value);if(!text)return NaN;
  let time=Date.parse(text);
  if(Number.isFinite(time))return time;
  const match=text.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if(!match)return NaN;
  const date=new Date(),hour=Number(match[1]),minute=Number(match[2]),second=Number(match[3]||0);
  date.setHours(hour,minute,second,0);
  if(date.getTime()<Date.now()-12*60*60*1000)date.setDate(date.getDate()+1);
  return date.getTime();
}
function callTime(call,arriving=false){
  const expected=arriving
    ?valueOf(call?.ExpectedArrivalTime)||valueOf(call?.ExpectedDepartureTime)
    :valueOf(call?.ExpectedDepartureTime)||valueOf(call?.ExpectedArrivalTime);
  const actual=arriving
    ?valueOf(call?.ActualArrivalTime)||valueOf(call?.ActualDepartureTime)
    :valueOf(call?.ActualDepartureTime)||valueOf(call?.ActualArrivalTime);
  const aimed=arriving
    ?valueOf(call?.AimedArrivalTime)||valueOf(call?.AimedDepartureTime)
    :valueOf(call?.AimedDepartureTime)||valueOf(call?.AimedArrivalTime);
  const raw=expected||actual||aimed;
  return {time:parseDate(raw),estimated:!!expected,observed:!!actual};
}
function callsOf(journey){
  const collect=(wrapper,key)=>{
    if(!wrapper)return [];
    return asArray(wrapper[key]??wrapper).filter(call=>call&&typeof call==='object');
  };
  const all=[...collect(journey?.RecordedCalls,'RecordedCall'),...collect(journey?.EstimatedCalls,'EstimatedCall')],seen=new Set();
  return all.filter(call=>{
    const identity=valueOf(call.StopPointRef)+'|'+(callTime(call,false).time||callTime(call,true).time||'');
    if(seen.has(identity))return false;
    seen.add(identity);return true;
  });
}
function journeysOf(payload){
  const found=[],seenObjects=new Set();
  function visit(node,depth){
    if(!node||typeof node!=='object'||depth>18||seenObjects.has(node))return;
    seenObjects.add(node);
    if(!Array.isArray(node)&&(node.EstimatedCalls||node.RecordedCalls)&&callsOf(node).length)found.push(node);
    if(Array.isArray(node)){for(const child of node)visit(child,depth+1);return}
    for(const key of Object.keys(node))visit(node[key],depth+1);
  }
  visit(payload,0);
  const merged=new Map();
  for(const journey of found){
    const id=valueOf(journey.DatedVehicleJourneyRef)||valueOf(journey.VehicleJourneyRef)||valueOf(journey.FramedVehicleJourneyRef)||'';
    const calls=callsOf(journey),fallback=calls.map(call=>valueOf(call.StopPointRef)+'@'+(callTime(call).time||'')).join('|');
    const key=id||fallback;
    if(!key)continue;
    const existing=merged.get(key);
    if(existing)existing.calls.push(...calls);else merged.set(key,{journey,calls:[...calls]});
  }
  return [...merged.entries()].map(([key,item])=>({key,journey:item.journey,calls:item.calls}));
}
function callStopName(call){
  return valueOf(call?.StopPointName)||valueOf(call?.StopName)||valueOf(call?.StopPointRef);
}
function makeHeap(){
  const data=[];
  return {
    push(item){let i=data.push(item)-1;while(i>0){const parent=(i-1)>>1;if(data[parent].distance<=item.distance)break;data[i]=data[parent];i=parent}data[i]=item},
    pop(){if(!data.length)return null;const top=data[0],last=data.pop();if(data.length){let i=0;while(true){const left=i*2+1,right=left+1;if(left>=data.length)break;let child=right<data.length&&data[right].distance<data[left].distance?right:left;if(data[child].distance>=last.distance)break;data[i]=data[child];i=child}data[i]=last}return top},
    get length(){return data.length}
  };
}
function buildGraph(LINE,DATA){
  const nodes=new Map();
  function keyOf(coord){return Number(coord[0]).toFixed(5)+','+Number(coord[1]).toFixed(5)}
  function ensure(coord){
    const key=keyOf(coord);let node=nodes.get(key);
    if(!node){node={key,coord:[Number(coord[0]),Number(coord[1])],edges:[]};nodes.set(key,node)}
    return node;
  }
  for(const feature of DATA.lines||[]){
    if(feature?.properties?.line!==LINE)continue;
    for(const path of coordinatesOf(feature)){
      for(let i=1;i<path.length;i++){
        const a=ensure(path[i-1]),b=ensure(path[i]),distance=haversine(a.coord,b.coord);
        if(distance<.5)continue;
        a.edges.push({to:b,distance});b.edges.push({to:a,distance});
      }
    }
  }
  return {nodes,nearest(coord){
    let best=null,bestDistance=Infinity;
    for(const node of nodes.values()){const d=haversine(node.coord,coord);if(d<bestDistance){bestDistance=d;best=node}}
    return bestDistance<1200?best:null;
  }};
}
function graphPath(graph,startCoord,endCoord){
  if(!graph?.nodes?.size)return null;
  const start=graph.nearest(startCoord),end=graph.nearest(endCoord);
  if(!start||!end)return null;
  if(start.key===end.key)return [start.coord,end.coord];
  const distance=new Map([[start.key,0]]),previous=new Map(),heap=makeHeap();heap.push({node:start,distance:0});
  while(heap.length){
    const current=heap.pop();if(current.distance!==distance.get(current.node.key))continue;
    if(current.node.key===end.key)break;
    for(const edge of current.node.edges){
      const candidate=current.distance+edge.distance;
      if(candidate>=(distance.get(edge.to.key)??Infinity))continue;
      distance.set(edge.to.key,candidate);previous.set(edge.to.key,current.node.key);heap.push({node:edge.to,distance:candidate});
    }
  }
  if(!distance.has(end.key))return null;
  const path=[];let key=end.key;
  while(key){const node=graph.nodes.get(key);if(!node)break;path.push(node.coord);if(key===start.key)break;key=previous.get(key)}
  path.reverse();if(path.length<2)return null;path[0]=startCoord;path[path.length-1]=endCoord;return path;
}
function interpolatePath(path,progress){
  if(!path||path.length<2)return null;
  const lengths=[],total=path.slice(1).reduce((sum,point,index)=>{const length=haversine(path[index],point);lengths.push(length);return sum+length},0);
  if(!total)return {coord:path[0],next:path[1]};
  let remaining=Math.max(0,Math.min(1,progress))*total;
  for(let i=0;i<lengths.length;i++){
    const length=lengths[i];
    if(remaining<=length||i===lengths.length-1){
      const ratio=length?remaining/length:0,a=path[i],b=path[i+1];
      return {coord:[a[0]+(b[0]-a[0])*ratio,a[1]+(b[1]-a[1])*ratio],next:b};
    }
    remaining-=length;
  }
  return {coord:path[path.length-1],next:path[path.length-1]};
}

function createModelLayer(L,map){
  const TrainLayer=L.Layer.extend({
    initialize(){this._trains=[];this._markers=[];this._origin=null;this._ratio=window.devicePixelRatio||1},
    onAdd(currentMap){
      this._map=currentMap;
      this._canvas=L.DomUtil.create('canvas','leaflet-train-models');
      this._canvas.style.pointerEvents='none';
      currentMap.getPane('train-models').appendChild(this._canvas);
      currentMap.on('moveend zoomend resize viewreset',this._reset,this);
      this._reset();
    },
    onRemove(currentMap){
      currentMap.off('moveend zoomend resize viewreset',this._reset,this);
      L.DomUtil.remove(this._canvas);this._canvas=null;this._markers=[];
    },
    setTrains(trains){this._trains=trains||[];this._reset()},
    redraw(){this._reset()},
    _reset(){
      if(!this._canvas||!this._map)return;
      const size=this._map.getSize(),ratio=Math.min(2,window.devicePixelRatio||1);
      this._ratio=ratio;this._canvas.style.width=size.x+'px';this._canvas.style.height=size.y+'px';
      this._canvas.width=Math.round(size.x*ratio);this._canvas.height=Math.round(size.y*ratio);
      this._origin=this._map.containerPointToLayerPoint([0,0]);L.DomUtil.setPosition(this._canvas,this._origin);
      this._draw();
    },
    _draw(){
      if(!this._canvas||!this._map)return;
      const ctx=this._canvas.getContext('2d');if(!ctx)return;
      const ratio=this._ratio||1;ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,this._canvas.width/ratio,this._canvas.height/ratio);
      const bounds=this._map.getBounds(),origin=this._origin,now=Date.now(),markers=[];
      for(const train of this._trains){
        const span=train.end-train.start;if(!Number.isFinite(span)||span<=0)continue;
        const progress=Math.max(0,Math.min(1,(now-train.start)/span));
        const point=interpolatePath(train.path,progress);if(!point||!bounds.contains([point.coord[1],point.coord[0]]))continue;
        const layerPoint=this._map.latLngToLayerPoint([point.coord[1],point.coord[0]]),local=layerPoint.subtract(origin);
        const nextPoint=this._map.latLngToLayerPoint([point.next[1],point.next[0]]),angle=Math.atan2(nextPoint.y-layerPoint.y,nextPoint.x-layerPoint.x);
        drawTrain(ctx,local.x,local.y,angle,train);
        markers.push({train,latlng:[point.coord[1],point.coord[0]],point:this._map.latLngToContainerPoint([point.coord[1],point.coord[0]])});
      }
      this._markers=markers;
    }
  });
  if(!map.getPane('train-models')){map.createPane('train-models');map.getPane('train-models').style.zIndex=625;map.getPane('train-models').style.pointerEvents='none'}
  const layer=new TrainLayer();layer.addTo(map);
  return {
    setTrains(trains){layer.setTrains(trains)},
    redraw(){layer.redraw()},
    remove(){layer.remove()},
    hit(point){
      let nearest=null,best=24;
      for(const marker of layer._markers){const d=point.distanceTo(marker.point);if(d<best){best=d;nearest=marker}}
      return nearest;
    }
  };
}
function polygon(ctx,points,fill){
  ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
}
function drawTrain(ctx,x,y,angle,train){
  const long=train.mode==='RER'||train.mode==='Transilien'?31:(train.mode==='Tramway'?26:23),wide=train.mode==='Tramway'?8:9;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.shadowColor='rgba(15,35,58,.28)';ctx.shadowBlur=6;ctx.shadowOffsetY=3;
  ctx.beginPath();ctx.ellipse(0,2,long*.55,wide*.95,0,0,Math.PI*2);ctx.fillStyle='rgba(15,35,58,.23)';ctx.fill();
  ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  polygon(ctx,[[-long/2,-wide/2+1],[long/2-4,-wide/2+1],[long/2+1,0],[long/2-3,wide/2+2],[-long/2,wide/2+2]],'#26384b');
  polygon(ctx,[[-long/2,-wide/2],[long/2-5,-wide/2],[long/2,0],[long/2-5,wide/2],[-long/2,wide/2]],train.color);
  polygon(ctx,[[-long/2,-wide/2],[long/2-5,-wide/2],[long/2-3,-wide/2+2],[-long/2+2,-wide/2+2]],'rgba(255,255,255,.62)');
  const windowCount=train.mode==='Tramway'?4:5,windowWidth=(long-8)/windowCount;
  for(let i=0;i<windowCount;i++){
    const left=-long/2+3+i*windowWidth;
    polygon(ctx,[[left,-wide/2+2],[left+windowWidth-1,-wide/2+2],[left+windowWidth-2,-1],[left+1,-1]],'rgba(17,48,75,.9)');
  }
  polygon(ctx,[[long/2-6,-wide/2+1],[long/2,0],[long/2-5,wide/2-1],[long/2-8,0]],'#163655');
  polygon(ctx,[[long/2-6,-wide/2+2],[long/2-2,0],[long/2-6,0]],'rgba(177,223,246,.9)');
  ctx.beginPath();ctx.arc(long/2-2,0,1.3,0,Math.PI*2);ctx.fillStyle='#ffe29a';ctx.fill();
  ctx.rotate(-angle);
  const label=train.line.replace(/^(METRO|TRAM|RER|TRAIN)\s*/i,'');
  const labelWidth=Math.max(14,label.length*5.2+7);
  ctx.shadowColor='rgba(15,35,58,.2)';ctx.shadowBlur=4;ctx.shadowOffsetY=1;
  ctx.beginPath();ctx.rect(-labelWidth/2,-15,labelWidth,10);ctx.fillStyle='#fff';ctx.fill();
  ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  ctx.fillStyle=train.color;ctx.font='800 7px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,0,-10);
  ctx.restore();
}

function installStyles(){
  if(document.getElementById('trainTrackerStyles'))return;
  const style=document.createElement('style');style.id='trainTrackerStyles';
  style.textContent='.leaflet-train-models{position:absolute;left:0;top:0;pointer-events:none}.train-tracker-panel{position:absolute;z-index:710;right:14px;bottom:146px;width:min(340px,calc(100vw - 28px));max-height:calc(100% - 170px);overflow:auto;padding:14px;border:1px solid #ffffffd9;border-radius:18px;background:#ffffffed;color:#26384d;font:12px/1.45 Inter,ui-sans-serif,system-ui,-apple-system,sans-serif;box-shadow:0 18px 48px #132a4540;backdrop-filter:blur(18px)}.train-tracker-panel[hidden]{display:none}.train-tracker-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}.train-tracker-header>div{display:grid;gap:2px}.train-tracker-header span{color:#64809e;font-size:8px;font-weight:850;letter-spacing:1px}.train-tracker-header strong{font-size:17px;letter-spacing:-.3px}.train-tracker-close{width:28px;height:28px;border:1px solid #dfe7ef;border-radius:50%;background:#f7f9fc;color:#52677f;font-size:19px;line-height:1}.train-tracker-label{display:block;margin:10px 0 5px;color:#516982;font-size:9px;font-weight:800;letter-spacing:.35px}.train-tracker-select,.train-tracker-key-row input{width:100%;height:38px;padding:0 10px;border:1px solid #dce5ef;border-radius:10px;background:#f7f9fc;color:#243b58;font:700 11px Inter,ui-sans-serif,system-ui,sans-serif;outline:none}.train-tracker-config{margin-top:11px;padding:10px;border:1px solid #e6ecf2;border-radius:13px;background:#f8fafc}.train-tracker-key-row{display:flex;gap:6px}.train-tracker-key-row input{min-width:0;flex:1;font-weight:600}.train-tracker-key-row button,.train-tracker-start,.train-tracker-stop{min-height:36px;padding:0 10px;border:0;border-radius:10px;background:#2d6cba;color:#fff;font-size:10px;font-weight:800;white-space:nowrap}.train-tracker-config small{display:block;margin:6px 0;color:#718198;font-size:9px}.train-tracker-config a{display:block;margin-top:5px;color:#315f9d;font-size:9px;font-weight:700;text-decoration:none}.train-tracker-config a:hover{text-decoration:underline}.train-tracker-actions{display:flex;gap:7px;margin-top:11px}.train-tracker-actions button[hidden]{display:none}.train-tracker-stop{background:#e8edf2;color:#43576e}.train-tracker-status{min-height:17px;margin:9px 0 0;color:#4b617a;font-size:10px;font-weight:720}.train-tracker-status.is-error{color:#ad3340}.train-tracker-status.is-good{color:#287453}.train-tracker-note{margin:8px 0 0;color:#738197;font-size:9px;line-height:1.45}.train-tracker-panel footer{margin-top:10px;padding-top:8px;border-top:1px solid #e6ecf2;color:#7a8798;font-size:8px;line-height:1.4}.dark-mode .train-tracker-panel{border-color:#344760;background:#101b2bed;color:#e3edf8}.dark-mode .train-tracker-header span,.dark-mode .train-tracker-label,.dark-mode .train-tracker-status,.dark-mode .train-tracker-note,.dark-mode .train-tracker-config small,.dark-mode .train-tracker-panel footer{color:#a7bad1}.dark-mode .train-tracker-close,.dark-mode .train-tracker-select,.dark-mode .train-tracker-key-row input,.dark-mode .train-tracker-config{border-color:#344760;background:#17263a;color:#e3edf8}.dark-mode .train-tracker-config a{color:#a8c6f5}.dark-mode .train-tracker-panel footer{border-color:#344760}@media(max-width:760px){.train-tracker-panel{right:10px;bottom:146px;width:min(340px,calc(100vw - 20px));max-height:calc(100% - 165px);padding:12px;border-radius:15px}.train-tracker-launch{right:10px}}';
  document.head.appendChild(style);
}
function collectTrips(items,lineName,lineMeta,DATA){
  const lineStations=(DATA.stations||[]).filter(feature=>feature?.properties?.line===lineName&&feature.geometry?.type==='Point');
  const byKey=new Map();
  for(const feature of lineStations){
    const name=feature.properties?.name,coord=feature.geometry?.coordinates;
    if(!name||!Array.isArray(coord)||coord.length<2)continue;
    for(const key of stationNameKeys(name))if(!byKey.has(key))byKey.set(key,{name,coord});
  }
  function findStop(name){
    const keys=stationNameKeys(name);
    for(const key of keys)if(byKey.has(key))return byKey.get(key);
    const target=new Set(normalizeName(name).split(' ').filter(token=>token.length>2));
    if(!target.size)return null;
    let best=null,bestScore=0;
    for(const [key,record] of byKey){
      const tokens=new Set(key.split(' ').filter(token=>token.length>2));
      let shared=0;for(const token of target)if(tokens.has(token))shared++;
      const score=shared/Math.max(target.size,tokens.size);
      if(score>bestScore){bestScore=score;best=record}
    }
    return bestScore>=.72?best:null;
  }
  let graph=null;const pathCache=new Map(),now=Date.now(),trains=[];
  for(const item of items){
    const journey=item.journey,calls=item.calls.map(call=>{
      const timing=callTime(call),station=findStop(callStopName(call));
      return {call,time:timing.time,estimated:timing.estimated,station,name:callStopName(call)};
    }).filter(call=>Number.isFinite(call.time));
    if(calls.length<2)continue;
    calls.sort((a,b)=>a.time-b.time);
    let active=null;
    for(let i=1;i<calls.length;i++){
      const a=calls[i-1],b=calls[i];
      if(!a.station||!b.station)continue;
      const startTiming=callTime(a.call,false),endTiming=callTime(b.call,true);
      if(!Number.isFinite(startTiming.time)||!Number.isFinite(endTiming.time)||endTiming.time<=startTiming.time||endTiming.time-startTiming.time>45*60*1000)continue;
      if(startTiming.time<=now&&now<=endTiming.time){active={a:{...a,time:startTiming.time,estimated:startTiming.estimated},b:{...b,time:endTiming.time,estimated:endTiming.estimated}};break}
    }
    if(!active)continue;
    const startCoord=active.a.station.coord,endCoord=active.b.station.coord;
    if(!graph)graph=buildGraph(lineName,DATA);
    const cacheKey=startCoord.join(',')+'>'+endCoord.join(',');
    let path=pathCache.get(cacheKey);
    if(!path){path=graphPath(graph,startCoord,endCoord)||[startCoord,endCoord];pathCache.set(cacheKey,path)}
    const mode=lineMeta[lineName]?.mode||'Metro',code=valueOf(journey.VehicleJourneyName)||valueOf(journey.PublishedLineName)||valueOf(journey.JourneyNote)||'';
    const destination=valueOf(journey.DestinationName)||valueOf(journey.DirectionName)||valueOf(active.b.call?.DestinationName)||'';
    const id=item.key+'|'+active.a.name+'|'+active.b.name;
    trains.push({id,line:lineName,mode,color:lineMeta[lineName]?.color||'#436fbe',code,destination,
      from:active.a.station.name,to:active.b.station.name,start:active.a.time,end:active.b.time,path,
      source:active.a.estimated||active.b.estimated?'Temps attendu':'Horaire théorique'});
  }
  const seen=new Set(),result=[];
  for(const train of trains){
    const key=[train.id,train.from,train.to].join('|');if(seen.has(key))continue;seen.add(key);result.push(train);
    if(result.length>=32)break;
  }
  return result;
}
function collectAllTrips(payload,lineMeta,DATA){
  const reverse=new Map(Object.entries(LINE_IDS).map(([name,id])=>[id,name])),grouped=new Map();
  for(const item of journeysOf(payload)){
    const raw=valueOf(item.journey?.LineRef),id=(raw.match(/C\d{5}/)||[])[0],lineName=reverse.get(id);
    if(!lineName||!lineMeta[lineName]||lineMeta[lineName].planned)continue;
    if(!grouped.has(lineName))grouped.set(lineName,[]);
    grouped.get(lineName).push(item);
  }
  const trains=[];
  for(const [lineName,items] of grouped){
    trains.push(...collectTrips(items,lineName,lineMeta,DATA));
    if(trains.length>=600)break;
  }
  return trains.slice(0,600);
}

export function mountTrainTracker({L,map,DATA,lineMeta}){
  installStyles();
  const button=document.getElementById('trainTrackingLaunch'),mapWrap=document.querySelector('.map-wrap');
  if(!button||!mapWrap||!L?.Layer)return null;
  const eligible=Object.keys(LINE_IDS).filter(name=>lineMeta[name]&&!lineMeta[name].planned&&(DATA.lines||[]).some(feature=>feature.properties?.line===name));
  const panel=document.createElement('section');panel.className='train-tracker-panel';panel.hidden=true;panel.setAttribute('aria-label','Suivi des rames');
  panel.innerHTML='<header class="train-tracker-header"><div><span>TRANSITLAB · BÊTA</span><strong>Rames estimées</strong></div><button type="button" class="train-tracker-close" aria-label="Fermer">×</button></header>'+
    '<label class="train-tracker-label" for="trainTrackingLine">Ligne suivie</label><select class="train-tracker-select" id="trainTrackingLine"></select>'+
    '<div class="train-tracker-config"><label class="train-tracker-label" for="trainTrackingKey">Clé API PRIM</label><div class="train-tracker-key-row"><input id="trainTrackingKey" type="password" autocomplete="off" placeholder="Saisir la clé PRIM"><button type="button" id="trainTrackingSaveKey">Enregistrer</button></div><small id="trainTrackingKeyState">Clé conservée uniquement dans ce navigateur.</small><a href="https://prim.iledefrance-mobilites.fr/fr/apis/idfm-ivtr-requete_ligne" target="_blank" rel="noopener noreferrer">Activer « Prochains passages — requête globale » pour toutes les lignes ↗</a><a href="https://prim.iledefrance-mobilites.fr/fr/apis/idfm-ivtr-requete_ligne" target="_blank" rel="noopener noreferrer">API « requête ligne » pour le filtre par ligne ↗</a></div>'+
    '<div class="train-tracker-actions"><button type="button" class="train-tracker-start" id="trainTrackingStart">Suivre cette ligne</button><button type="button" class="train-tracker-stop" id="trainTrackingStop" hidden>Arrêter</button></div>'+
    '<p class="train-tracker-status" aria-live="polite">Choisis une ligne puis ajoute ta clé PRIM.</p>'+
    '<p class="train-tracker-note">Miniatures 3D simplifiées · positions estimées à partir des passages annoncés. Ce ne sont pas des positions GPS ; la couverture varie selon les lignes.</p>'+
    '<footer>Source des horaires et du temps réel : Île-de-France Mobilités · PRIM · Licence Mobilité.</footer>';
  mapWrap.appendChild(panel);
  const lineSelect=panel.querySelector('#trainTrackingLine'),keyInput=panel.querySelector('#trainTrackingKey'),keyState=panel.querySelector('#trainTrackingKeyState'),
    saveKey=panel.querySelector('#trainTrackingSaveKey'),startButton=panel.querySelector('#trainTrackingStart'),stopButton=panel.querySelector('#trainTrackingStop'),
    status=panel.querySelector('.train-tracker-status'),closeButton=panel.querySelector('.train-tracker-close');
  const allOption=document.createElement('option');allOption.value='__all';allOption.textContent='Toutes les lignes';lineSelect.appendChild(allOption);
  for(const name of eligible.sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}))){
    const option=document.createElement('option');option.value=name;option.textContent=name;lineSelect.appendChild(option);
  }
  lineSelect.value='__all';
  startButton.textContent='Suivre toutes les lignes';
  let layer=null,active=false,refreshTimer=0,motionTimer=0,controller=null,disposed=false;
  function ensureLayer(){if(!layer)layer=createModelLayer(L,map);return layer}
  function showTrainPopup(event){
    if(!active||!layer)return;
    const marker=layer.hit(event.containerPoint);if(!marker)return;
    const train=marker.train,progress=Math.max(0,Math.min(1,(Date.now()-train.start)/(train.end-train.start)));
    const remaining=Math.max(0,Math.round((train.end-Date.now())/60000));
    const title=escapeHtml(train.line),mission=train.code?'<br><small>Mission '+escapeHtml(train.code)+'</small>':'';
    const destination=train.destination?'<br>Direction : '+escapeHtml(train.destination):'';
    const content='<strong>'+title+'</strong>'+mission+'<br>'+escapeHtml(train.from)+' → '+escapeHtml(train.to)+destination+
      '<br><small>'+escapeHtml(train.source)+' · environ '+remaining+' min avant le prochain arrêt · estimation '+Math.round(progress*100)+' %</small>';
    L.popup({offset:[0,-7],maxWidth:250}).setLatLng(marker.latlng).setContent(content).openOn(map);
  }
  map.on('click',showTrainPopup);
  function storedKey(){try{return localStorage.getItem(KEY_STORAGE)||''}catch{return ''}}
  function setStatus(message,type){status.textContent=message;status.classList.toggle('is-error',type==='error');status.classList.toggle('is-good',type==='good')}
  function stop(){
    active=false;clearTimeout(refreshTimer);clearInterval(motionTimer);refreshTimer=0;motionTimer=0;
    controller?.abort();controller=null;layer?.setTrains([]);startButton.hidden=false;stopButton.hidden=true;
  }
  function schedule(){clearTimeout(refreshTimer);if(active&&!document.hidden)refreshTimer=setTimeout(refresh,REFRESH_MS)}
  async function refresh(){
    if(!active||disposed||document.hidden)return;
    const key=storedKey(),line=lineSelect.value,ref=LINE_IDS[line],allLines=line==='__all';
    if(!key){setStatus('Ajoute une clé API PRIM pour démarrer.','error');stop();return}
    if(!allLines&&!ref){setStatus('Cette ligne ne possède pas encore de référence PRIM configurée.','error');stop();return}
    controller?.abort();controller=new AbortController();
    const url=new URL(allLines?API_GLOBAL_URL:API_URL);url.searchParams.set('LineRef',allLines?'ALL':'STIF:Line::'+ref+':');
    setStatus(allLines?'Récupération des passages PRIM sur toutes les lignes…':'Récupération des passages PRIM pour '+line+'…');
    try{
      const response=await fetch(url,{method:'GET',headers:{apikey:key,Accept:'application/json'},cache:'no-store',signal:controller.signal});
      if(!response.ok){
        if(response.status===401||response.status===403)throw new Error('Clé refusée ou API « requête ligne » non activée dans PRIM.');
        if(response.status===429)throw new Error('Quota PRIM atteint. Le prochain essai aura lieu dans 120 secondes.');
        throw new Error('PRIM a répondu avec le code '+response.status+'.');
      }
      const payload=await response.json(),trains=allLines?collectAllTrips(payload,lineMeta,DATA):collectTrips(journeysOf(payload),line,lineMeta,DATA);
      ensureLayer().setTrains(trains);
      const time=new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit'}).format(new Date());
      const scope=allLines?'sur le réseau couvert':'sur '+line;
      setStatus(trains.length?trains.length+' rame(s) estimée(s) '+scope+' · mise à jour '+time:'Aucune rame exploitable '+scope+' pour le moment. Couverture et passages disponibles variables.',trains.length?'good':'');
    }catch(error){
      if(error?.name==='AbortError')return;
      layer?.setTrains([]);
      const message=error instanceof TypeError?'Connexion PRIM impossible depuis le navigateur (réseau ou CORS). Un proxy serveur sera nécessaire.':(error?.message||'Échec de la requête PRIM.');
      setStatus(message,'error');
    }finally{
      if(active){controller=null;schedule()}
    }
  }
  function start(){
    if(!eligible.length){setStatus('Aucune ligne ferroviaire éligible dans le réseau chargé.','error');return}
    if(!storedKey()){setStatus('Enregistre d’abord une clé API PRIM.','error');keyInput.focus();return}
    active=true;ensureLayer();startButton.hidden=true;stopButton.hidden=false;setStatus('Connexion à PRIM…');
    clearInterval(motionTimer);motionTimer=setInterval(()=>{if(!document.hidden)layer?.redraw()},MOTION_MS);refresh();
  }
  saveKey.addEventListener('click',()=>{
    const value=keyInput.value.trim();if(!value){setStatus('Saisis une clé PRIM avant de l’enregistrer.','error');keyInput.focus();return}
    try{localStorage.setItem(KEY_STORAGE,value);keyInput.value='';keyState.textContent='Clé conservée uniquement dans ce navigateur.';setStatus('Clé enregistrée. Tu peux lancer le suivi.','good')}
    catch{setStatus('Le navigateur ne permet pas de conserver la clé localement.','error')}
  });
  keyInput.addEventListener('keydown',event=>{if(event.key==='Enter')saveKey.click()});
  stopButton.addEventListener('click',()=>{stop();setStatus('Suivi arrêté.')});
  closeButton.addEventListener('click',()=>{panel.hidden=true;button.setAttribute('aria-expanded','false')});
  button.setAttribute('aria-expanded','false');
  button.addEventListener('click',()=>{panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden&&storedKey())keyState.textContent='Une clé PRIM est enregistrée dans ce navigateur.'});
  lineSelect.addEventListener('change',()=>{startButton.textContent=lineSelect.value==='__all'?'Suivre toutes les lignes':'Suivre cette ligne';if(active){clearTimeout(refreshTimer);refresh();}});
  document.addEventListener('visibilitychange',()=>{
    if(!active)return;
    if(document.hidden){clearTimeout(refreshTimer);controller?.abort();layer.redraw()}
    else refresh();
  });
  return {toggle(){button.click()},stop(){stop();disposed=true;map.off('click',showTrainPopup);panel.remove();layer?.remove()}};
}
