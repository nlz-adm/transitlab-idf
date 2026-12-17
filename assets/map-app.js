(() => {
'use strict';
if('serviceWorker' in navigator){navigator.serviceWorker.register(new URL('sw.js?v=idf-train-tracking-20261217-v25',document.baseURI),{scope:new URL('./',document.baseURI).pathname}).catch(()=>{});}
const DATA_CACHE_DB='transitlab-data-vnext',DATA_CACHE_STORE='json';
function openDataCache(){if(!('indexedDB' in window))return Promise.reject(new Error('IndexedDB indisponible'));return new Promise((resolve,reject)=>{const request=indexedDB.open(DATA_CACHE_DB,1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(DATA_CACHE_STORE))request.result.createObjectStore(DATA_CACHE_STORE)};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||new Error('Cache indisponible'))})}
async function readCachedJson(key){try{const db=await openDataCache();return await new Promise((resolve,reject)=>{const request=db.transaction(DATA_CACHE_STORE,'readonly').objectStore(DATA_CACHE_STORE).get(key);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}catch{return undefined}}
async function writeCachedJson(key,value){try{const db=await openDataCache();await new Promise((resolve,reject)=>{const request=db.transaction(DATA_CACHE_STORE,'readwrite').objectStore(DATA_CACHE_STORE).put(value,key);request.onsuccess=resolve;request.onerror=()=>reject(request.error)})}catch{} }
async function fetchJson(url,options={}){const key=String(url),network=fetch(url,options).then(response=>{if(!response.ok)throw new Error('Chargement impossible ('+response.status+')');return response.json()}).then(value=>{writeCachedJson(key,value);return value}),cached=await readCachedJson(key);if(cached!==undefined){network.catch(()=>{});return cached}return network}
const LINE_LOGOS={"METRO 1":"assets/lines-mini/metro-m1.png","METRO 2":"assets/lines-mini/metro-m2.png","METRO 3":"assets/lines-mini/metro-m3.png","METRO 3bis":"assets/lines-mini/metro-m3bis.png","METRO 4":"assets/lines-mini/metro-m4.png","METRO 5":"assets/lines-mini/metro-m5.png","METRO 6":"assets/lines-mini/metro-m6.png","METRO 7":"assets/lines-mini/metro-m7.png","METRO 7bis":"assets/lines-mini/metro-m7bis.png","METRO 8":"assets/lines-mini/metro-m8.png","METRO 9":"assets/lines-mini/metro-m9.png","METRO 10":"assets/lines-mini/metro-m10.png","METRO 11":"assets/lines-mini/metro-m11.png","METRO 12":"assets/lines-mini/metro-m12.png","METRO 13":"assets/lines-mini/metro-m13.png","METRO 14":"assets/lines-mini/metro-m14.png","M15":"assets/lines-mini/metro-m15.png","M16":"assets/lines-mini/metro-m16.png","M17":"assets/lines-mini/metro-m17.png","M18":"assets/lines-mini/metro-m18.png","RER A":"assets/lines-mini/rer-a.png","RER B":"assets/lines-mini/rer-b.png","RER C":"assets/lines-mini/rer-c.png","RER D":"assets/lines-mini/rer-d.png","RER E":"assets/lines-mini/rer-e.png","TRAIN H":"assets/lines-mini/transilien-h.png","TRAIN J":"assets/lines-mini/transilien-j.png","TRAIN K":"assets/lines-mini/transilien-k.png","TRAIN L":"assets/lines-mini/transilien-l.png","TRAIN N":"assets/lines-mini/transilien-n.png","TRAIN P":"assets/lines-mini/transilien-p.png","TRAIN R":"assets/lines-mini/transilien-r.png","TRAIN U":"assets/lines-mini/transilien-u.png","TRAIN V":"assets/lines-mini/transilien-v.png","TRAM 1":"assets/lines-mini/tram-t1.png","TRAM 2":"assets/lines-mini/tram-t2.png","TRAM 3a":"assets/lines-mini/tram-t3a.png","TRAM 3b":"assets/lines-mini/tram-t3b.png","TRAM 4":"assets/lines-mini/tram-t4.png","TRAM 5":"assets/lines-mini/tram-t5.png","TRAM 6":"assets/lines-mini/tram-t6.png","TRAM 7":"assets/lines-mini/tram-t7.png","TRAM 8":"assets/lines-mini/tram-t8.png","TRAM 9":"assets/lines-mini/tram-t9.png","TRAM 10":"assets/lines-mini/tram-t10.png","TRAM 11":"assets/lines-mini/tram-t11.png","TRAM 12":"assets/lines-mini/tram-t12.png","TRAM 13":"assets/lines-mini/tram-t13.png","TRAM 14":"assets/lines-mini/tram-t14.png"};
// Miroir minuscule de LINE_LOGOS, construit tôt : la boucle d'init des lignes
// personnalisées lit customLineOfficialLogoUrl avant l'ancienne position.
const LINE_LOGOS_LC={};for(const key in LINE_LOGOS)LINE_LOGOS_LC[key.toLowerCase()]=LINE_LOGOS[key];
fetchJson(new URL('assets/network-data.json?v=idf-custom-transport-20261026',document.baseURI),{cache:'no-store'}).then(async DATA=>{
let optionalReady=false,optionalPromise=null,populationRecordByCode;DATA.employmentZones=DATA.employmentZones||[];DATA.populationDensity=DATA.populationDensity||[];DATA.educationPlaces=DATA.educationPlaces||[];
function ensureOptionalData(){if(optionalReady)return Promise.resolve(DATA);if(optionalPromise)return optionalPromise;optionalPromise=fetchJson(new URL('assets/network-optional.json?v=idf-custom-transport-20261026',document.baseURI),{cache:'no-store'}).then(extra=>{Object.assign(DATA,extra);rebuildEmploymentZones();if(typeof populationRecordByCode!=='undefined')populationRecordByCode=new Map((DATA.populationDensity||[]).map(record=>[String(record.code),record]));optionalReady=true;return DATA});return optionalPromise}
let immersiveMap=null,immersiveViewOpen=false;const THEME_STORAGE='idf-map-theme-v1',themeToggle=document.getElementById('themeToggle');
function setDarkMode(enabled,persist=true){document.body.classList.toggle('dark-mode',enabled);if(themeToggle){themeToggle.setAttribute('aria-pressed',String(enabled));themeToggle.title=enabled?'Désactiver le mode sombre':'Activer le mode sombre';themeToggle.querySelector('.theme-icon').textContent=enabled?'☀':'☾';themeToggle.querySelector('.theme-label').textContent=enabled?'Clair':'Sombre'}if(persist){try{localStorage.setItem(THEME_STORAGE,enabled?'dark':'light')}catch{}}}
let darkMode=false;try{darkMode=localStorage.getItem(THEME_STORAGE)==='dark'}catch{}setDarkMode(darkMode,false);themeToggle?.addEventListener('click',()=>{setDarkMode(!document.body.classList.contains('dark-mode'));applyBasemapSource()});const FALLBACK={'TRAIN J':'#cec73d'};
const lineNames=[...new Set(DATA.lines.map(f=>f.properties.line))].sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}));
const lineMeta={};
for(const name of lineNames){const first=DATA.lines.find(x=>x.properties.line===name).properties,f=DATA.lines.find(x=>x.properties.line===name&&x.properties.color);lineMeta[name]={mode:first.mode,color:f?'#'+f.properties.color:(FALLBACK[name]||'#65758b'),planned:!!first.planned,period:first.period||'',periodDetail:first.periodDetail||''};if(LINE_LOGOS[name])lineMeta[name].logo=LINE_LOGOS[name];else{const mode=lineMeta[name].mode,code=customLineCode(name,mode);if(mode==='RER'){const c=code.toLowerCase();const officialName='RER '+c.toUpperCase();if(LINE_LOGOS[officialName])lineMeta[name].logo=LINE_LOGOS[officialName]}else if(mode==='Transilien'){const c=code.toLowerCase();const officialName='TRAIN '+c.toUpperCase();if(LINE_LOGOS[officialName])lineMeta[name].logo=LINE_LOGOS[officialName]}else if(mode==='Tramway'){const c=code.toLowerCase();const officialName='TRAM '+c.toUpperCase();if(LINE_LOGOS[officialName])lineMeta[name].logo=LINE_LOGOS[officialName]}}}
const sharedTrackEdges=new Map(),sharedTrackVertices=new Map(),shiftedFeatureCache=new WeakMap();
function railCoordKey(c){return Number(c[0]).toFixed(5)+','+Number(c[1]).toFixed(5)}
function railEdgeKey(a,b){const ka=railCoordKey(a),kb=railCoordKey(b);return ka<kb?ka+'|'+kb:kb+'|'+ka}
function normalizeSharedTrackSegmentation(lines){
 const gridStep=.0001,toleranceMeters=.35,grid=new Map(),points=[];
 const key=(x,y)=>Math.floor(x/gridStep)+','+Math.floor(y/gridStep);
 for(const feature of lines||[]){
  const geometry=feature.geometry;if(!geometry||!['LineString','MultiLineString'].includes(geometry.type))continue;
  const chains=geometry.type==='MultiLineString'?geometry.coordinates:[geometry.coordinates];
  for(const coords of chains||[])for(const coord of coords||[]){
   if(!Array.isArray(coord)||coord.length<2)continue;
   const point={coord:[Number(coord[0]),Number(coord[1])],line:String(feature.properties?.line||'')};
   if(!point.coord.every(Number.isFinite))continue;
   points.push(point);const cell=key(point.coord[0],point.coord[1]);
   if(!grid.has(cell))grid.set(cell,[]);grid.get(cell).push(point);
  }
 }
 const metersPerDegree=111320;
 for(const feature of lines||[]){
  const geometry=feature.geometry;if(!geometry||!['LineString','MultiLineString'].includes(geometry.type))continue;
  const chains=geometry.type==='MultiLineString'?geometry.coordinates:[geometry.coordinates];
  const splitChains=(chains||[]).map(coords=>{
   if(!Array.isArray(coords)||coords.length<2)return coords;
   const output=[coords[0]];
   for(let i=1;i<coords.length;i++){
    const a=coords[i-1],b=coords[i],latScale=Math.cos(((a[1]+b[1])/2)*Math.PI/180);
    const dx=(b[0]-a[0])*metersPerDegree*latScale,dy=(b[1]-a[1])*metersPerDegree,len2=dx*dx+dy*dy;
    if(len2<1e-8){output.push(b);continue}
    const minX=Math.floor(Math.min(a[0],b[0])/gridStep),maxX=Math.floor(Math.max(a[0],b[0])/gridStep);
    const minY=Math.floor(Math.min(a[1],b[1])/gridStep),maxY=Math.floor(Math.max(a[1],b[1])/gridStep),candidates=new Map();
    for(let gx=minX-1;gx<=maxX+1;gx++)for(let gy=minY-1;gy<=maxY+1;gy++)for(const point of grid.get(gx+','+gy)||[]){
     const p=point.coord;if(point.line===String(feature.properties?.line||''))continue;if((p[0]===a[0]&&p[1]===a[1])||(p[0]===b[0]&&p[1]===b[1]))continue;
     const px=(p[0]-a[0])*metersPerDegree*latScale,py=(p[1]-a[1])*metersPerDegree,t=(px*dx+py*dy)/len2;
     if(t<=1e-6||t>=1-1e-6)continue;
     const distance=Math.hypot(px-t*dx,py-t*dy);if(distance>toleranceMeters)continue;
     const rounded=Number(t.toFixed(10));if(!candidates.has(rounded))candidates.set(rounded,p);
    }
    for(const [,point] of [...candidates].sort((u,v)=>u[0]-v[0]))output.push(point.slice());
    output.push(b);
   }
   return output;
  });
  if(geometry.type==='MultiLineString')geometry.coordinates=splitChains;else geometry.coordinates=splitChains[0];
 }
 return lines;
}
function splitRepeatedRouteChains(lines){
 const output=[];
 const coordKey=coord=>Number(coord[0]).toFixed(9)+','+Number(coord[1]).toFixed(9);
 const repairChain=(feature,initial)=>{
  let coords=initial.map(coord=>coord.slice()),guard=0;
  while(coords.length>=2&&guard++<initial.length+2){
   const seen=new Map();let repeat=null;
   for(let i=0;i<coords.length;i++){
    const key=coordKey(coords[i]);
    if(seen.has(key)&&i<coords.length-1){repeat={start:seen.get(key),end:i};break}
    if(!seen.has(key))seen.set(key,i);
   }
   if(!repeat)break;
   const {start,end}=repeat;
   // Keep any prefix before the repeated junction as its own branch. The
   // repeated section is reversed and joined to the suffix, avoiding the
   // long artificial "return" segment produced by concatenating route pieces
   // whose directions disagree.
   const prefix=coords.slice(0,start+1);
   if(prefix.length>=2)output.push({...feature,geometry:{type:'LineString',coordinates:prefix}});
   coords=coords.slice(start,end).reverse().concat(coords.slice(end+1));
  }
  if(coords.length>=2)output.push({...feature,geometry:{type:'LineString',coordinates:coords}});
 };
 for(const feature of lines||[]){
  const geometry=feature.geometry;
  if(!geometry||!['LineString','MultiLineString'].includes(geometry.type)){output.push(feature);continue}
  const chains=geometry.type==='MultiLineString'?geometry.coordinates:[geometry.coordinates];
  for(const coords of chains||[])if(Array.isArray(coords)&&coords.length>=2)repairChain(feature,coords);
 }
 return output;
}
// Prefer official IDFM geometry. Try the generated local asset first; if it is missing,
// fetch the authoritative GeoJSON export directly so a failed scheduled refresh does not
// silently leave the map on the bundled network.
const normalizeOfficialLine = value => {
 let line=String(value||'').toUpperCase().replace(/-/g,' ').replace(/\s+/g,' ').trim();
 line=line.replace(/^TRAMWAY T/,'TRAM ').replace(/^TRAM T/,'TRAM ').replace(/^METRO M/,'METRO ');
 if(/^M\d+$/.test(line))line='METRO '+line.slice(1);
 else if(/^T\d+$/.test(line))line='TRAM '+line.slice(1);
 else if(/^LIGNE /.test(line))line='TRAIN '+line.slice(6);
 return line;
};
const normalizeOfficialFeature = feature => {
 const p=feature?.properties||{}, raw=String(p.mode||p.reseau||'').toUpperCase();
 const line=normalizeOfficialLine(p.res_com||p.nomlong||p.nom_long||p.route_long_name||p.route_short_name||p.line||p.libelle||p.nom||'');
 if(!line||!feature?.geometry||!['LineString','MultiLineString'].includes(feature.geometry.type))return null;
 let mode='Transilien';
 if(line.startsWith('METRO ')||raw.includes('METRO'))mode='Metro';
 else if(line.startsWith('RER ')||raw.includes('RER'))mode='RER';
 else if(line.startsWith('TRAM ')||raw.includes('TRAM'))mode='Tramway';
 else if(line==='C1'||raw.includes('CABLE')||raw.includes('NAVETTE'))mode='Navette';
 let color=String(p.colourweb_hexa||p.couleur||p.color||p.route_color||'65758b').replace(/^#/,'').toLowerCase();
 if(!/^[0-9a-f]{6}$/.test(color))color='65758b';
 return {type:'Feature',properties:{...p,line,mode,color,source:'Île-de-France Mobilités'},geometry:feature.geometry};
};
try {
 let officialRail;
 const localResponse=await fetch(new URL('assets/official-rail-traces.json?v=idfm-rail-v3',document.baseURI),{cache:'no-store'});
 if(localResponse.ok)officialRail=await localResponse.json();
 else {
  console.warn('TransitLab: fichier officiel local absent (HTTP '+localResponse.status+'); tentative sur la source IDFM');
  const sourceResponse=await fetch('https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/traces-du-reseau-ferre-idf/exports/geojson',{cache:'no-store'});
  if(!sourceResponse.ok)throw new Error('Source IDFM HTTP '+sourceResponse.status);
  officialRail=await sourceResponse.json();
 }
 const officialFeatures=(officialRail?.features||[]).map(normalizeOfficialFeature).filter(Boolean);
 const officialLineNames=new Set(officialFeatures.map(feature=>feature.properties.line));
 if(officialFeatures.length>=500&&officialLineNames.size>=20&&officialLineNames.has('RER C')&&officialLineNames.has('TRAM 6')){
  // Harmonise les noms officiels avec ceux du dataset embarqué (M3bis, M7bis,
  // T3a, T3b…). Sans cette normalisation, les lignes de la légende ne trouvent
  // plus leur tracé et disparaissent de la carte.
  const bundledByLower=new Map(DATA.lines.map(feature=>[String(feature.properties?.line||'').toLowerCase(),feature.properties.line]));
  for(const feature of officialFeatures){
   const bundledName=bundledByLower.get(String(feature.properties.line||'').toLowerCase());
   if(bundledName)feature.properties.line=bundledName;
  }
  // Les lignes sans tracé officiel (le GPE en projet) gardent leur tracé embarqué,
  // sinon M15-M18 disparaissent de la carte.
  const officialNames=new Set(officialFeatures.map(feature=>feature.properties.line));
  const officialLower=new Set([...officialNames].map(name=>name.toLowerCase()));
  const bundledKept=DATA.lines.filter(feature=>{
   const name=String(feature.properties?.line||'');
   if(officialLower.has(name.toLowerCase()))return false;
   if(!/^M(1[5-8])$/.test(name))return false;
   return true;
  });
  DATA.lines=[...officialFeatures,...bundledKept];
  console.info('TransitLab: tracés ferrés officiels IDFM chargés',officialFeatures.length,'tronçons',officialLineNames.size,'lignes');
 } else throw new Error('Export incomplet: '+officialFeatures.length+' tronçons / '+officialLineNames.size+' lignes');
} catch(error) { console.error('TransitLab: import officiel IDFM impossible; réseau embarqué conservé',error?.message||error); }
DATA.lines=splitRepeatedRouteChains(DATA.lines);
normalizeSharedTrackSegmentation(DATA.lines);
const buildSharedTrackIndex=lines=>{if(!window.Worker)return Promise.resolve(null);return new Promise(resolve=>{let worker;try{worker=new Worker(new URL('assets/line-index-worker.js',document.baseURI),{type:'module'})}catch{resolve(null);return}const done=value=>{worker.terminate();resolve(value)};worker.onmessage=event=>done(event.data);worker.onerror=()=>done(null);worker.postMessage({type:'indexSharedTracks',lines})})};
const sharedIndex=await buildSharedTrackIndex(DATA.lines);
if(sharedIndex?.edges){for(const record of sharedIndex.edges){const edge={a:record.a,b:record.b,lines:new Set(record.lines),offsets:new Map(record.offsets)};sharedTrackEdges.set(railEdgeKey(edge.a,edge.b),edge);for(const coord of [edge.a,edge.b]){const vertexKey=railCoordKey(coord);if(!sharedTrackVertices.has(vertexKey))sharedTrackVertices.set(vertexKey,[]);sharedTrackVertices.get(vertexKey).push(edge)}}}else{for(const feature of DATA.lines){const name=feature.properties.line,coordinates=feature.geometry.coordinates;if(feature.geometry.type!=='LineString')continue;for(let i=1;i<coordinates.length;i++){const a=coordinates[i-1],b=coordinates[i],key=railEdgeKey(a,b);let edge=sharedTrackEdges.get(key);if(!edge){edge={a:a.slice(),b:b.slice(),lines:new Set(),offsets:new Map()};sharedTrackEdges.set(key,edge)}edge.lines.add(name)}}for(const [key,edge] of sharedTrackEdges){if(edge.lines.size<2){sharedTrackEdges.delete(key);continue}const names=[...edge.lines].sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}));names.forEach((name,index)=>edge.offsets.set(name,index-(names.length-1)/2));for(const coord of [edge.a,edge.b]){const vertexKey=railCoordKey(coord);if(!sharedTrackVertices.has(vertexKey))sharedTrackVertices.set(vertexKey,[]);sharedTrackVertices.get(vertexKey).push(edge)}}}
function buildRailUnsharedVertices(lines,edges,edgeKey,coordKey){
 const pinned=new Map();
 for(const feature of lines||[]){
  const name=String(feature.properties?.line||''),geometry=feature.geometry;
  if(!name||!geometry)continue;
  const chains=geometry.type==='MultiLineString'?geometry.coordinates:[geometry.coordinates];
  for(const coords of chains||[]){
   for(let i=1;i<coords.length;i++){
    const a=coords[i-1],b=coords[i],edge=edges.get(edgeKey(a,b));
    if(edge?.offsets.has(name))continue;
    for(const coord of [a,b]){
     if(!pinned.has(name))pinned.set(name,new Set());
     pinned.get(name).add(coordKey(coord));
    }
   }
  }
 }
 return pinned;
}
const railUnsharedVerticesByLine=buildRailUnsharedVertices(DATA.lines,sharedTrackEdges,railEdgeKey,railCoordKey);
function isRailVertexPinned(name,coord){return railUnsharedVerticesByLine.get(name)?.has(railCoordKey(coord))||false}
function pinRailStationVertices(stations,placements,pinned,stationKey,coordKey){
 for(const feature of stations||[]){
  const name=String(feature.properties?.line||''),coord=feature.geometry?.coordinates;
  if(!name||!Array.isArray(coord))continue;
  const placement=placements.get(name+'|'+stationKey(coord[0],coord[1]));
  if(!placement?.segment)continue;
  if(!pinned.has(name))pinned.set(name,new Set());
  pinned.get(name).add(coordKey(placement.segment[0]));
  pinned.get(name).add(coordKey(placement.segment[1]));
 }
}
function railNormal(edge,zoom){const a=map.project([edge.a[1],edge.a[0]],zoom),b=map.project([edge.b[1],edge.b[0]],zoom),dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1;return[-dy/length,dx/length]}
function offsetRailCoordinate(coord,name,zoom,spacing=5,neighbors=[]){
 if(isRailVertexPinned(name,coord))return coord.slice();
 const normals=[];
 for(const pair of neighbors){
  const edge=sharedTrackEdges.get(railEdgeKey(pair[0],pair[1]));
  if(!edge||!edge.offsets.has(name))continue;
  const normal=railNormal(edge,zoom),amount=edge.offsets.get(name)*spacing;
  normals.push([normal[0]*amount,normal[1]*amount,normal[0],normal[1],amount]);
 }
 if(!normals.length)return coord.slice();
 let dx=0,dy=0;
 if(normals.length===1){dx=normals[0][0];dy=normals[0][1]}
 else{
  const n0=normals[0],n1=normals[1],sx=n0[2]+n1[2],sy=n0[3]+n1[3],sumLength=Math.hypot(sx,sy);
  const dot=Math.max(.25,Math.abs((sx/(sumLength||1))*n0[2]+(sy/(sumLength||1))*n0[3]));
  const miter=Math.min(2.5,1/dot),direction=(n0[4]+n1[4])<0?-1:1;
  if(sumLength<1e-5||n0[4]*n1[4]<0){dx=n0[0];dy=n0[1]}
  else{dx=sx/sumLength*Math.abs((n0[4]+n1[4])/2)*miter*direction;dy=sy/sumLength*Math.abs((n0[4]+n1[4])/2)*miter*direction}
 }
 const point=map.project([coord[1],coord[0]],zoom),shifted=map.unproject(L.point(point.x+dx,point.y+dy),zoom);
 return[shifted.lng,shifted.lat]
}
function offsetRailChain(coords,name,zoom,spacing=5,origins=null){
 const usesOrigins=origins&&origins.length===coords.length,anchorKeys=railAnchorKeysByLine.get(name);
 return coords.map((coord,index)=>{
  // Un sommet broché exactement sur la pastille d'une gare d'interconnexion
  // n'est jamais décalé : la ligne doit rester accrochée au point de gare.
  if(usesOrigins&&anchorKeys&&anchorKeys.has(railCoordKey(coord)))return coord.slice();
  const raw=usesOrigins?origins[index]:coord,neighbors=[];
  if(index>0)neighbors.push(usesOrigins?[origins[index-1],raw]:[coords[index-1],coord]);
  if(index+1<coords.length)neighbors.push(usesOrigins?[raw,origins[index+1]]:[coord,coords[index+1]]);
  const shift=offsetRailCoordinate(raw,name,zoom,spacing,neighbors);
  if(!usesOrigins)return shift;
  if(raw[0]===coord[0]&&raw[1]===coord[1])return shift;
  return[shift[0]+coord[0]-raw[0],shift[1]+coord[1]-raw[1]];
 })
}
function offsetRailFeature(feature,name,zoom,spacing=5){let cache=shiftedFeatureCache.get(feature);if(!cache){cache=new Map();shiftedFeatureCache.set(feature,cache)}const cacheKey=name+'|'+zoom.toFixed(2)+'|'+spacing;if(cache.has(cacheKey)){const cached=cache.get(cacheKey);cache.delete(cacheKey);cache.set(cacheKey,cached);return cached}const geometry=feature.geometry,origins=feature.__convergedOrigins||null,coordinates=geometry.type==='MultiLineString'?geometry.coordinates.map((part,index)=>offsetRailChain(part,name,zoom,spacing,origins?origins[index]:null)):offsetRailChain(geometry.coordinates,name,zoom,spacing,origins),shifted={...feature,geometry:{...geometry,coordinates}};cache.set(cacheKey,shifted);while(cache.size>2)cache.delete(cache.keys().next().value);return shifted}
function offsetRailPointOnSegment(name,coord,a,b,zoom,spacing=5){return offsetRailCoordinate(coord,name,zoom,spacing,[[a,b]])}
function offsetRailStation(name,coord,zoom){if(isRailVertexPinned(name,coord))return coord.slice();const edges=sharedTrackVertices.get(railCoordKey(coord))||[];if(!edges.length)return coord.slice();let best=null,bestAmount=0;for(const edge of edges){if(!edge.offsets.has(name))continue;const amount=Math.abs(edge.offsets.get(name));if(amount>bestAmount){best=edge;bestAmount=amount}}if(!best)return coord.slice();const normal=railNormal(best,zoom),point=map.project([coord[1],coord[0]],zoom),shifted=map.unproject(L.point(point.x+normal[0]*best.offsets.get(name)*5,point.y+normal[1]*best.offsets.get(name)*5),zoom);return[shifted.lng,shifted.lat]}
const map=L.map('map',{zoomControl:true,preferCanvas:true,renderer:L.canvas({padding:.2}),minZoom:1}).setView([48.79,2.43],9);map.zoomControl.setPosition('bottomleft');if(new URLSearchParams(location.search).has('test')){window.__transitLabMap=map;window.__transitLabTest=true;window.transitLab={get userLines(){return userLines},get activeId(){return activeId},customLineOfficialLogoUrl,refreshCustomLineLogo,customLineCode,customLineMode,linesMiniPngForLine}}map.createPane('population-density');map.getPane('population-density').style.zIndex=350;map.createPane('hydrography');map.getPane('hydrography').style.zIndex=365;map.createPane('gpe-stations');map.getPane('gpe-stations').style.zIndex=620;map.attributionControl.setPrefix(false);map.attributionControl.addAttribution('Hydrographie © OpenStreetMap contributors');
const OYMAP_TILE_TEMPLATE='https://t{s}-ratp-prod3.onyourmap.com/oym3/map/tile/ratp/{z}/{x}/{y}?appKey=RATP3AAGRAGRGN022445245O1&Referer=http://www.ratp.fr';
const OYMAP_ATTRIBUTION='© onyourmap © TomTom 2026';
const TOMTOM_KEY_STORAGE='transitlab-tomtom-key';
let tomtomKey='';
try{tomtomKey=(localStorage.getItem(TOMTOM_KEY_STORAGE)||'').trim()}catch{}
const TOMTOM_TILE_TEMPLATE='https://api.tomtom.com/map/1/tile/basic/main/{z}/{x}/{y}.png?key={key}&tileSize=256&language=fr-FR';
const tomtomTileUrl=()=>TOMTOM_TILE_TEMPLATE.replace('{key}',encodeURIComponent(tomtomKey));
const OPENFREEMAP_LIGHT='https://tiles.openfreemap.org/styles/positron',OPENFREEMAP_DARK='https://tiles.openfreemap.org/styles/dark';
const OPENFREEMAP_ATTRIBUTION='<a href="https://openfreemap.org">OpenFreeMap</a> · © <a href="https://openmaptiles.org">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';
const OSM_FALLBACK_URL='https://tile.openstreetmap.org/{z}/{x}/{y}.png';
let fondOYMAP=null,maplibreBaseMap=null,vectorBasemapReady=false;
const maplibreLayer=window.MapLibreGLLeaflet?.maplibreGL;
if(maplibreLayer){
 try{fondOYMAP=maplibreLayer({style:darkMode?OPENFREEMAP_DARK:OPENFREEMAP_LIGHT,attribution:OPENFREEMAP_ATTRIBUTION}).addTo(map);maplibreBaseMap=fondOYMAP.getMaplibreMap?.();vectorBasemapReady=!!maplibreBaseMap}catch(error){console.warn('TransitLab: initialisation du fond vectoriel impossible.',error)}
}
if(!vectorBasemapReady){
 fondOYMAP=L.tileLayer(OSM_FALLBACK_URL,{minZoom:1,maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',className:'basemap-tiles'}).addTo(map);
}
let basemapErrorShown=false;
if(maplibreBaseMap)maplibreBaseMap.on('error',event=>{if(!basemapErrorShown&&!maplibreBaseMap.isStyleLoaded()){basemapErrorShown=true;try{setStatus('Fond vectoriel indisponible. Le réseau reste consultable.',true)}catch{}}});
function applyBasemapSource(){
 const style=document.body.classList.contains('dark-mode')?OPENFREEMAP_DARK:OPENFREEMAP_LIGHT;
 if(maplibreBaseMap)maplibreBaseMap.setStyle(style);
 if(typeof territoryMask!=='undefined')territoryMask.setStyle({fillColor:document.body.classList.contains('dark-mode')?'#101b2b':'#e8edf2'});
 traceTileCache.clear();traceRasterCache.clear()
}
function updateTomtomState(){const state=document.getElementById('tomtomKeyState');if(state)state.textContent=tomtomKey?'Clé enregistrée pour les aperçus raster.':'Sans clé : l’aperçu peut utiliser le fond de secours.'}
const tomtomInput=document.getElementById('tomtomKeyInput'),tomtomButton=document.getElementById('tomtomKeyButton');
if(tomtomInput)tomtomInput.value=tomtomKey;
updateTomtomState();
tomtomButton?.addEventListener('click',()=>{tomtomKey=String(tomtomInput?.value||'').trim();try{tomtomKey?localStorage.setItem(TOMTOM_KEY_STORAGE,tomtomKey):localStorage.removeItem(TOMTOM_KEY_STORAGE)}catch{}updateTomtomState();try{setStatus(tomtomKey?'Clé enregistrée pour les aperçus raster.':'Clé retirée.')}catch{}});
let communesLayer=null,communeGeometryFeatures=null,communeGeometryPromise=null;
map.createPane('territory-mask');map.getPane('territory-mask').style.zIndex=320;map.getPane('territory-mask').style.pointerEvents='none';
const deptLayer=L.geoJSON({type:'FeatureCollection',features:DATA.departments},{style:{color:'#537b98',weight:1.45,opacity:.86,fillColor:'#4a9bd2',fillOpacity:.105,interactive:false}}).addTo(map);
const networkDepartmentRings=(DATA.departments||[]).flatMap(feature=>{const geometry=feature.geometry;if(!geometry)return[];const polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates||[];return polygons.map(polygon=>(polygon[0]||[]).map(([lng,lat])=>[lat,lng]))});
const regionMaskOuter=[[43,-4],[43,8],[54,8],[54,-4],[43,-4]];
const territoryMask=L.polygon([regionMaskOuter,...networkDepartmentRings],{pane:'territory-mask',stroke:false,fillColor:'#e8edf2',fillOpacity:.72,fillRule:'evenodd',interactive:false}).addTo(map);
const networkBounds=deptLayer.getBounds().pad(.045),panBounds=networkBounds.pad(.19);
map.setMinZoom(7.4);map.setMaxBounds(panBounds);
const fitPadding=window.innerWidth>760?[[88,385],[38,38]]:[[105,42],[45,42]];
map.fitBounds(networkBounds,{paddingTopLeft:fitPadding[0],paddingBottomRight:fitPadding[1],maxZoom:9});
const layerControl=L.control.layers({}, {'Fond de plan':fondOYMAP,'Limites des départements':deptLayer},{position:'topright',collapsed:true}).addTo(map);
async function loadCommuneGeometry(){if(communeGeometryFeatures)return communeGeometryFeatures;if(!communeGeometryPromise)communeGeometryPromise=fetchJson(new URL('assets/communes-fast.json?v=idf-custom-transport-20261026',document.baseURI),{cache:'no-store'}).then(value=>{communeGeometryFeatures=value.features||value.communes||[];return communeGeometryFeatures});return communeGeometryPromise}async function ensureCommunesLayer(){if(communesLayer)return communesLayer;const features=await loadCommuneGeometry();communesLayer=L.geoJSON({type:'FeatureCollection',features},{style:{color:'#aeb8c4',weight:.6,opacity:.8,fillColor:'#dce5ef',fillOpacity:.035}});layerControl.addOverlay(communesLayer,'Limites des communes');return communesLayer}
const communeHighlightLayer=L.geoJSON(null,{style:{color:'#315b93',weight:2,opacity:.95,fillColor:'#5b83bf',fillOpacity:.16,interactive:false}});const communesBoundaryToggle=document.getElementById('communesBoundaryToggle');async function setCommunesBoundaries(visible){if(visible&&map.getZoom()<12){const layer=await ensureCommunesLayer();if(communesBoundaryToggle.checked&&map.getZoom()<12&&!map.hasLayer(layer))layer.addTo(map)}else if(communesLayer&&map.hasLayer(communesLayer))map.removeLayer(communesLayer)}communesBoundaryToggle.addEventListener('change',e=>setCommunesBoundaries(e.target.checked));map.on('overlayadd',e=>{if(e.layer===communesLayer)communesBoundaryToggle.checked=true});map.on('overlayremove',e=>{if(e.layer===communesLayer)communesBoundaryToggle.checked=false});setCommunesBoundaries(communesBoundaryToggle.checked);const employmentZonesLayer=L.layerGroup(),employmentZoneLabels=L.layerGroup(),employmentToggle=document.getElementById('employmentToggle');function rebuildEmploymentZones(){employmentZonesLayer.clearLayers();for(const zone of DATA.employmentZones||[]){const circle=L.circle([zone.lat,zone.lng],{radius:zone.radius,color:'#b87534',weight:1.15,opacity:.7,fillColor:'#e5a15d',fillOpacity:.1,interactive:true});circle.bindTooltip(escapeHtml(zone.name),{direction:'top',sticky:true,opacity:.95});circle.bindPopup('<strong>'+escapeHtml(zone.name)+'</strong><br>'+escapeHtml(zone.city)+'<br>'+escapeHtml(zone.level)+'<br>'+escapeHtml(zone.detail)+'<br><small>Repère indicatif des principaux pôles d’emploi franciliens.</small>');employmentZonesLayer.addLayer(circle)}}rebuildEmploymentZones();function updateEmploymentLabels(){employmentZoneLabels.clearLayers();if(!employmentToggle.checked||map.getZoom()<10)return;if(!map.hasLayer(employmentZoneLabels))employmentZoneLabels.addTo(map);const bounds=map.getBounds();for(const zone of DATA.employmentZones||[]){if(!bounds.contains([zone.lat,zone.lng]))continue;const width=Math.max(74,Math.min(170,zone.name.length*5.2+35));L.marker([zone.lat,zone.lng],{interactive:false,icon:L.divIcon({className:'employment-label',html:'<span><strong>EMP</strong>'+escapeHtml(zone.name)+'</span>',iconSize:[width,20],iconAnchor:[width/2,10]})}).addTo(employmentZoneLabels)}}function updateEmploymentLayer(){if(employmentToggle.checked&&!optionalReady){ensureOptionalData().then(updateEmploymentLayer).catch(error=>setStatus('Données des pôles indisponibles : '+error.message,true));return}if(employmentToggle.checked){if(!map.hasLayer(employmentZonesLayer))employmentZonesLayer.addTo(map);updateEmploymentLabels()}else{if(map.hasLayer(employmentZonesLayer))map.removeLayer(employmentZonesLayer);if(map.hasLayer(employmentZoneLabels))map.removeLayer(employmentZoneLabels);employmentZoneLabels.clearLayers()}}employmentToggle.addEventListener('change',updateEmploymentLayer);map.on('zoomend moveend',updateEmploymentLabels);updateEmploymentLayer();
populationRecordByCode=new Map((DATA.populationDensity||[]).map(record=>[String(record.code),record]));const populationToggle=document.getElementById('populationToggle'),populationLegend=document.getElementById('populationLegend'),populationLegendSubtitle=populationLegend.querySelector('.population-legend-subtitle'),populationLegendNote=populationLegend.querySelector('.population-legend-note');function populationFill(density){const stops=[[0,'#fff7bc'],[500,'#fee391'],[1500,'#fec44f'],[3000,'#fe9929'],[6000,'#ec7014'],[10000,'#cc4c02'],[20000,'#8c2d04']];const value=Math.max(0,Number.isFinite(Number(density))?Number(density):0);if(value>=20000)return'#8c2d04';let index=1;while(index<stops.length&&value>stops[index][0])index++;const [low,lowColor]=stops[index-1],[high,highColor]=stops[index],t=(value-low)/(high-low),hex=color=>[parseInt(color.slice(1,3),16),parseInt(color.slice(3,5),16),parseInt(color.slice(5,7),16)],a=hex(lowColor),b=hex(highColor);return'#'+a.map((channel,i)=>Math.round(channel+(b[i]-channel)*t).toString(16).padStart(2,'0')).join('')}let populationLayer=null,irisIndex=null,irisIndexPromise=null,irisRefreshId=0;const IRIS_DENSITY_MIN_ZOOM=12,IRIS_DATA_VERSION='idf-iris-rp2022-2024-20261026',irisChunkCache=new Map(),irisChunkPromises=new Map(),activeIrisLayers=new Map();async function ensurePopulationLayer(){if(populationLayer)return populationLayer;const features=await loadCommuneGeometry();populationLayer=L.geoJSON({type:'FeatureCollection',features},{pane:'population-density',style:feature=>{const record=populationRecordByCode.get(String(feature.properties?.code));return{color:'#fff',weight:.4,opacity:.7,fillColor:record?populationFill(record.density):'#dfe4ec',fillOpacity:record?.density?Math.min(.46,.18+Math.log10(record.density+1)*.055):.05,interactive:true}},onEachFeature(feature,layer){const record=populationRecordByCode.get(String(feature.properties?.code));if(!record)return;const name=String(feature.properties?.nom||record.name||'Commune');layer.bindTooltip(escapeHtml(name)+' · '+Number(record.density||0).toLocaleString('fr-FR')+' hab./km²',{sticky:true,direction:'top',opacity:.94});layer.bindPopup('<strong>'+escapeHtml(name)+'</strong><br>Commune<br>'+Number(record.population||0).toLocaleString('fr-FR')+' habitants<br>'+Number(record.density||0).toLocaleString('fr-FR')+' hab./km² · INSEE 2022')}});return populationLayer}async function loadIrisIndex(){if(irisIndex)return irisIndex;if(!irisIndexPromise)irisIndexPromise=fetchJson(new URL('assets/population-iris-index.json?v='+IRIS_DATA_VERSION,document.baseURI)).then(value=>{irisIndex=value;return value}).catch(error=>{irisIndexPromise=null;throw error});return irisIndexPromise}async function loadIrisDepartment(department){if(irisChunkCache.has(department))return irisChunkCache.get(department);if(!irisChunkPromises.has(department)){const promise=(async()=>{const entry=(await loadIrisIndex()).departments.find(item=>item.department===department);if(!entry)return[];const url=new URL(entry.url+'?v='+IRIS_DATA_VERSION,document.baseURI),key=String(url),cached=await readCachedJson(key);if(cached!==undefined){const features=cached.features||[];irisChunkCache.set(department,features);return features}const response=await fetch(url);if(!response.ok)throw new Error('Chargement des quartiers impossible ('+response.status+')');if(typeof DecompressionStream==='undefined')throw new Error('Ce navigateur ne peut pas décompresser les quartiers statistiques');const compressed=await response.arrayBuffer(),stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip')),value=JSON.parse(await new Response(stream).text()),features=value.features||[];writeCachedJson(key,value);irisChunkCache.set(department,features);return features})().catch(error=>{irisChunkPromises.delete(department);throw error}).finally(()=>irisChunkPromises.delete(department));irisChunkPromises.set(department,promise)}return irisChunkPromises.get(department)}function clearIrisLayers(keep=new Set()){for(const[department,layer]of activeIrisLayers){if(keep.has(department))continue;if(map.hasLayer(layer))map.removeLayer(layer);activeIrisLayers.delete(department)}}function boundsIntersectBbox(bounds,bbox){return !!bbox&&bbox[0]<=bounds.getEast()&&bbox[2]>=bounds.getWest()&&bbox[1]<=bounds.getNorth()&&bbox[3]>=bounds.getSouth()}function irisFeatureStyle(feature){const p=feature.properties||{},density=Number(p.density),hasDensity=populationToggle.checked&&Number.isFinite(density);return{color:communesBoundaryToggle.checked?'#65758a':'#ffffff',weight:communesBoundaryToggle.checked ? 0.75 : 0.45,opacity:communesBoundaryToggle.checked ? 0.9 : 0.66,fillColor:hasDensity?populationFill(density):'#ffffff',fillOpacity:hasDensity?Math.min(.46,.18+Math.log10(density+1)*.055):0,interactive:true}}
function irisStyleKey(){return String(populationToggle.checked)+':'+String(communesBoundaryToggle.checked)}
function setIrisLayer(department,features){const prior=activeIrisLayers.get(department);if(!features.length){if(prior&&map.hasLayer(prior))map.removeLayer(prior);activeIrisLayers.delete(department);return}const styleKey=irisStyleKey();if(prior){const previous=prior._irisFeatures||[];let changed=previous.length!==features.length;if(!changed){for(let i=0;i<features.length;i++){if(previous[i]!==features[i]){changed=true;break}}}if(changed){prior.clearLayers();prior.addData({type:'FeatureCollection',features});prior._irisFeatures=features;prior._irisStyleKey=styleKey}else if(prior._irisStyleKey!==styleKey){prior.setStyle(irisFeatureStyle);prior._irisStyleKey=styleKey}if(!map.hasLayer(prior))prior.addTo(map);return}const layer=L.geoJSON({type:'FeatureCollection',features},{pane:'population-density',style:irisFeatureStyle,onEachFeature(feature,shape){const p=feature.properties||{},name=String(p.name||'Quartier'),commune=String(p.commune||''),type=p.irisType==='Z'?'Commune non découpée':p.irisType==='A'?'Zone d’activité':p.irisType==='D'?'Zone diverse':'Quartier statistique (IRIS)',population=Number(p.population||0),density=Number(p.density||0),detail='<br>'+population.toLocaleString('fr-FR')+' habitants · '+density.toLocaleString('fr-FR')+' hab./km² · INSEE 2022';shape.bindTooltip(escapeHtml(name)+' · '+density.toLocaleString('fr-FR')+' hab./km²',{sticky:true,direction:'top',opacity:.94});shape.bindPopup('<strong>'+escapeHtml(name)+'</strong><br>'+escapeHtml(type)+(commune?'<br>'+escapeHtml(commune):'')+detail+'<br><small>Contours IGN / INSEE 2024 · population INSEE 2022</small>')}});layer._irisFeatures=features;layer._irisStyleKey=styleKey;activeIrisLayers.set(department,layer);layer.addTo(map)}let irisNameLayer=L.layerGroup(),irisNamesVisible=false;
function updateIrisNames(features,visible){if(!visible){if(irisNamesVisible&&map.hasLayer(irisNameLayer))map.removeLayer(irisNameLayer);irisNameLayer.clearLayers();irisNamesVisible=false;return}irisNameLayer.clearLayers();if(!map.hasLayer(irisNameLayer))irisNameLayer.addTo(map);irisNamesVisible=true;const candidates=features.map(feature=>{const p=feature.properties||{},name=String(p.name||'').trim();if(!name)return null;const bbox=feature.bbox,center=Array.isArray(bbox)&&bbox.length>=4?L.latLng((Number(bbox[1])+Number(bbox[3]))/2,(Number(bbox[0])+Number(bbox[2]))/2):L.geoJSON(feature).getBounds().getCenter(),rank=p.irisType==='H'?0:p.irisType==='Z'?1:2;return{feature,name,center,rank,population:Number(p.population||0),width:Math.min(150,Math.max(36,name.length*5.1))}}).filter(Boolean).sort((a,b)=>a.rank-b.rank||b.population-a.population||a.name.length-b.name.length),occupied=[];for(const item of candidates){if(occupied.length>=26)break;const point=map.latLngToContainerPoint(item.center),box={left:point.x-item.width/2,top:point.y-9,right:point.x+item.width/2,bottom:point.y+9};if(occupied.some(other=>box.left<other.right+8&&box.right>other.left-8&&box.top<other.bottom+5&&box.bottom>other.top-5))continue;occupied.push(box);L.marker(item.center,{interactive:false,icon:L.divIcon({className:'iris-name-label',html:'<span>'+escapeHtml(item.name)+'</span>',iconSize:[item.width,18],iconAnchor:[item.width/2,9]})}).addTo(irisNameLayer)}}
async function updateIrisLayers(){const refreshId=++irisRefreshId,zoom=map.getZoom(),showAreas=zoom>=IRIS_DENSITY_MIN_ZOOM&&(populationToggle.checked||communesBoundaryToggle.checked),showNames=zoom>=15;if(!showAreas&&!showNames){clearIrisLayers();updateIrisNames([],false);return}try{const bounds=map.getBounds().pad(.04),index=await loadIrisIndex();if(refreshId!==irisRefreshId)return;const visible=index.departments.filter(item=>boundsIntersectBbox(bounds,item.bbox)),keep=new Set(visible.map(item=>item.department));if(showAreas)clearIrisLayers(keep);else clearIrisLayers();const chunks=await Promise.all(visible.map(async item=>({item,features:await loadIrisDepartment(item.department)})));if(refreshId!==irisRefreshId)return;const visibleFeatures=[];for(const chunk of chunks){const features=chunk.features.filter(feature=>boundsIntersectBbox(bounds,feature.bbox));visibleFeatures.push(...features);if(showAreas)setIrisLayer(chunk.item.department,features)}if(refreshId!==irisRefreshId)return;updateIrisNames(visibleFeatures,showNames);if(showAreas){populationLegend.hidden=false;if(populationToggle.checked){if(populationLayer&&map.hasLayer(populationLayer))map.removeLayer(populationLayer);populationLegendSubtitle.textContent='Habitants par km\u00b2 \u00b7 IRIS \u00b7 population INSEE 2022';populationLegendNote.textContent='Survole un quartier pour afficher sa population et sa densit\u00e9.'}else{populationLegendSubtitle.textContent='Contours IRIS \u00b7 \u00e9dition 2024 \u00b7 source IGN / INSEE';populationLegendNote.textContent='Les noms IRIS apparaissent au zoom 15+, sans se superposer.'}}}catch(error){if(refreshId===irisRefreshId)setStatus('Donn\u00e9es de quartier indisponibles : '+(error?.message||'chargement impossible'),true)}}
let hydroData=null,hydroLayer=null,hydroPromise=null;const waterToggle=document.getElementById('waterToggle'),HYDRO_DATA_VERSION='idf-hydrography-osm-v3-20261026';
function hydrographyStyle(feature){const isArea=feature.geometry?.type==='Polygon'||feature.geometry?.type==='MultiPolygon',darkModeOn=document.body.classList.contains('dark-mode');if(isArea)return{color:darkModeOn?'#6698a7':'#6097a8',weight:.65,opacity:.65,fillColor:darkModeOn?'#2a5363':'#9fc5d0',fillOpacity:darkModeOn ? .3 : .22,interactive:false};const canal=feature.properties?.waterway==='canal';return{color:darkModeOn?'#75aebc':'#4d91a5',weight:canal?1.35:.95,opacity:darkModeOn ? .68 : .62,lineCap:'round',lineJoin:'round',interactive:false}}
async function loadHydrography(){if(hydroData)return hydroData;if(!hydroPromise)hydroPromise=(async()=>{const url=new URL('assets/hydrography.geojson.gz?v='+HYDRO_DATA_VERSION,document.baseURI),key=String(url),cached=await readCachedJson(key);if(cached!==undefined){hydroData=cached;return cached}const response=await fetch(url);if(!response.ok)throw new Error('Hydrographie indisponible ('+response.status+')');if(typeof DecompressionStream==='undefined')throw new Error('Ce navigateur ne peut pas d\u00e9compresser la couche hydrographique');const compressed=await response.arrayBuffer(),stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip')),value=JSON.parse(await new Response(stream).text());hydroData=value;writeCachedJson(key,value);return value})().catch(error=>{hydroPromise=null;throw error});return hydroPromise}
function refreshHydrography(){if(!hydroLayer||!hydroData||!waterToggle.checked)return;const bounds=map.getBounds().pad(.06),zoom=map.getZoom(),features=hydroData.features.filter(feature=>{if(!boundsIntersectBbox(bounds,feature.bbox))return false;const p=feature.properties||{},name=String(p.name||''),normal=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),isLine=feature.geometry?.type==='LineString'||feature.geometry?.type==='MultiLineString';if(zoom<10){if(isLine)return /seine|marne|oise|loing|ourcq|yerres|essonne|orge|yonne|epte|canal saint|canal de chelles/.test(normal);const b=feature.bbox||[];return (b[2]-b[0])*(b[3]-b[1])>=.00005}if(zoom<12){if(isLine)return Boolean(name)&&(/canal/.test(normal)||p.waterway==='river');const b=feature.bbox||[];return (b[2]-b[0])*(b[3]-b[1])>=.000003}return true});hydroLayer.clearLayers();hydroLayer.addData({type:'FeatureCollection',features})}
async function updateHydrography(){if(!waterToggle.checked){if(hydroLayer&&map.hasLayer(hydroLayer))map.removeLayer(hydroLayer);return}try{const value=await loadHydrography();if(!waterToggle.checked)return;if(!hydroLayer)hydroLayer=L.geoJSON(null,{pane:'hydrography',interactive:false,style:hydrographyStyle});if(!map.hasLayer(hydroLayer))hydroLayer.addTo(map);refreshHydrography()}catch(error){setStatus('Rivi\u00e8res et plans d\u2019eau indisponibles : '+(error?.message||'chargement impossible'),true)}}
waterToggle.addEventListener('change',updateHydrography);themeToggle?.addEventListener('click',()=>{if(hydroLayer)hydroLayer.setStyle(hydrographyStyle)});updateHydrography();
async function updatePopulationLayer(){if(populationToggle.checked&&!optionalReady){try{await ensureOptionalData()}catch(error){setStatus('Données de densité indisponibles : '+error.message,true);return}}if(populationToggle.checked){populationLegend.hidden=false;if(map.getZoom()<IRIS_DENSITY_MIN_ZOOM){const layer=await ensurePopulationLayer();if(!populationToggle.checked||map.getZoom()>=IRIS_DENSITY_MIN_ZOOM)return;if(!map.hasLayer(layer))layer.addTo(map);layer.bringToBack?.();populationLegendSubtitle.textContent='Habitants par km² · population municipale 2022';populationLegendNote.textContent='Survole une commune pour afficher son détail.'}else{if(populationLayer&&map.hasLayer(populationLayer))map.removeLayer(populationLayer)}}else{if(populationLayer&&map.hasLayer(populationLayer))map.removeLayer(populationLayer);if(!communesBoundaryToggle.checked)populationLegend.hidden=true}await updateIrisLayers()}populationToggle.addEventListener('change',()=>updatePopulationLayer());communesBoundaryToggle.addEventListener('change',()=>{if(populationToggle.checked)updatePopulationLayer();else updateIrisLayers()});map.on('moveend',()=>{if(populationToggle.checked&&map.getZoom()<IRIS_DENSITY_MIN_ZOOM)updatePopulationLayer();else updateIrisLayers();if(waterToggle.checked)refreshHydrography();if(communesBoundaryToggle.checked){const visible=map.getZoom()<IRIS_DENSITY_MIN_ZOOM;if(visible){ensureCommunesLayer().then(layer=>{if(communesBoundaryToggle.checked&&!map.hasLayer(layer))layer.addTo(map)})}else if(communesLayer&&map.hasLayer(communesLayer))map.removeLayer(communesLayer)}});updatePopulationLayer();const deptLabels=L.layerGroup().addTo(map);
const deptNames={'75':'PARIS','77':'SEINE-ET-MARNE','78':'YVELINES','91':'ESSONNE','92':'HAUTS-DE-SEINE','93':'SEINE-SAINT-DENIS','94':'VAL-DE-MARNE','95':'VAL-D’OISE'};
let currentBadgePoints=[],customBadgePoints=[],customBadgeLocations=[];const deptLabelMarkers=[];
deptLayer.eachLayer(layer=>{const p=layer.feature.properties,c=layer.getBounds().getCenter(),name=deptNames[p.code]||p.nom,marker=L.marker(c,{title:p.code+' · '+name,alt:p.code+' · '+name,icon:L.divIcon({className:'dept-label',html:`<span class="dept-code-badge">${escapeHtml(p.code)}</span>`,iconSize:[38,38],iconAnchor:[19,19]})});marker.bindTooltip(`${escapeHtml(p.code)} · ${escapeHtml(name)}`,{direction:'top',offset:[0,-16],className:'dept-tip',sticky:true,opacity:1});deptLabelMarkers.push({marker,center:c});marker.addTo(deptLabels)});
function updateDeptLabelPositions(){if(typeof currentBadgePoints==='undefined')return;const reserved=currentBadgePoints.concat(customBadgeLocations.map(p=>map.latLngToContainerPoint([p[0],p[1]]))),placed=[],offsets=[[0,0],[0,-46],[46,0],[-46,0],[0,46],[34,-34],[-34,-34],[34,34],[-34,34],[0,-84],[84,0],[-84,0],[0,84],[60,-60],[-60,-60],[60,60],[-60,60]];for(const record of deptLabelMarkers){const origin=map.latLngToContainerPoint(record.center),options=offsets.map(([x,y])=>L.point(origin.x+x,origin.y+y));let point=origin;for(const candidate of options){const blockedByBadge=reserved.some(badge=>Math.abs(badge.x-candidate.x)<38&&Math.abs(badge.y-candidate.y)<25),blockedByLabel=placed.some(other=>Math.hypot(other.x-candidate.x,other.y-candidate.y)<42),insideMap=candidate.x>24&&candidate.y>24&&candidate.x<map.getSize().x-24&&candidate.y<map.getSize().y-24;if(!blockedByBadge&&!blockedByLabel&&insideMap){point=candidate;break}}placed.push(point);record.marker.setLatLng(map.containerPointToLatLng(point))}}
function updateDeptLabels(){const show=map.getZoom()<=9&&map.hasLayer(deptLayer);if(show&&!map.hasLayer(deptLabels))deptLabels.addTo(map);else if(!show&&map.hasLayer(deptLabels))map.removeLayer(deptLabels);updateDeptLabelPositions()}map.on('zoomend moveend overlayadd overlayremove',updateDeptLabels);updateDeptLabels();const townLabels=L.layerGroup().addTo(map);let citiesVisible=true;
const mainTownNames=['Paris','Meaux','Melun','Cergy','Pontoise','Mantes-la-Jolie','Rambouillet','Fontainebleau','Provins','Versailles','Saint-Germain-en-Laye','Nanterre','Saint-Denis','Créteil','Évry-Courcouronnes','Massy','Chelles','Mitry-Mory','Chessy','Roissy-en-France','Aulnay-sous-Bois','Boulogne-Billancourt','Courbevoie','Puteaux','Argenteuil','Aubervilliers','Montreuil','Noisy-le-Grand','Villepinte','Orly','Rungis','Palaiseau','Trappes','Guyancourt','Serris'];
const nearbyTownNames=['Argenteuil','Colombes','Asnières-sur-Seine','Sarcelles','Garges-lès-Gonesse','Gonesse','Tremblay-en-France','Villepinte','Le Blanc-Mesnil','Drancy','Bobigny','Montreuil','Noisy-le-Grand','Champs-sur-Marne','Torcy','Lagny-sur-Marne','Bussy-Saint-Georges','Esbly','Noisiel','Coulommiers','Dammartin-en-Goële','Le Mesnil-Amelot','Claye-Souilly','Vincennes','Champigny-sur-Marne','Vitry-sur-Seine','Ivry-sur-Seine','Antony','Orly','Corbeil-Essonnes','Épinay-sur-Orge','Les Ulis','Palaiseau','Saint-Ouen-l’Aumône','Poissy','Les Mureaux','Conflans-Sainte-Honorine','Rueil-Malmaison','Suresnes','Meudon','Sèvres','Vélizy-Villacoublay','Brétigny-sur-Orge','Étampes','Dourdan','Nemours','Montereau-Fault-Yonne','Coulommiers','Ozoir-la-Ferrière','Roissy-en-Brie'];
const additionalTownNames=['Boulogne-Billancourt','Courbevoie','Puteaux','Levallois-Perret','Neuilly-sur-Seine','Issy-les-Moulineaux','Clamart','Montrouge','Bagneux','Châtillon','Clichy','Gennevilliers','Bezons','Saint-Ouen-sur-Seine','Aubervilliers','Pantin','La Courneuve','Stains','Pierrefitte-sur-Seine','Villetaneuse','Le Bourget','Livry-Gargan','Sevran','Villeparisis','Gagny','Noisy-le-Sec','Rosny-sous-Bois','Neuilly-Plaisance','Bry-sur-Marne','Villiers-sur-Marne','Pontault-Combault','Lognes','Serris','Magny-le-Hongre','Chevilly-Larue','Rungis','Thiais','Choisy-le-Roi','Villeneuve-Saint-Georges','L’Haÿ-les-Roses','Fresnes','Vanves','Malakoff','Sceaux','Saclay','Orsay','Gif-sur-Yvette','Longjumeau','Juvisy-sur-Orge','Savigny-sur-Orge','Viry-Châtillon','Sainte-Geneviève-des-Bois','Ris-Orangis','Trappes','Guyancourt','Montigny-le-Bretonneux','Élancourt','Plaisir','Herblay-sur-Seine','Franconville','Taverny','Ermont','Eaubonne','Goussainville','Villiers-le-Bel','Osny','Magny-en-Vexin','Lieusaint','Moissy-Cramayel','Sénart','Lagny-sur-Marne','Serris','Dammarie-les-Lys','Montereau-Fault-Yonne'];
const mainTownRank=new Map(mainTownNames.map((name,index)=>[name,index]));
const nearbyTownSet=new Set(mainTownNames.concat(nearbyTownNames,additionalTownNames));
function updateTownLabels(){
 townLabels.clearLayers();
  if(!citiesVisible)return;
  const zoom=map.getZoom();
  if(zoom<11)return;
  const bounds=map.getBounds(),candidates=[];
 for(const f of DATA.communes){
  const name=f.properties.nom,rank=mainTownRank.has(name)?mainTownRank.get(name):1000;
  if(zoom<10&&rank===1000)continue;
  if(zoom>=10&&zoom<12&&!nearbyTownSet.has(name))continue;
  const [lng,lat]=f.properties.center;if(!bounds.contains([lat,lng]))continue;
  const point=map.latLngToContainerPoint([lat,lng]),width=Math.max(44,Math.min(150,name.length*5.7+12));
  candidates.push({name,lat,lng,rank,point,width})
 }
 candidates.sort((a,b)=>a.rank-b.rank||a.name.localeCompare(b.name,'fr'));
 const placed=[],verticalGap=zoom<10?14:(zoom<12?12:10);
 const reservedBadges=currentBadgePoints.concat(customBadgeLocations.map(p=>map.latLngToContainerPoint([p[0],p[1]])));
 for(const city of candidates){
  const origin=city.point;
  const options=[origin,L.point(origin.x,origin.y-22),L.point(origin.x,origin.y+22),L.point(origin.x+city.width/2+10,origin.y),L.point(origin.x-city.width/2-10,origin.y),L.point(origin.x,origin.y-42),L.point(origin.x,origin.y+42)];
  let labelPoint=null;
  for(const point of options){
   if(reservedBadges.some(badge=>Math.abs(badge.x-point.x)<(city.width+46)/2+4&&Math.abs(badge.y-point.y)<18))continue;
   if(placed.some(other=>Math.abs(other.point.x-point.x)<(other.width+city.width)/2+3&&Math.abs(other.point.y-point.y)<verticalGap))continue;
   labelPoint=point;break;
  }
  if(!labelPoint)continue;
  placed.push({point:labelPoint,width:city.width});
  const priority=city.rank<1000,html='<span class="'+(priority?'town-major':'')+'">'+escapeHtml(city.name)+'</span>';
  const labelLatLng=map.containerPointToLatLng(labelPoint);
  L.marker(labelLatLng,{interactive:false,icon:L.divIcon({className:'town-label',html:html,iconSize:[city.width,18],iconAnchor:[city.width/2,9]})}).addTo(townLabels)
 }
}
 document.getElementById('citiesToggle').addEventListener('change',e=>{citiesVisible=e.target.checked;updateTownLabels()});map.on('zoomend moveend',updateTownLabels);updateTownLabels();
const sortedCommunes=DATA.communes.slice().sort((a,b)=>a.properties.nom.localeCompare(b.properties.nom,'fr'));const communeListButton=document.getElementById('communeListButton'),communeListPanel=document.getElementById('communeListPanel'),communeSearch=document.getElementById('communeSearch'),communeResults=document.getElementById('communeResults');
 function normalizeFrench(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').replace(/[‐‑‒–—−]/g,'-').replace(/[·•]/g,'-').replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim()}
function renderCommuneList(){const query=normalizeFrench(communeSearch.value),matches=sortedCommunes.filter(f=>!query||normalizeFrench(f.properties.nom+' '+f.properties.deptName).includes(query));communeResults.replaceChildren();const shown=matches.slice(0,35);for(const feature of shown){const button=document.createElement('button');button.type='button';button.className='commune-result';button.innerHTML='<span>'+escapeHtml(feature.properties.nom)+'</span><small>'+escapeHtml(feature.properties.deptName)+'</small>';button.setAttribute('aria-label',feature.properties.nom+', '+feature.properties.deptName);button.addEventListener('click',()=>focusCommune(feature));communeResults.appendChild(button)}const note=document.createElement('div');note.className='commune-result-note';note.textContent=matches.length>35?'35 résultats affichés sur '+matches.length+' · précise ta recherche.':matches.length+' commune'+(matches.length===1?'':'s')+' trouvée'+(matches.length===1?'':'s');communeResults.appendChild(note);if(!matches.length){note.textContent='Aucune commune trouvée.'}}
function focusCommune(feature){const [lng,lat]=feature.properties.center;communeHighlightLayer.clearLayers();if(feature.geometry){communeHighlightLayer.addData(feature);if(!map.hasLayer(communeHighlightLayer))communeHighlightLayer.addTo(map);map.fitBounds(communeHighlightLayer.getBounds(),{padding:[55,55],maxZoom:13})}else map.setView([lat,lng],13);L.popup().setLatLng([lat,lng]).setContent('<strong>'+escapeHtml(feature.properties.nom)+'</strong><br>'+escapeHtml(feature.properties.deptName)).openOn(map)}
communeListButton.addEventListener('click',()=>{const open=communeListPanel.hidden;communeListPanel.hidden=!open;communeListButton.setAttribute('aria-expanded',String(open));communeListButton.textContent=open?'Masquer la liste des communes':'Afficher la liste des communes';if(open){renderCommuneList();communeSearch.focus()}});communeSearch.addEventListener('input',renderCommuneList);
 const layerGroups=document.getElementById('layerGroups');const routeLayers={};const stationLayersByLine={};const redrawRouteStrokes={},redrawRouteStations={};let stationsVisible=true;const lineBadgeLayer=L.layerGroup().addTo(map);const sharedLineStyle={weight:2.7,opacity:.9,dashArray:null,lineCap:'round',lineJoin:'round'};const stationPointRadius=3,stationPointWeight=1.3;const CUSTOM_DETAIL_ZOOM=13,MAX_CUSTOM_STOPS=1200,MAX_CUSTOM_RENDER_STOPS=600,MAX_CUSTOM_VISIBLE_STOPS=180;function isValidCustomStop(stop){const lat=Number(stop?.lat),lng=Number(stop?.lng);return Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=-90&&lat<=90&&lng>=-180&&lng<=180}function customRenderStops(line){const source=(Array.isArray(line?.stops)?line.stops:[]).filter(isValidCustomStop),stops=source.map(stop=>{const record=customNetworkRecord(stop),anchor=record?.anchor;return record?{...stop,lat:anchor?anchor[1]:record.lat,lng:anchor?anchor[0]:record.lng}:stop});if(stops.length<=MAX_CUSTOM_RENDER_STOPS)return stops;const result=[],step=(stops.length-1)/(MAX_CUSTOM_RENDER_STOPS-1);for(let i=0;i<MAX_CUSTOM_RENDER_STOPS;i++)result.push(stops[Math.round(i*step)]);return result}function customPlanStops(line){return(Array.isArray(line?.stops)?line.stops:[]).filter(isValidCustomStop).map(stop=>{const record=customNetworkRecord(stop),anchor=record?.anchor;return record?{...stop,lat:anchor?anchor[1]:record.lat,lng:anchor?anchor[0]:record.lng}:stop})};function routeSegmentIntersectsBounds(a,b,bounds){let low=0,high=1;const dx=b[0]-a[0],dy=b[1]-a[1],west=bounds.getWest(),east=bounds.getEast(),south=bounds.getSouth(),north=bounds.getNorth(),tests=[[-dx,a[0]-west],[dx,east-a[0]],[-dy,a[1]-south],[dy,north-a[1]]];for(const [p,q] of tests){if(!p){if(q<0)return false;continue}const t=q/p;if(p<0){if(t>high)return false;if(t>low)low=t}else{if(t<low)return false;if(t<high)high=t}}return low<=high}
// Badge d'une ligne personnalisée : le vrai logo quand le nom correspond à
// une vraie ligne (RER A, TRAIN J, TRAM 9…), sinon le badge « code + couleur »
// de la ligne, à la forme du mode (comme les badges des vraies lignes).
// Déclaré tôt : la boucle d'init ci-dessous appelle refreshCustomLineLogo.
const CUSTOM_LOGO_BADGE_VERSION='badge-mode-20261027-6';
function customViewportStops(line,stops,zoom,editing){if(editing)return stops;if(zoom<CUSTOM_DETAIL_ZOOM)return[];const bounds=map.getBounds().pad(.12);let start=stops.length,end=-1;for(let i=0;i<stops.length;i++){const stop=stops[i];if(bounds.contains([stop.lat,stop.lng])){start=Math.min(start,i);end=Math.max(end,i)}if(i&&routeSegmentIntersectsBounds([stops[i-1].lng,stops[i-1].lat],[stop.lng,stop.lat],bounds)){start=Math.min(start,i-1);end=Math.max(end,i)}}if(end<0)return[];start=Math.max(0,start-24);end=Math.min(stops.length-1,end+24);const visible=stops.slice(start,end+1);if(visible.length<=MAX_CUSTOM_VISIBLE_STOPS)return visible;const sampled=[],step=(visible.length-1)/(MAX_CUSTOM_VISIBLE_STOPS-1);for(let i=0;i<MAX_CUSTOM_VISIBLE_STOPS;i++)sampled.push(visible[Math.round(i*step)]);return sampled}const STORAGE='idf-hypothetical-metro-lines-v1';let userLines=[];try{userLines=JSON.parse(localStorage.getItem(STORAGE)||'[]')}catch{}if(!Array.isArray(userLines))userLines=[];const customLineVisibility={},customLineLabels={};userLines=userLines.filter(line=>line&&typeof line==='object').map((line,index)=>({...line,id:String(line.id||('saved-'+index+'-'+Date.now())),title:String(line.title||('Ligne hypothétique '+(index+1))),color:/^#[0-9a-f]{6}$/i.test(line.color)?line.color:'#314f88',mode:customLineMode(line),stops:(Array.isArray(line.stops)?line.stops:[]).filter(isValidCustomStop).map(stop=>({...stop,name:String(stop.name||'Arrêt'),lat:Number(stop.lat),lng:Number(stop.lng)})).slice(0,MAX_CUSTOM_STOPS)}));for(const line of userLines)refreshCustomLineLogo(line);function stationCoordKey(lng,lat){return[Number(lng).toFixed(5),Number(lat).toFixed(5)].join(',')}function stationDistanceMeters(a,b){return Math.hypot((a[0]-b[0])*111320*Math.cos(((a[1]+b[1])/2)*Math.PI/180),(a[1]-b[1])*111320)}const stationClustersByKey=new Map(),stationClusterKeyByCoord=new Map(),stationClusterRecords=[];for(const feature of DATA.stations){const c=feature.geometry?.coordinates||[],lng=Number(c[0]),lat=Number(c[1]),coordKey=stationCoordKey(lng,lat),name=String(feature.properties?.name||'Station'),nameKey=normalizeFrench(name);let record=stationClustersByKey.get(stationClusterKeyByCoord.get(coordKey));if(!record){let closest=null,closestDistance=Infinity;for(const candidate of stationClusterRecords){if(candidate.nameKey!==nameKey)continue;const distance=stationDistanceMeters([lng,lat],[candidate.lng,candidate.lat]);if(distance<=360&&distance<closestDistance){closest=candidate;closestDistance=distance}}record=closest;if(!record){record={key:'station-'+(stationClusterRecords.length+1),nameKey,lng,lat,names:new Map(),lines:new Set(),coords:[],lineCoords:new Map()};stationClusterRecords.push(record);stationClustersByKey.set(record.key,record)}}stationClusterKeyByCoord.set(coordKey,record.key);record.coords.push([lng,lat]);record.names.set(name,(record.names.get(name)||0)+1);if(feature.properties?.line){const line=String(feature.properties.line);record.lines.add(line);if(!record.lineCoords.has(line))record.lineCoords.set(line,[]);record.lineCoords.get(line).push([lng,lat])}record.lng=record.coords.reduce((sum,p)=>sum+p[0],0)/record.coords.length;record.lat=record.coords.reduce((sum,p)=>sum+p[1],0)/record.coords.length}const stationSegmentsByLine=new Map();for(const feature of DATA.lines||[]){const line=String(feature.properties?.line||''),rawCoordinates=feature.geometry?.coordinates||[],coordinateSets=feature.geometry?.type==='MultiLineString'?rawCoordinates:[rawCoordinates];if(!line)continue;if(!stationSegmentsByLine.has(line))stationSegmentsByLine.set(line,[]);for(const coordinates of coordinateSets){if(coordinates.length<2)continue;for(let i=1;i<coordinates.length;i++)stationSegmentsByLine.get(line).push([coordinates[i-1],coordinates[i]])}}const stationPlacementsByLineCoord=new Map();
function projectStationPoint(point,segments){let best=null,bestSegment=null,bestDistance=Infinity;for(const segment of segments||[]){const a=segment[0],b=segment[1],latScale=Math.cos(point[1]*Math.PI/180),ax=a[0]*latScale,ay=a[1],bx=b[0]*latScale,by=b[1],px=point[0]*latScale,py=point[1],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,(dx*dx+dy*dy)?((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy):0)),candidate=[(ax+dx*t)/latScale,ay+dy*t],distance=stationDistanceMeters(point,candidate);if(distance<bestDistance){bestDistance=distance;best=candidate;bestSegment=segment}}return best&&bestDistance<=260?{coord:best,segment:bestSegment,distance:bestDistance}:null}
for(const record of stationClusterRecords){const projected=[];for(const [line,points] of record.lineCoords){const segments=stationSegmentsByLine.get(line);for(const point of points){const placement=projectStationPoint(point,segments);if(!placement)continue;projected.push(placement.coord);const key=line+'|'+stationCoordKey(point[0],point[1]),prior=stationPlacementsByLineCoord.get(key);if(!prior||placement.distance<prior.distance)stationPlacementsByLineCoord.set(key,placement)}}}
pinRailStationVertices(DATA.stations,stationPlacementsByLineCoord,railUnsharedVerticesByLine,stationCoordKey,railCoordKey);
// Toutes les stations sont ancrées aux coordonnées de la gare : moyenne des points
// de station de toutes ses lignes, jamais la position d'un quai isole. Les grappes
// portant le meme nom et proches (<= 1,2 km) sont fusionnees en une seule gare.
for(const record of stationClusterRecords)record.anchor=[record.lng,record.lat];
const gareGroups=[];
for(const record of stationClusterRecords){let group=null;
for(const candidate of gareGroups){if(candidate.nameKey!==record.nameKey)continue;
if(stationDistanceMeters([record.lng,record.lat],[candidate.lng,candidate.lat])<=1200){group=candidate;
break}}if(!group){group={nameKey:record.nameKey,lng:record.lng,lat:record.lat,members:[],points:0};
gareGroups.push(group)}group.members.push(record);
group.lng=(group.lng*group.points+record.lng*Math.max(1,record.coords.length))/(group.points+Math.max(1,record.coords.length));
group.lat=(group.lat*group.points+record.lat*Math.max(1,record.coords.length))/(group.points+Math.max(1,record.coords.length));
group.points+=Math.max(1,record.coords.length)}
for(const group of gareGroups)for(const record of group.members)record.anchor=[group.lng,group.lat];
const RAIL_CONVERGENCE_METERS=220,RAIL_CONVERGENCE_ZOOM=17,RAIL_CONVERGENCE_RADIUS_PX=RAIL_CONVERGENCE_METERS*Math.pow(2,RAIL_CONVERGENCE_ZOOM)/(156543.03392*Math.cos(48.85*Math.PI/180));
const railAnchorsByLine=new Map();
for(const record of stationClusterRecords){
 if(record.lines.size<2)continue;
 for(const [line,points] of record.lineCoords)for(const point of points){
  if(!railAnchorsByLine.has(line))railAnchorsByLine.set(line,[]);
  railAnchorsByLine.get(line).push({coord:point,anchor:record.anchor});
 }
}
const railAnchorKeysByLine=new Map();
for(const [line,entries] of railAnchorsByLine){const keys=new Set();for(const entry of entries)keys.add(railCoordKey(entry.anchor));railAnchorKeysByLine.set(line,keys)}
// Plie chaque tracé vers le point unique de la gare : toutes les lignes d'une
// correspondance convergent vers la même pastille. Le déplacement s'estompe sur
// 220 m pour éviter la pointe qu'un sommet décalé isolé produisait.
function convergeRailChain(coords,anchors){
 const project=(lng,lat)=>map.project([lat,lng],RAIL_CONVERGENCE_ZOOM);
 const points=coords.map(coord=>[coord[0],coord[1]]);
 if(points.length<2)return{coords:points,origins:points};
 const flat=points.map(point=>project(point[0],point[1]));
 const lngs=points.map(point=>point[0]),lats=points.map(point=>point[1]),minLng=Math.min(...lngs)-.005,maxLng=Math.max(...lngs)+.005,minLat=Math.min(...lats)-.004,maxLat=Math.max(...lats)+.004;
 const fields=[];
 for(const entry of anchors){
  if(entry.coord[0]<minLng||entry.coord[0]>maxLng||entry.coord[1]<minLat||entry.coord[1]>maxLat)continue;
  const target=project(entry.coord[0],entry.coord[1]);
  let best=null;
  for(let index=1;index<points.length;index++){
   const a=flat[index-1],b=flat[index],dx=b.x-a.x,dy=b.y-a.y,length2=dx*dx+dy*dy;
   const t=length2?Math.max(0,Math.min(1,((target.x-a.x)*dx+(target.y-a.y)*dy)/length2)):0;
   const nearest=map.unproject(L.point(a.x+t*dx,a.y+t*dy),RAIL_CONVERGENCE_ZOOM);
   const distance=map.distance([nearest.lat,nearest.lng],[entry.coord[1],entry.coord[0]]);
   if(!best||distance<best.distance)best={index,t,distance,coord:[nearest.lng,nearest.lat]};
  }
  if(best&&best.distance<=120)fields.push({...best,anchor:entry.anchor});
 }
 if(!fields.length)return{coords:points,origins:points};
 const cumulative=[0];
 for(let index=1;index<points.length;index++)cumulative.push(cumulative[index-1]+flat[index].distanceTo(flat[index-1]));
 for(const field of fields)field.arc=cumulative[field.index-1]+(cumulative[field.index]-cumulative[field.index-1])*field.t;
 const nodes=[];
 for(let index=0;index<points.length;index++){
  if(index>0)for(const field of fields.filter(value=>value.index===index&&value.t>1e-6&&value.t<1-1e-6).sort((a,b)=>a.t-b.t))nodes.push({coord:field.coord,arc:field.arc});
  nodes.push({coord:points[index],arc:cumulative[index]});
 }
 for(const field of fields){
  let nearest=nodes[0];
  for(const node of nodes)if(Math.abs(node.arc-field.arc)<Math.abs(nearest.arc-field.arc))nearest=node;
  for(const node of nodes)if(Math.abs(node.arc-nearest.arc)<.01)node.anchor=field.anchor;
 }
 return{
  coords:nodes.map(node=>{
   if(node.anchor)return node.anchor.slice();
   const base=project(node.coord[0],node.coord[1]);
   let dx=0,dy=0,weight=0;
   for(const field of fields){
    const distance=Math.abs(node.arc-field.arc);
    if(distance>=RAIL_CONVERGENCE_RADIUS_PX)continue;
    const ratio=1-distance/RAIL_CONVERGENCE_RADIUS_PX,smooth=ratio*ratio*(3-2*ratio),target=project(field.anchor[0],field.anchor[1]);
    dx+=smooth*(target.x-base.x);dy+=smooth*(target.y-base.y);weight+=smooth;
   }
   if(!weight)return node.coord;
   const shifted=map.unproject(L.point(base.x+dx/Math.max(1,weight),base.y+dy/Math.max(1,weight)),RAIL_CONVERGENCE_ZOOM);
   return[shifted.lng,shifted.lat];
  }),
  origins:nodes.map(node=>node.coord.slice())
 };
}
const convergedRailFeatures=new Map();
function convergeRailFeature(feature){
 if(convergedRailFeatures.has(feature))return convergedRailFeatures.get(feature);
 const anchors=railAnchorsByLine.get(String(feature.properties?.line||''))||[];
 let converged=feature;
 if(anchors.length&&feature.geometry){
  // On conserve la géométrie brute de chaque sommet (origins) aux côtés du
  // tracé convergé : le décalage des segments partagés s'appliquera sur ces
  // coordonnées d'index (celles des arêtes partagées), puis réajoutera le
  // déplacement de convergence, pour que le repli vers la pastille ne soit
  // pas décalé lui aussi (pointes de Châtelet, M4/M12, M7…).
  const geometry=feature.geometry,pieces=geometry.type==='MultiLineString'?geometry.coordinates:[geometry.coordinates],folded=pieces.map(piece=>convergeRailChain(piece,anchors)),coordinates=folded.map(result=>result.coords),origins=folded.map(result=>result.origins),changed=coordinates.some((coords,index)=>coords.some((coord,i)=>{const origin=origins[index][i];return coord[0]!==origin[0]||coord[1]!==origin[1]}));
  converged={...feature,geometry:{...geometry,coordinates:geometry.type==='MultiLineString'?coordinates:coordinates[0]},...(changed&&{__convergedOrigins:geometry.type==='MultiLineString'?origins:origins[0]})};
 }
 convergedRailFeatures.set(feature,converged);
 return converged;
}
const stationGridStep=.005,stationRecordsByGrid=new Map();function stationGridKey(lng,lat){return Math.floor(lng/stationGridStep)+','+Math.floor(lat/stationGridStep)}for(const record of stationClusterRecords){record.normalizedNames=[...record.names.keys()].map(normalizeFrench);const key=stationGridKey(record.lng,record.lat);if(!stationRecordsByGrid.has(key))stationRecordsByGrid.set(key,[]);stationRecordsByGrid.get(key).push(record)}function nearbyStationRecords(lng,lat,radius=1200){const lonRange=Math.ceil(radius/(111320*Math.max(.4,Math.cos(lat*Math.PI/180))*stationGridStep))+1,latRange=Math.ceil(radius/(111320*stationGridStep))+1,x=Math.floor(lng/stationGridStep),y=Math.floor(lat/stationGridStep),records=[];for(let dx=-lonRange;dx<=lonRange;dx++)for(let dy=-latRange;dy<=latRange;dy++)records.push(...(stationRecordsByGrid.get((x+dx)+','+(y+dy))||[]));return records}
function stationClusterKeyForPoint(lng,lat){return stationClusterKeyByCoord.get(stationCoordKey(lng,lat))||stationCoordKey(lng,lat)}function stationClusterKeyForStop(stop){const raw=stop?.stationKey;if(raw&&stationClustersByKey.has(raw))return raw;if(raw&&stationClusterKeyByCoord.has(raw))return stationClusterKeyByCoord.get(raw);return stationClusterKeyForPoint(stop?.lng,stop?.lat)}function alignedStationCoord(name,coord,zoom){
 const placement=stationPlacementsByLineCoord.get(name+'|'+stationCoordKey(coord[0],coord[1]));
 if(!placement)return offsetRailStation(name,coord,zoom);
 if(zoom<12)return placement.coord.slice();
 const a=placement.segment[0],b=placement.segment[1];
 const shiftedA=offsetRailCoordinate(a,name,zoom,5,[[a,b]]),shiftedB=offsetRailCoordinate(b,name,zoom,5,[[a,b]]);
 const p=map.project([placement.coord[1],placement.coord[0]],zoom),pa=map.project([shiftedA[1],shiftedA[0]],zoom),pb=map.project([shiftedB[1],shiftedB[0]],zoom);
 const dx=pb.x-pa.x,dy=pb.y-pa.y,length2=dx*dx+dy*dy;
 if(length2<1e-8)return shiftedA;
 const t=Math.max(0,Math.min(1,((p.x-pa.x)*dx+(p.y-pa.y)*dy)/length2));
 const aligned=map.unproject(L.point(pa.x+t*dx,pa.y+t*dy),zoom);
 return[aligned.lng,aligned.lat];
}
const customNetworkRecordCache=new WeakMap();
function customNetworkRecord(stop){
 const lng=Number(stop?.lng),lat=Number(stop?.lat),nameKey=normalizeFrench(stop?.name||''),signature=[lng.toFixed(6),lat.toFixed(6),nameKey,String(stop?.stationKey||''),(stop?.stationLines||[]).join('|')].join('|'),cached=stop&&typeof stop==='object'?customNetworkRecordCache.get(stop):null;if(cached?.signature===signature)return cached.record;
 const save=record=>{if(stop&&typeof stop==='object')customNetworkRecordCache.set(stop,{signature,record});return record};if(!Number.isFinite(lng)||!Number.isFinite(lat))return save(null);
 const key=stationClusterKeyForStop(stop),direct=stationClustersByKey.get(key);if(direct)return save(direct);
 const genericName=/^(arret|station|gare)( [0-9]+)?$/.test(nameKey),nameTokens=nameKey.split(' ').filter(word=>word.length>3&&!['gare','station','arret','saint','sainte'].includes(word));let best=null,bestDistance=Infinity;
 if(!genericName&&nameKey.length>=4)for(const candidate of nearbyStationRecords(lng,lat,320)){const names=candidate.normalizedNames||[...candidate.names.keys()].map(value=>normalizeFrench(value)),match=names.some(value=>value===nameKey||(value.length>nameKey.length?value.includes(nameKey):nameKey.includes(value))||nameTokens.length>=2&&nameTokens.filter(word=>value.split(' ').includes(word)).length>=2);if(!match)continue;const distance=stationDistanceMeters([lng,lat],[candidate.lng,candidate.lat]);if(distance<=320&&distance<bestDistance){best=candidate;bestDistance=distance}}
 if(best)return save(best);
 for(const candidate of nearbyStationRecords(lng,lat,260)){const distance=stationDistanceMeters([lng,lat],[candidate.lng,candidate.lat]);if(distance<=260&&distance<bestDistance){best=candidate;bestDistance=distance}}
 return save(best);
}
function customStopNetworkLines(stop){const record=customNetworkRecord(stop),lines=new Set((stop?.stationLines||[]).filter(line=>lineMeta[line]));if(record)for(const line of record.lines)if(lineMeta[line])lines.add(line);return{record,lines:[...lines]}}
function visibleStationLineCount(clusterKey){const record=stationClustersByKey.get(clusterKey);return record?[...record.lines].filter(line=>routeLayers[line]&&map.hasLayer(routeLayers[line])).length:0}function dedupeStationFeatures(features){const seen=new Set();return features.filter(feature=>{const c=feature.geometry?.coordinates||[],name=normalizeFrench(feature.properties?.name||'Station'),key=String(feature.properties?.line||'')+'|'+name+'|'+stationClusterKeyForPoint(c[0],c[1]);if(seen.has(key))return false;seen.add(key);return true})}const stationPrimaryLineByKey=new Map([...stationClusterRecords].map(record=>[record.key,[...record.lines].sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}))[0]]));const stationTransferKeys=new Set(stationClusterRecords.filter(record=>record.lines.size>1).map(record=>record.key));map.createPane('transfers');map.getPane('transfers').style.zIndex=625;map.createPane('station-label-leaders');map.getPane('station-label-leaders').style.zIndex=580;
let stationModeCacheKey='',stationModeCacheValue='';function stationDisplayMode(){const zoom=map.getZoom(),namesMode=document.getElementById('stationNamesMode')?.value||'auto',bounds=map.getBounds(),key=[zoom,namesMode,bounds.getWest().toFixed(4),bounds.getSouth().toFixed(4),bounds.getEast().toFixed(4),bounds.getNorth().toFixed(4)].join('|');if(key===stationModeCacheKey)return stationModeCacheValue;let mode;if(namesMode==='all')mode='stations';else if(zoom<11)mode='logos';else{let density=0;for(const record of stationClusterRecords)if(bounds.contains([record.lat,record.lng]))density++;mode=density>340?'logos':(zoom<12||density>150?'transfers':'stations')}stationModeCacheKey=key;stationModeCacheValue=mode;return mode}
function stationNamesAllowed(){const toggle=document.getElementById('stationNamesToggle'),mode=document.getElementById('stationNamesMode')?.value||'auto',zoom=map.getZoom();if(!toggle?.checked||zoom<12)return false;if(mode==='all')return true;if(stationDisplayMode()==='logos')return false;if(mode==='major')return true;return zoom>=12&&stationDisplayMode()==='stations'}
const routeFeaturesByLine=new Map(),stationFeaturesByLine=new Map();for(const feature of DATA.lines||[]){const name=String(feature.properties?.line||'');if(!routeFeaturesByLine.has(name))routeFeaturesByLine.set(name,[]);routeFeaturesByLine.get(name).push(convergeRailFeature(feature))}for(const feature of DATA.stations||[]){const name=String(feature.properties?.line||'');if(!stationFeaturesByLine.has(name))stationFeaturesByLine.set(name,[]);stationFeaturesByLine.get(name).push(feature)}
const modeOrder=['GPE (projet)','Metro','Tramway','RER','Transilien'];
const modeTitles={'GPE (projet)':'Grand Paris Express · projet',Metro:'Métro · en service',Tramway:'Tramway · en service',RER:'RER · en service',Transilien:'Transilien · en service'};
for(const mode of modeOrder){
 const names=lineNames.filter(n=>lineMeta[n].mode===mode);if(!names.length)continue;
 const group=document.createElement('div');group.className='mode-group';
 const head=document.createElement('label');head.className='mode-head';head.innerHTML=`<input type="checkbox" checked aria-label="Afficher toutes les lignes ${modeTitles[mode]}"><span>${modeTitles[mode]}</span><span class="count">${names.length} lignes</span>`;
 const selectAll=head.querySelector('input');group.appendChild(head);
 const list=document.createElement('div');list.className='line-list';
 for(const name of names){
  const layer=L.layerGroup();let strokes;const drawStrokes=()=>{if(strokes)layer.removeLayer(strokes);const zoom=map.getZoom(),features=zoom<12?(routeFeaturesByLine.get(name)||[]):(routeFeaturesByLine.get(name)||[]).map(f=>offsetRailFeature(f,name,zoom));strokes=L.geoJSON({type:'FeatureCollection',features},{style:()=>Object.assign({color:lineMeta[name].color},sharedLineStyle)});strokes.addTo(layer);if(stationsVisible&&stationDisplayMode()!=='logos')stationLayersByLine[name]?.eachLayer(shape=>shape.bringToFront?.())};drawStrokes();redrawRouteStrokes[name]=drawStrokes;
   const stopFeatures=dedupeStationFeatures(stationFeaturesByLine.get(name)||[]);let stopLayer;const drawStops=()=>{if(stopLayer)layer.removeLayer(stopLayer);const detail=stationDisplayMode();if(detail==='logos'){stopLayer=stopLayer||L.layerGroup();stationLayersByLine[name]=stopLayer;return}const bounds=map.getBounds().pad(.08),visibleStopFeatures=stopFeatures.filter(feature=>{const c=feature.geometry?.coordinates||[];return bounds.contains([c[1],c[0]])&&(detail==='stations'||stationTransferKeys.has(stationClusterKeyForPoint(c[0],c[1])))});stopLayer=L.geoJSON({type:'FeatureCollection',features:visibleStopFeatures},{pointToLayer:(feature,latlng)=>{const planned=lineMeta[name].planned,clusterKey=stationClusterKeyForPoint(latlng.lng,latlng.lat),useHub=stationTransferKeys.has(clusterKey),showTransferPoint=document.getElementById('transferToggle')?.checked!==false,anchor=stationClustersByKey.get(clusterKey)?.anchor||null,coord=anchor||alignedStationCoord(name,[latlng.lng,latlng.lat],map.getZoom()),radius=useHub&&showTransferPoint?.1:stationPointRadius;const marker=L.circleMarker([coord[1],coord[0]],{pane:planned?'gpe-stations':undefined,radius,weight:stationPointWeight,color:'#fff',fillColor:lineMeta[name].color,fillOpacity:1,interactive:true});marker._transferLine=name;marker._transferClusterKey=clusterKey;marker._transferRawCoord=[latlng.lng,latlng.lat];marker._transferPlanned=planned;return marker},onEachFeature:(feature,shape)=>{shape.bindTooltip(feature.properties.name,{direction:'top',offset:[0,-2]});shape.bindPopup(`<strong>${feature.properties.name}</strong><br>${name}${feature.properties.provisional?'<br>Gare à titre conservatoire':''}`)}});if(stationsVisible&&stationDisplayMode()!=='logos')stopLayer.addTo(layer);stationLayersByLine[name]=stopLayer};drawStops();redrawRouteStrokes[name]=drawStrokes;redrawRouteStations[name]=drawStops;routeLayers[name]=layer;layer.addTo(map);
  const row=document.createElement('label');row.className='line-row';row.dataset.line=name.toLocaleLowerCase('fr');row.innerHTML=`<input type="checkbox" checked>${lineLogo(name)?'<img class="line-logo-mini" src="'+lineLogo(name)+'" alt="">':'<span class="swatch" style="--swatch-color:'+lineMeta[name].color+';background:'+lineMeta[name].color+'"></span>'}<span class="line-name"></span><span class="line-period"></span>`;row.querySelector('.line-name').textContent=name.replace(/^METRO /,'M').replace(/^TRAM /,'T');if(lineMeta[name].planned){row.querySelector('.line-period').textContent=lineMeta[name].period;row.title=lineMeta[name].periodDetail}
   const cb=row.querySelector('input');cb.setAttribute('aria-label',`Afficher ${name}`);cb.addEventListener('change',()=>{if(cb.checked){layer.addTo(map);if(stationsVisible)redrawRouteStations[name]?.()}else map.removeLayer(layer);selectAll.checked=names.every(n=>map.hasLayer(routeLayers[n]));refreshTransferStationPoints();updateLineBadges();updateTownLabels();updateStationNameLabels();renderTransferPointsOnly();});list.appendChild(row);
 }
  selectAll.addEventListener('change',()=>{for(const name of names){const cb=[...list.querySelectorAll('input')][names.indexOf(name)];cb.checked=selectAll.checked;if(selectAll.checked){if(stationsVisible||lineMeta[name].planned)stationLayersByLine[name].addTo(routeLayers[name]);routeLayers[name].addTo(map)}else map.removeLayer(routeLayers[name])}if(selectAll.checked)redrawVisibleRouteStations();refreshTransferStationPoints();updateLineBadges();updateTownLabels();updateStationNameLabels();renderTransferPointsOnly();});group.appendChild(list);layerGroups.appendChild(group);
}

const totalLineCount=lineNames.length;document.getElementById('totalCount').textContent=`${totalLineCount} lignes`;
document.getElementById('lineFilter').addEventListener('input',e=>{const q=e.target.value.trim().toLocaleLowerCase('fr');for(const row of layerGroups.querySelectorAll('.line-row'))row.hidden=q&&!row.dataset.line.includes(q)});
 const uniqueStations=[...new Map(DATA.stations.map(f=>[normalizeFrench(f.properties.name)+'|'+stationClusterKeyForPoint(f.geometry.coordinates[0],f.geometry.coordinates[1]),f])).values()];
 const officialConnectableStations=stationClusterRecords.map(record=>{const names=[...record.names.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'fr')).map(x=>x[0]),lines=[...record.lines].sort((a,b)=>a.localeCompare(b,'fr',{numeric:true})),name=names[0],anchor=record.anchor||[record.lng,record.lat];return{key:record.key,lng:anchor[0],lat:anchor[1],names,lines,name,label:name+' — '+lines.join(', ')}}).sort((a,b)=>a.label.localeCompare(b.label,'fr',{numeric:true}));
// Gares desservies uniquement par une ou plusieurs lignes fictives : elles sont
// ajoutées à la liste « Raccorder une gare existante » pour rester réutilisables.
function customStationSlug(name){return normalizeFrench(name).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'station'}
function customOnlyConnectableStations(){const entries=[],usedKeys=new Set();
for(const line of userLines){const stops=Array.isArray(line?.stops)?line.stops:[];
for(const stop of stops){const lng=Number(stop?.lng),lat=Number(stop?.lat);
if(!Number.isFinite(lng)||!Number.isFinite(lat))continue;
const name=String(stop?.name||'').trim();
if(!name||/^arr[êe]t\s+\d+$/i.test(name))continue;
try{if(customNetworkRecord(stop))continue}catch{}
const nameKey=normalizeFrench(name);
let entry=null;
for(const candidate of entries){if(candidate.nameKey!==nameKey)continue;
if(stationDistanceMeters([lng,lat],[candidate.lng,candidate.lat])<=400){entry=candidate;break}}
if(!entry){let key='custom-station-'+customStationSlug(name),suffix=2;
while(usedKeys.has(key))key='custom-station-'+customStationSlug(name)+'-'+suffix++;
usedKeys.add(key);
entry={key,nameKey,lng,lat,names:[],lines:[],custom:true,count:0};
entries.push(entry)}
entry.count++;
entry.lng=(entry.lng*(entry.count-1)+lng)/entry.count;
entry.lat=(entry.lat*(entry.count-1)+lat)/entry.count;
if(!entry.names.includes(name))entry.names.push(name);
if(line.title&&!entry.lines.includes(line.title))entry.lines.push(line.title)}}
return entries.map(entry=>({key:entry.key,lng:entry.lng,lat:entry.lat,names:entry.names,name:entry.names[0],lines:[...entry.lines].sort((a,b)=>a.localeCompare(b,'fr',{numeric:true})),custom:true,label:entry.names[0]+' — '+[...entry.lines].sort((a,b)=>a.localeCompare(b,'fr',{numeric:true})).join(', ')}))}
let connectableStations=officialConnectableStations;
function refreshConnectableStations(){const custom=customOnlyConnectableStations();
connectableStations=officialConnectableStations.concat(custom).sort((a,b)=>a.label.localeCompare(b.label,'fr',{numeric:true}));
const datalist=document.getElementById('networkStationNames');
if(datalist){datalist.replaceChildren();
for(const station of connectableStations){const option=document.createElement('option');
option.value=station.label;
datalist.appendChild(option)}}
return connectableStations}
refreshConnectableStations();
const majorStationNames=new Set(['Gare du Nord','Gare de Lyon','Gare Saint-Lazare','Gare Montparnasse','Gare d’Austerlitz','Gare de l’Est','Châtelet–Les Halles','La Défense','Marne-la-Vallée-Chessy','Aéroport Charles De Gaulle 2-TGV','Versailles-Chantiers','Massy-Palaiseau']);
const customLineGroup=document.createElement('div');customLineGroup.className='mode-group';customLineGroup.id='customLineGroup';customLineGroup.innerHTML='<div class="mode-head"><span>Lignes créées · hypothèses</span><span class="count" id="customLineCount"></span></div><div class="line-list" id="customLineList"></div>';layerGroups.appendChild(customLineGroup);const customLineList=document.getElementById('customLineList');
function refreshCustomLineControls(){customLineList.replaceChildren();const complete=userLines.filter(line=>Array.isArray(line.stops)&&line.stops.length>1);document.getElementById('customLineCount').textContent=complete.length+' ligne'+(complete.length===1?'':'s');for(const line of complete){if(customLineVisibility[line.id]===undefined)customLineVisibility[line.id]=true;if(customLineLabels[line.id]===undefined)customLineLabels[line.id]=false;const row=document.createElement('label');row.className='line-row';const input=document.createElement('input');input.type='checkbox';input.checked=customLineVisibility[line.id];input.setAttribute('aria-label','Afficher '+line.title);const logo=document.createElement('img');logo.className='line-logo-mini';refreshCustomLineLogo(line);logo.src=line.logo;logo.alt='';logo.hidden=map.getZoom()<CUSTOM_DETAIL_ZOOM;const text=document.createElement('span');text.className='line-name';text.textContent=line.title;const names=document.createElement('input');names.type='checkbox';names.className='line-label-toggle';names.checked=customLineLabels[line.id];names.title='Afficher les noms des arrêts';names.setAttribute('aria-label','Afficher les noms des arrêts de '+line.title);const caption=document.createElement('span');caption.className='line-label-caption';caption.textContent='Noms';caption.title='Afficher les noms des arrêts';row.append(input,logo,text,names,caption);input.addEventListener('change',()=>{customLineVisibility[line.id]=input.checked;renderCustom();updateStationNameLabels()});names.addEventListener('change',()=>{customLineLabels[line.id]=names.checked;renderCustom();updateStationNameLabels()});customLineList.appendChild(row)}}
const stationNameLayer=L.layerGroup().addTo(map),stationLabelLeaderLayer=L.layerGroup().addTo(map),transferLayer=L.layerGroup().addTo(map);
function midpointOfRoute(coords){
  if(Array.isArray(coords?.[0]?.[0])){let best=null;for(const part of coords){const candidate=midpointOfRoute(part);if(candidate&&(!best||candidate.length>best.length))best=candidate}return best}
  if(!Array.isArray(coords)||coords.length<2)return null;
  const lengths=[];let total=0;
  for(let i=1;i<coords.length;i++){
    const a=coords[i-1],b=coords[i],dy=(b[1]-a[1])*111.32;
    const dx=(b[0]-a[0])*111.32*Math.cos((a[1]+b[1])*Math.PI/360);
    const distance=Math.hypot(dx,dy);lengths.push(distance);total+=distance;
  }
  if(!total)return{point:coords[0],length:0};
  let remaining=total/2;
  for(let i=0;i<lengths.length;i++){
    if(remaining<=lengths[i]){
      const fraction=lengths[i]?remaining/lengths[i]:0,a=coords[i],b=coords[i+1];
      return{point:[a[0]+(b[0]-a[0])*fraction,a[1]+(b[1]-a[1])*fraction],length:total};
    }
    remaining-=lengths[i];
  }
  return{point:coords[Math.floor(coords.length/2)],length:total};
}
const badgeCandidatesByLine={};for(const name of lineNames){badgeCandidatesByLine[name]=DATA.lines.filter(f=>f.properties.line===name).map(source=>{const feature=convergeRailFeature(source);return{feature,length:midpointOfRoute(feature.geometry.coordinates)?.length||0}})}
function badgeText(name){if(lineMeta[name].mode==='Metro')return 'M'+name.replace(/^METRO /,'');if(lineMeta[name].mode==='Tramway')return 'T'+name.replace(/^TRAM /,'');if(lineMeta[name].mode==='RER')return name.replace(/^RER /,'');if(lineMeta[name].mode==='Transilien')return name.replace(/^TRAIN /,'');return name}
function badgeTextColor(hex){const m=hex.match(/[0-9a-f]{2}/gi)||['40','40','40'];const brightness=0.299*parseInt(m[0],16)+0.587*parseInt(m[1],16)+0.114*parseInt(m[2],16);return brightness>155?'#263445':'#fff'}
function customLineMode(line){const explicit=String(line?.mode||'');if(['Metro','RER','Transilien','Tramway'].includes(explicit)){const title=String(line?.title||'');if(/^(?:RER)\b/i.test(title))return'RER';if(/^(?:TRAIN|TRANSILIEN)\b/i.test(title))return'Transilien';if(/^(?:TRAM(?:WAY)?|T)\s*\d/i.test(title))return'Tramway';return explicit}if(/^(?:RER)\b/i.test(String(line?.title||'')))return'RER';if(/^(?:TRAIN|TRANSILIEN)\b/i.test(String(line?.title||'')))return'Transilien';if(/^(?:TRAM(?:WAY)?|T)\s*\d/i.test(String(line?.title||'')))return'Tramway';return explicit||'Metro'}
function customLineDefaultTitle(mode,ordinal=1){return({Metro:'M'+(18+ordinal),RER:'RER '+String.fromCharCode(69+ordinal),Transilien:'Train '+String.fromCharCode(87+ordinal),Tramway:'T'+(14+ordinal)})[mode]||'Ligne '+ordinal}
function customLineCode(title,mode='Metro'){const raw=String(title||'').trim().replace(/\s+/g,' ');let match;if(mode==='RER'){match=raw.match(/^(?:ligne\s+)?(?:RER\s*)?([A-Z])$/i)||raw.match(/^RER\s+([A-Z0-9]+)$/i);if(match)return match[1].toUpperCase()}if(mode==='Transilien'){match=raw.match(/^(?:(?:ligne\s+)?(?:Transilien|Train)\s*)?([A-Z0-9]+)$/i);if(match)return match[1].toUpperCase()}if(mode==='Tramway'){match=raw.match(/^(?:(?:ligne\s+)?(?:tramway|tram|T)\s*)?([A-Z]?\d+[A-Z]?)$/i);if(match)return match[1].toUpperCase()}if(mode==='Metro'){match=raw.match(/^(?:(?:ligne\s+)?(?:m(?:é|e)tro|M)?\s*)?([A-Z]?\d+[A-Z]?)$/i);if(match)return match[1].toUpperCase()}match=raw.match(/^(?:ligne|line)\s+(?:hypoth(?:é|e)tique\s*)?([A-Z]?\d+[A-Z]?)$/i);if(match)return match[1].toUpperCase();match=raw.match(/\d+[a-z]?/i);if(match)return match[0].toUpperCase();const withoutPrefix=raw.replace(/^(?:ligne|line)\s+/i,'').trim(),words=withoutPrefix.normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[A-Za-z0-9]+/g)||[];return(words.map(word=>word[0]).join('').slice(0,3).toUpperCase()||'•')}
function escapeSvgText(value){return String(value||'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[char]))}
const CUSTOM_SIGNS={Metro:null,RER:'assets/lines-mini/rer.png',Transilien:'assets/lines-mini/transilien.png',Tramway:'assets/lines-mini/tram.png'};
function imageBaseUri(path){const base=document.baseURI||'';return(base.endsWith('/')?base:base+'/')+path}
function customLinePngName(mode,code){const c=String(code||'').toLowerCase();if(mode==='RER')return'rer-'+c+'.png';if(mode==='Transilien')return'transilien-'+c+'.png';if(mode==='Tramway')return'tram-'+c+'.png';return null}
function customLineModeSignPng(mode){if(mode==='RER'||mode==='Transilien'||mode==='Tramway')return CUSTOM_SIGNS[mode]||null;return null}
function customLineOfficialLogoUrl(line){const mode=customLineMode(line);if(mode!=='RER'&&mode!=='Transilien'&&mode!=='Tramway')return null;const code=customLineCode(line?.title||'',mode);if(!/^[A-Z0-9]+$/.test(code||''))return null;const prefix=mode==='RER'?'rer ':mode==='Transilien'?'train ':'tram ';return LINE_LOGOS_LC[(prefix+code).toLowerCase()]||null}
function lineLogoForMode(mode){return CUSTOM_SIGNS[mode]||null}
// Chaque mode a sa propre forme de badge, calquée sur les logos officiels :
// métro = cercle, RER/Transilien = carré aux coins très arrondis, tramway =
// carré aux coins presque droits (mesuré sur les PNG de assets/lines-mini).
// Repli d'un badge sans logo officiel. La silhouette et le traitement couleur
// reprennent ceux des PNG de assets/lines-mini, mode par mode : métro = cercle
// plein et chiffre blanc, RER/Transilien = carré arrondi plein et lettre
// blanche, tramway = carte blanche, bandes de couleur en haut et en bas et
// numéro sombre précédé de « T » (comme tram-t1 … tram-t14).
function customLineLogoSvgFallbackForMode(mode,code,color,textColor){const label=mode==='Tramway'?'T'+code:code;const fontSize=mode==='Tramway'?(label.length<=2?58:label.length===3?52:label.length===4?42:34):(code.length<=2?54:code.length===3?40:31);let shape,fill=textColor;
if(mode==='RER'||mode==='Transilien')shape='<rect x="2" y="2" width="96" height="96" rx="20" ry="20" fill="'+color+'"/>';
else if(mode==='Tramway'){fill='#25303b';shape='<rect x="0" y="0" width="100" height="100" rx="5" ry="5" fill="#ffffff"/><path d="M0 15V5a5 5 0 0 1 5-5h90a5 5 0 0 1 5 5v10z" fill="'+color+'"/><path d="M0 85h100v10a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5z" fill="'+color+'"/>'}
else shape='<circle cx="50" cy="50" r="48" fill="'+color+'"/>';
return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'+shape+'<text x="50" y="58" text-anchor="middle" dominant-baseline="middle" font-family="Arial,Helvetica,sans-serif" font-size="'+fontSize+'" font-weight="800" fill="'+fill+'">'+escapeSvgText(label)+'</text></svg>'}
function customLineCodeForTitle(title,mode){return customLineCode(title,mode)}
function customLineLogoSvgFallback(line){const title=String(line?.title||'Ligne');const color=/^#[0-9a-f]{6}$/i.test(line?.color)?line.color:'#314f88';const mode=customLineMode(line),code=customLineCode(title,mode);const textColor=badgeTextColor(color);const svg=customLineLogoSvgFallbackForMode(mode,code,color,textColor);line._logoFilter=null;return'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg)}
function customModeLogo(mode){return({Metro:'assets/lines-mini/mode-metro.png',RER:'assets/lines-mini/rer.png',Transilien:'assets/lines-mini/transilien.png',Tramway:'assets/lines-mini/tram.png'})[mode]||'assets/lines-mini/mode-metro.png'}
function syncCustomModePicker(){const selectedMode=document.getElementById('customLineMode')?.value;for(const button of document.querySelectorAll('#customModePicker [data-mode]')){const selected=button.dataset.mode===selectedMode;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected))}}
function refreshCustomLineLogo(line){if(!line||typeof line!=='object')return'';const color=/^#[0-9a-f]{6}$/i.test(line.color)?line.color:'#314f88',mode=customLineMode(line),code=customLineCode(line.title||'',mode),key=CUSTOM_LOGO_BADGE_VERSION+'|'+mode+'|'+code+'|'+color;line._logoFilter=null;
 if(line._logoKey===key&&line.logo)return line.logo;
 line._logoKey=key;
 const official=customLineOfficialLogoUrl(line);
 line.logo=official||customLineLogoSvgFallback(line);
 return line.logo}
function lineLogo(name){return LINE_LOGOS[name]||''}
function networkLogoHtml(name,extra='',meta=lineMeta){const m=meta&&meta[name]||{};const mode=m?.mode||'Metro';const code=customLineCode(name,mode);const color=m?.color||'#314f88';const png=m?.logo||linesMiniPngForLine(name,mode,code);const svg='data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(customLineLogoSvgFallbackForMode(mode,code,color,badgeTextColor(color)));const src=png||svg;return'<span class="route-badge line-logo-badge '+extra+'" title="'+escapeHtml(name)+'"><img src="'+escapeHtml(src)+'" alt="'+escapeHtml(badgeText(name))+'"></span>'}
function linesMiniPngForLine(name,mode,code){if(!mode)return null;const c=String(code||'').toLowerCase();if(mode==='RER'){const officialName='RER '+c.toUpperCase();if(LINE_LOGOS[officialName])return LINE_LOGOS[officialName];return customLineOfficialLogoUrl({title:officialName,mode:'RER'})}if(mode==='Transilien'){const officialName='TRAIN '+c.toUpperCase();if(LINE_LOGOS[officialName])return LINE_LOGOS[officialName];return customLineOfficialLogoUrl({title:officialName,mode:'Transilien'})}if(mode==='Tramway'){const officialName='TRAM '+c.toUpperCase();if(LINE_LOGOS[officialName])return LINE_LOGOS[officialName];return customLineOfficialLogoUrl({title:officialName,mode:'Tramway'})}if(mode==='Metro'){if(LINE_LOGOS[name])return LINE_LOGOS[name];const key='METRO '+c.toUpperCase();return LINE_LOGOS[key]||null}return null}

function pngExists(url){if(!url)return false;if(!('imgExistsCache' in window))window.imgExistsCache=new Map();if(window.imgExistsCache.has(url))return window.imgExistsCache.get(url);return new Promise(resolve=>{const img=new Image();img.onload=()=>{window.imgExistsCache.set(url,true);resolve(true)};img.onerror=()=>{window.imgExistsCache.set(url,false);resolve(false)};img.src=url;setTimeout(()=>{window.imgExistsCache.set(url,false);resolve(false)},6000)})}
function generatedLineLogoHtml(line,extra=''){const safeLine=line||{title:'Ligne',color:'#314f88'},title=String(safeLine.title||'Ligne'),src=refreshCustomLineLogo(safeLine),code=customLineCode(title,customLineMode(safeLine));const logoStyle=safeLine._logoStyle||'';return'<span class="route-badge line-logo-badge generated-line-logo '+extra+'" title="'+escapeHtml(title)+'" style="'+(logoStyle?'filter:'+logoStyle:'')+'"><img src="'+escapeHtml(src)+'" alt="'+escapeHtml(code)+'"></span>'}
function transferBadgeWidth(name,compact=false){const network=lineMeta[name];if(network&&lineLogo(name))return compact?20:30;if(userLines.some(line=>line.title===name))return compact?20:30;return Math.max(24,String(name||'').length*6+10)}
function transferBadgeHtml(name,extra=''){if(lineMeta[name])return networkLogoHtml(name,extra);const custom=userLines.find(line=>line.title===name);if(custom)return generatedLineLogoHtml(custom,extra);const color='#263b67';return'<span class="route-badge '+extra+'" style="background:'+color+';color:'+badgeTextColor(color)+'">'+escapeHtml(name||'')+'</span>'}
function lineBadgeWidth(name){return lineLogo(name)?30:Math.max(24,badgeText(name).length*6+10);}
function spreadBadgePoints(items,count,spacing){const remaining=items.slice(),chosen=[];while(remaining.length&&chosen.length<count){let bestIndex=0,bestScore=-1;for(let i=0;i<remaining.length;i++){const candidate=remaining[i],point=map.latLngToContainerPoint([candidate.lat,candidate.lng]),score=chosen.length?Math.min(...chosen.map(x=>point.distanceTo(x.point))):candidate.length*1000;if(score>bestScore){bestScore=score;bestIndex=i;remaining[i].point=point}}if(chosen.length&&bestScore<spacing)break;const item=remaining.splice(bestIndex,1)[0];item.point=map.latLngToContainerPoint([item.lat,item.lng]);chosen.push(item)}return chosen;}
function updateLineBadges(){lineBadgeLayer.clearLayers();currentBadgePoints=[];const zoom=map.getZoom();if(zoom<11||!document.getElementById('lineBadgesToggle').checked){updateDeptLabelPositions();return}const bounds=map.getBounds(),perLine=zoom<13?2:(zoom<15?4:7),withinLine=zoom<13?150:(zoom<15?120:88),all=[],customTransferStops=[];if(zoom>=CUSTOM_DETAIL_ZOOM)for(const line of userLines){if(customLineVisibility[line.id]===false)continue;for(const stop of line.stops||[]){const info=customStopNetworkLines(stop);if(info.lines.length)customTransferStops.push({stop,lines:info.lines})}}const modeRank={'Metro':0,'Tramway':1,'RER':2,'Transilien':3,'GPE (projet)':4};const names=lineNames.filter(n=>map.hasLayer(routeLayers[n])).sort((a,b)=>modeRank[lineMeta[a].mode]-modeRank[lineMeta[b].mode]||a.localeCompare(b,'fr'));for(const name of names){const points=[];for(const candidate of badgeCandidatesByLine[name]||[]){const shifted=zoom>=12?offsetRailFeature(candidate.feature,name,zoom,18):candidate.feature,middle=midpointOfRoute(shifted.geometry.coordinates);if(middle&&bounds.contains([middle.point[1],middle.point[0]]))points.push({lat:middle.point[1],lng:middle.point[0],length:candidate.length})}for(const item of spreadBadgePoints(points,perLine,withinLine))all.push({name:name,item:item})}all.sort((a,b)=>modeRank[lineMeta[a.name].mode]-modeRank[lineMeta[b.name].mode]||a.name.localeCompare(b.name,'fr'));const placed=[],globalGap=zoom<11?36:(zoom<13?42:(zoom<15?48:54));for(const entry of all){const item=entry.item;if(stationNamesAllowed()&&customTransferStops.some(candidate=>candidate.lines.includes(entry.name)&&stationDistanceMeters([item.lng,item.lat],[Number(candidate.stop.lng),Number(candidate.stop.lat)])<650))continue;const width=lineBadgeWidth(entry.name),origin=map.latLngToContainerPoint([item.lat,item.lng]),candidates=[origin,L.point(origin.x,origin.y-25),L.point(origin.x,origin.y+25),L.point(origin.x+width/2+10,origin.y),L.point(origin.x-width/2-10,origin.y),L.point(origin.x,origin.y-46),L.point(origin.x,origin.y+46),L.point(origin.x+width/2+10,origin.y-24),L.point(origin.x-width/2-10,origin.y+24)];let point=null;for(const candidate of candidates){if(!placed.some(x=>Math.abs(x.point.x-candidate.x)<(x.width+width)/2+5&&Math.abs(x.point.y-candidate.y)<Math.max(22,globalGap))) {point=candidate;break}}if(!point)continue;placed.push({point,width});currentBadgePoints.push(point);const latlng=map.containerPointToLatLng(point),html=networkLogoHtml(entry.name),marker=L.marker(latlng,{icon:L.divIcon({className:'route-badge-icon',html:html,iconSize:[width,28],iconAnchor:[width/2,14]}),keyboard:false,title:entry.name});marker.bindTooltip(escapeHtml(entry.name),{direction:'top'});lineBadgeLayer.addLayer(marker)}if(zoom>=CUSTOM_DETAIL_ZOOM)for(const line of userLines){if(customLineVisibility[line.id]===false||!Array.isArray(line.stops)||line.stops.length<2)continue;const points=customViewportStops(line,customRenderStops(line),zoom,false).map(stop=>[Number(stop.lat),Number(stop.lng)]);const middle=points[Math.floor((points.length-1)/2)];if(!middle||!bounds.contains(middle))continue;const width=30,origin=map.latLngToContainerPoint(middle),candidates=[L.point(origin.x,origin.y+34),L.point(origin.x,origin.y-34),L.point(origin.x+width/2+10,origin.y),L.point(origin.x-width/2-10,origin.y),L.point(origin.x,origin.y+56),L.point(origin.x,origin.y-56)];let point=null;for(const candidate of candidates){if(!placed.some(x=>Math.abs(x.point.x-candidate.x)<(x.width+width)/2+5&&Math.abs(x.point.y-candidate.y)<Math.max(22,globalGap))){point=candidate;break}}if(!point)continue;placed.push({point,width});currentBadgePoints.push(point);const latlng=map.containerPointToLatLng(point),html=generatedLineLogoHtml(line),marker=L.marker(latlng,{icon:L.divIcon({className:'route-badge-icon',html:html,iconSize:[width,28],iconAnchor:[width/2,14]}),keyboard:false,title:line.title});lineBadgeLayer.addLayer(marker)}updateDeptLabelPositions()}
const stationLabelRecords=new Map(stationClusterRecords.map(record=>[record.key,{key:record.key,lng:record.lng,lat:record.lat,names:record.names,lines:record.lines,lineCoords:record.lineCoords,anchor:record.anchor}]));
function stationDisplayGroups(record,lines,zoom){
 // Une seule pastille par gare, à ses coordonnées : une pastille par quai
 // faisait apparaître la même station à plusieurs endroits.
 return [{lines,coord:record.anchor||[record.lng,record.lat]}];
}
function clearTransferOverlay(){transferLayer.clearLayers()}function renderTransferPointsOnly(){
 clearTransferOverlay();
 const toggle=document.getElementById('transferToggle');
 if(!toggle?.checked||map.getZoom()<11)return;
 const zoom=map.getZoom(),bounds=map.getBounds(),visibleNetwork=new Set(lineNames.filter(name=>routeLayers[name]&&map.hasLayer(routeLayers[name]))),customByStation=new Map();
 // Les liaisons déjà calées sur une gare sont disponibles immédiatement. Les arrêts
 // personnalisés non raccordés restent traités par le rendu détaillé au zoom.
 for(const line of userLines){
  if(customLineVisibility[line.id]===false)continue;
  for(const stop of line.stops||[]){
   const record=customNetworkRecord(stop),key=record?.key||stationClusterKeyForStop(stop);if(!record||!key)continue;
   if(!key)continue;
   let names=customByStation.get(key);
   if(!names)customByStation.set(key,names=new Set());
   names.add(line.title);
  }
 }
 for(const record of stationLabelRecords.values()){
  const visible=[...record.lines].filter(name=>visibleNetwork.has(name));
  const custom=[...(customByStation.get(record.key)||[])];
  if(visible.length<2&&!custom.length)continue;
  const name=[...record.names.keys()][0]||'Correspondance';
  const groups=custom.length?[{lines:visible,coord:[record.lng,record.lat]}]:stationDisplayGroups(record,visible,zoom);
  for(const group of groups){
   if(!bounds.contains([group.coord[1],group.coord[0]]))continue;
   const groupCustom=custom;
   const labels=[...new Set(group.lines.map(name=>badgeText(name)).concat(groupCustom))];
   if(!labels.length)continue;
   const marker=L.circleMarker([group.coord[1],group.coord[0]],{pane:'transfers',radius:5.8,weight:2,color:'#fff',fillColor:'#263b67',fillOpacity:.98,interactive:true});
   const tooltipBadges=labels.map(label=>{const network=group.lines.find(name=>badgeText(name)===label),customLine=userLines.find(line=>line.title===label);return network?networkLogoHtml(network,'transfer-point-logo'):customLine?generatedLineLogoHtml(customLine,'transfer-point-logo'):'<span class="route-badge">'+escapeHtml(label)+'</span>'}).join('');
   marker.bindTooltip('<span class="transfer-custom-badges">'+tooltipBadges+'</span>',{direction:'top',offset:[0,-6],opacity:.96});
   marker.bindPopup('<strong>'+escapeHtml(name)+'</strong><br>Correspondance · '+labels.map(escapeHtml).join(' · '));
   transferLayer.addLayer(marker);
  }
 }
}
function renderTransfers(){renderTransferPointsOnly()}function updateStationNameLabels(){
  stationNameLayer.clearLayers();stationLabelLeaderLayer.clearLayers();
  const toggle=document.getElementById('stationNamesToggle'),mode=document.getElementById('stationNamesMode')?.value||'auto';
  if(!stationNamesAllowed())return;
  const bounds=map.getBounds(),visible=new Set(lineNames.filter(n=>map.hasLayer(routeLayers[n]))),customLinesByStation=new Map(),customLabeledKeys=new Set();for(const line of userLines){if(customLineVisibility[line.id]===false)continue;for(const stop of line.stops||[]){const record=customNetworkRecord(stop);if(!record)continue;let lines=customLinesByStation.get(record.key);if(!lines)customLinesByStation.set(record.key,lines=[]);if(!lines.some(item=>item.id===line.id))lines.push(line);if(customLineLabels[line.id]===true)customLabeledKeys.add(record.key)}}const candidates=[];
  for(const r of stationLabelRecords.values()){
    const visibleLines=[...r.lines].filter(n=>visible.has(n));
    if(customLabeledKeys.has(r.key)||!visibleLines.length||!bounds.contains([r.lat,r.lng]))continue;
    const name=[...r.names.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'fr'))[0][0],rank=[...r.lines].some(n=>majorStationNames.has(n))?0:1;
    if(mode==='major'&&rank>0)continue;
    const customLines=customLinesByStation.get(r.key)||[],showTransferRow=document.getElementById('transferToggle')?.checked&&(customLines.length>0||visibleLines.length>1),transferItems=showTransferRow?[...visibleLines.map(name=>({kind:'network',name,label:badgeText(name)})),...customLines.map(line=>({kind:'custom',line,label:line.title}))]:[],uniqueItems=[];for(const item of transferItems){const existing=uniqueItems.findIndex(value=>value.label===item.label);if(existing<0)uniqueItems.push(item);else if(item.kind==='network')uniqueItems[existing]=item}const showTransfers=uniqueItems.length>0;
    const textWidth=Math.max(40,Math.min(170,name.length*5.2+10));
    const badgeWidths=uniqueItems.map(item=>item.kind==='custom'?transferBadgeWidth(item.line.title,true):transferBadgeWidth(item.name,true)),badgeGap=3,badgeTotal=showTransfers?badgeWidths.reduce((sum,value)=>sum+value,0)+badgeGap*Math.max(0,badgeWidths.length-1):0;
    const width=textWidth+(showTransfers?7+badgeTotal:0),origin=map.latLngToContainerPoint([r.lat,r.lng]);
    candidates.push({record:r,name,origin,width,textWidth,transferItems:uniqueItems,badgeWidths,badgeTotal,rank});
  }
  candidates.sort((a,b)=>a.rank-b.rank||a.name.localeCompare(b.name,'fr'));
  const placed=[],reserved=currentBadgePoints.concat(customBadgeLocations.map(p=>map.latLngToContainerPoint([p[0],p[1]])));
  for(const station of candidates){
    const labelPoint=L.point(station.origin.x,station.origin.y-12),blocked=reserved.some(p=>Math.abs(p.x-labelPoint.x)<(station.width+42)/2+3&&Math.abs(p.y-labelPoint.y)<15)||placed.some(x=>Math.abs(x.point.x-labelPoint.x)<(x.width+station.width)/2+3&&Math.abs(x.point.y-labelPoint.y)<15);
    if(blocked)continue;
    placed.push({point:labelPoint,width:station.width});
    const badgeHtml=station.transferItems.map(item=>item.kind==='custom'?generatedLineLogoHtml(item.line,''):networkLogoHtml(item.name,'')).join('');
    const html='<span class="station-label-combo"><span class="station-label-text"'+(station.transferItems.length?' style="width:'+station.textWidth+'px"':'')+'>'+escapeHtml(station.name)+'</span>'+(station.transferItems.length?'<span class="station-label-transfers">'+badgeHtml+'</span>':'')+'</span>';
    const labelLatLng=map.containerPointToLatLng(labelPoint),labelAnchorX=station.transferItems.length?station.textWidth+7+station.badgeTotal/2:station.width/2;
    L.marker(labelLatLng,{interactive:false,icon:L.divIcon({className:'station-name-label',html,iconSize:[station.width,20],iconAnchor:[labelAnchorX,station.transferItems.length?10:16]})}).addTo(stationNameLayer);
  }
}
document.getElementById('lineBadgesToggle').addEventListener('change',()=>{updateLineBadges();updateTownLabels();renderCustom()});document.getElementById('stationNamesToggle').addEventListener('change',()=>{updateStationNameLabels();renderCustom()});function redrawVisibleRoutes(){for(const name of lineNames){if(map.hasLayer(routeLayers[name]))redrawRouteStrokes[name]?.()}}function redrawVisibleRouteStations(){if(!stationsVisible)return;for(const name of lineNames){if(map.hasLayer(routeLayers[name]))redrawRouteStations[name]?.()}}document.getElementById('stationNamesMode').addEventListener('change',()=>{redrawVisibleRouteStations();updateLineBadges();renderCustom()});function refreshTransferStationPoints(){const showTransferPoint=document.getElementById('transferToggle')?.checked!==false;for(const name of lineNames){const layer=stationLayersByLine[name];if(!layer)continue;layer.eachLayer(shape=>{const raw=shape._transferRawCoord;if(!raw)return;const useHub=stationTransferKeys.has(shape._transferClusterKey),anchor=stationClustersByKey.get(shape._transferClusterKey)?.anchor||null,coord=anchor||alignedStationCoord(name,raw,map.getZoom());shape.setLatLng([coord[1],coord[0]]);shape.setRadius(useHub&&showTransferPoint?.1:stationPointRadius)})}refreshCustomTransferStationPoints()}function refreshCustomTransferStationPoints(){const showTransferPoint=document.getElementById('transferToggle')?.checked!==false;for(const marker of customMarkers||[]){const state=marker._customTransferState;if(!state)continue;const visible=visibleStationLineCount(state.clusterKey);marker.setRadius(state.isTransfer&&((showTransferPoint&&visible>1)||(state.isNetwork&&visible>0))?.1:stationPointRadius)}}document.getElementById('transferToggle').addEventListener('change',()=>{refreshTransferStationPoints();renderTransferPointsOnly();updateStationNameLabels()});let overlayRefreshTimer=0,routeRedrawPending=false,routeGeometryZoom=map.getZoom();function scheduleOverlayRefresh(){clearTimeout(overlayRefreshTimer);overlayRefreshTimer=setTimeout(()=>{overlayRefreshTimer=0;if(routeRedrawPending){const zoom=map.getZoom();if(zoom>=12||routeGeometryZoom>=12)redrawVisibleRoutes();routeGeometryZoom=zoom;routeRedrawPending=false}redrawVisibleRouteStations();updateLineBadges();renderCustom();updateTownLabels();updateStationNameLabels();renderTransferPointsOnly()},100)}map.on('zoomend',()=>{routeRedrawPending=true;scheduleOverlayRefresh()});map.on('moveend',scheduleOverlayRefresh);setTimeout(()=>{updateLineBadges();updateStationNameLabels();updateTownLabels();renderTransferPointsOnly()},80);

const datalist=document.getElementById('stationNames');for(const f of uniqueStations){const option=document.createElement('option');option.value=f.properties.name;datalist.appendChild(option)}for(const place of DATA.pois||[]){const option=document.createElement('option');datalist.appendChild(option);option.value=place.name}for(const place of DATA.educationPlaces||[]){const option=document.createElement('option');datalist.appendChild(option);option.value=place.name}refreshConnectableStations();
const poiLayerGroups={shopping:L.layerGroup(),hub:L.layerGroup(),leisure:L.layerGroup(),airport:L.layerGroup()};
const poiToggles={shopping:document.getElementById('poiShoppingToggle'),hub:document.getElementById('poiHubsToggle'),leisure:document.getElementById('poiLeisureToggle'),airport:document.getElementById('poiAirportsToggle')};
const poiNames={shopping:'Centre commercial',hub:'Grande gare',leisure:'Parc et loisirs',airport:'Aéroport'},poiPluralNames={shopping:'Centres commerciaux',hub:'Grandes gares',leisure:'Parcs et loisirs',airport:'Aéroports'},poiGlyphs={shopping:'C',hub:'G',leisure:'★',airport:'✈'},poiMarkers=[];
for(const place of DATA.pois||[]){const group=poiLayerGroups[place.category];if(!group)continue;const marker=L.marker([place.lat,place.lng],{icon:L.divIcon({className:'poi-icon-wrap',html:'<span class="poi-icon '+place.category+'">'+poiGlyphs[place.category]+'</span>',iconSize:[23,23],iconAnchor:[11,11]}),title:place.name});const url=place.url?'<br><a href="'+escapeHtml(place.url)+'" target="_blank" rel="noopener">Site officiel ↗</a>':'';marker.bindTooltip(escapeHtml(place.name),{direction:'top',offset:[0,-10],className:'poi-label'});marker.bindPopup('<strong>'+escapeHtml(place.name)+'</strong><br>'+escapeHtml(poiNames[place.category])+' · '+escapeHtml(place.city)+'<br>'+escapeHtml(place.detail)+url);group.addLayer(marker);poiMarkers.push({place:place,marker:marker})}function updatePoiLayers(){for(const category of Object.keys(poiToggles)){const checkbox=poiToggles[category],group=poiLayerGroups[category];
if(checkbox.checked){if(!map.hasLayer(group))group.addTo(map)}else if(map.hasLayer(group))map.removeLayer(group)}
const active=Object.keys(poiToggles).filter(category=>poiToggles[category]?.checked),mapElement=document.getElementById('map');
if(mapElement)mapElement.classList.toggle('poi-focus',active.length>0);
const summary=document.getElementById('poiActiveSummary');
if(summary)summary.textContent=active.length?'Affichés : '+active.map(category=>poiPluralNames[category].toLowerCase()).join(' · '):'Aucun lieu affiché : le fond reste seul.'}for(const category of Object.keys(poiToggles))poiToggles[category].addEventListener('change',updatePoiLayers);updatePoiLayers();let educationLayer=null;const educationToggle=document.getElementById('educationToggle'),educationMarkers=[],educationSelection=document.getElementById('educationSelection'),educationSelectionBody=document.getElementById('educationSelectionBody');function showEducationSelection(place){educationSelectionBody.innerHTML='<div class="education-selection-title">'+escapeHtml(place.name)+'</div><div class="education-selection-meta">'+educationTypeLabel(place.type)+' · '+escapeHtml(place.city||'Île-de-France')+'</div><div class="education-selection-detail">Effectif / capacité repère : <strong>'+Number(place.capacity||0).toLocaleString('fr-FR')+'</strong><br><small>Donnée : '+escapeHtml(String(place.sourceYear||'répertoire public'))+'</small></div>';educationSelection.hidden=false}document.getElementById('educationSelectionClose').addEventListener('click',()=>{educationSelection.hidden=true});function educationGlyph(type){return type==='universite'?'U':type==='lycee'?'L':'C'}function educationTypeLabel(type){return type==='universite'?'Université / école supérieure':type==='lycee'?'Lycée':'Collège'}function educationVisibleAtZoom(place,zoom){if(zoom<10.5)return false;if(zoom<12)return place.type==='universite'||place.capacity>=1000;return true}function ensureEducationLayer(){if(educationLayer)return educationLayer;educationLayer=L.layerGroup();for(const place of DATA.educationPlaces||[]){const type=place.type||'college',marker=L.marker([place.lat,place.lng],{interactive:true,keyboard:true,icon:L.divIcon({className:'education-icon-wrap',html:'<span class="education-icon '+type+'">'+educationGlyph(type)+'</span>',iconSize:[20,20],iconAnchor:[10,10]}),title:place.name});const educationPopup='<div class="education-popup-title">'+escapeHtml(place.name)+'</div><div class="education-popup-meta">'+educationTypeLabel(type)+' · '+escapeHtml(place.city||'Île-de-France')+'</div><br>Capacité / effectif repère : <strong>'+Number(place.capacity||0).toLocaleString('fr-FR')+'</strong><br><small>Source : '+escapeHtml(String(place.sourceYear||'répertoire public'))+'</small>';marker.bindTooltip(escapeHtml(place.name)+' · '+educationTypeLabel(type),{direction:'top',offset:[0,-9],className:'education-label'});marker.bindPopup(educationPopup,{closeButton:true,autoPan:true,maxWidth:280});marker.on('click',event=>{if(event.originalEvent)L.DomEvent.stopPropagation(event.originalEvent);showEducationSelection(place);marker.openPopup()});educationLayer.addLayer(marker);educationMarkers.push({place,marker})}return educationLayer}map.getContainer().addEventListener('click',event=>{const icon=event.target.closest?.('.education-icon-wrap');if(!icon)return;const record=educationMarkers.find(item=>item.marker.getElement()===icon);if(record){showEducationSelection(record.place);record.marker.openPopup()}},true);function updateEducationVisibility(){const enabled=educationToggle.checked,zoom=map.getZoom();if(enabled&&!optionalReady){ensureOptionalData().then(updateEducationVisibility).catch(error=>setStatus('Données des établissements indisponibles : '+error.message,true));return}if(enabled){const layer=ensureEducationLayer();if(!map.hasLayer(layer))layer.addTo(map)}else if(educationLayer&&map.hasLayer(educationLayer))map.removeLayer(educationLayer);for(const record of educationMarkers){const visible=enabled&&educationVisibleAtZoom(record.place,zoom);record.marker.setOpacity(visible?1:0);const element=record.marker.getElement();if(element)element.style.pointerEvents=visible?'auto':'none'}}educationToggle.addEventListener('change',updateEducationVisibility);map.on('zoomend moveend',updateEducationVisibility);updateEducationVisibility();document.getElementById('searchButton').addEventListener('click',searchStation);document.getElementById('stationSearch').addEventListener('keydown',e=>{if(e.key==='Enter')searchStation()});
function focusSearchTarget(lat,lng,zoom=15){if(immersiveMap&&immersiveViewOpen){immersiveMap.easeTo({center:[lng,lat],zoom:Math.max(14.3,zoom),pitch:52,bearing:-18,duration:850});return true}map.flyTo([lat,lng],zoom,{duration:.65});return false}
function searchStation(){const q=document.getElementById('stationSearch').value.trim().toLocaleLowerCase('fr');if(!q)return;const f=uniqueStations.find(x=>x.properties.name.toLocaleLowerCase('fr')===q)||uniqueStations.find(x=>x.properties.name.toLocaleLowerCase('fr').includes(q));if(f){const c=f.geometry.coordinates,in3d=focusSearchTarget(c[1],c[0],15);if(!in3d)L.popup().setLatLng([c[1],c[0]]).setContent('<strong>'+escapeHtml(f.properties.name)+'</strong><br>'+escapeHtml(f.properties.line)).openOn(map);return}const place=(DATA.pois||[]).find(x=>x.name.toLocaleLowerCase('fr')===q)||(DATA.pois||[]).find(x=>x.name.toLocaleLowerCase('fr').includes(q));if(place){const toggle=poiToggles[place.category];if(toggle&&!toggle.checked){toggle.checked=true;toggle.dispatchEvent(new Event('change'))}const in3d=focusSearchTarget(place.lat,place.lng,15);if(!in3d)L.popup().setLatLng([place.lat,place.lng]).setContent('<strong>'+escapeHtml(place.name)+'</strong><br>'+escapeHtml(poiNames[place.category])+' · '+escapeHtml(place.city)).openOn(map);return}if(!optionalReady){ensureOptionalData().then(searchStation);return}const education=(DATA.educationPlaces||[]).find(x=>x.name.toLocaleLowerCase('fr')===q)||(DATA.educationPlaces||[]).find(x=>x.name.toLocaleLowerCase('fr').includes(q));if(education){if(!educationToggle.checked){educationToggle.checked=true;educationToggle.dispatchEvent(new Event('change'))}const in3d=focusSearchTarget(education.lat,education.lng,15);if(!in3d)L.popup().setLatLng([education.lat,education.lng]).setContent('<div class="education-popup-title">'+escapeHtml(education.name)+'</div><div class="education-popup-meta">'+educationTypeLabel(education.type)+' · '+escapeHtml(education.city||'Île-de-France')+'</div>').openOn(map);return}setStatus('Station, lieu ou établissement introuvable.',true)}document.getElementById('stationsToggle').addEventListener('change',e=>{stationsVisible=e.target.checked;for(const name of lineNames){const layer=routeLayers[name],stopLayer=stationLayersByLine[name];if(stationsVisible&&stationDisplayMode()!=='logos'&&map.hasLayer(layer))stopLayer.addTo(layer);else layer.removeLayer(stopLayer)}if(stationsVisible)redrawVisibleRouteStations();renderCustom()});

let activeId=userLines[0]?.id||null,drawing=false,activeBranchId=null;map.createPane('custom-lines');map.getPane('custom-lines').style.zIndex=590;const customLayer=L.layerGroup().addTo(map);let customMarkers=[];
const titleInput=document.getElementById('lineTitle'),colorInput=document.getElementById('lineColor'),modeInput=document.getElementById('customLineMode'),stopNameInput=document.getElementById('nextStopName'),drawButton=document.getElementById('drawButton');
function makeId(){return 'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
if(!userLines.length){userLines=[{id:makeId(),title:titleInput.value,color:colorInput.value,mode:modeInput.value,stops:[]}];refreshCustomLineLogo(userLines[0]);activeId=userLines[0].id}renderTransfers();
function activeLine(){return userLines.find(x=>x.id===activeId)||null}
const connectStationInput=document.getElementById('existingStationSearch');function resolveConnectableStation(value){const query=normalizeFrench(value);if(!query)return{station:null,ambiguous:false};let matches=connectableStations.filter(s=>normalizeFrench(s.label)===query);if(matches.length===1)return{station:matches[0],ambiguous:false};matches=connectableStations.filter(s=>s.names.some(name=>normalizeFrench(name)===query));if(matches.length===1)return{station:matches[0],ambiguous:false};if(matches.length>1)return{station:null,ambiguous:true};matches=connectableStations.filter(s=>normalizeFrench(s.label).includes(query)||s.names.some(name=>normalizeFrench(name).includes(query)));return{station:matches.length===1?matches[0]:null,ambiguous:matches.length>1}}
document.getElementById('connectStationButton').addEventListener('click',()=>{const line=activeLine(),result=resolveConnectableStation(connectStationInput.value);if(!line){setStatus('Choisis ou crée une ligne avant d’ajouter une gare.',true);return}if(!result.station){setStatus(result.ambiguous?'Plusieurs gares correspondent : choisis une suggestion complète.':'Gare introuvable : choisis une station du réseau.',true);return}const station=result.station,key=[Number(station.lng).toFixed(5),Number(station.lat).toFixed(5)].join(',');if(line.stops.some(stop=>stop.stationKey===station.key||[Number(stop.lng).toFixed(5),Number(stop.lat).toFixed(5)].join(',')===key)){setStatus('Cette gare est déjà présente sur la ligne.',true);return}if(drawing)setDrawing(false);line.stops.push({name:station.name,lat:station.lat,lng:station.lng,stationKey:station.key,stationNames:station.names,stationLines:station.lines});connectStationInput.value='';persist();renderCustom();map.flyTo([station.lat,station.lng],Math.max(14,map.getZoom()),{duration:.65});setStatus('Gare raccordée : '+station.name+' · '+station.lines.join(', '))});
function setStatus(text,bad=false){const s=document.getElementById('saveStatus');s.textContent=text;s.className='status'+(bad?' bad':' good')}function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(userLines));
setStatus('Enregistré dans ce navigateur.')}catch{setStatus('Stockage indisponible : exporte la ligne en GeoJSON.',true)}try{refreshConnectableStations()}catch{}}
function syncFields(){const l=activeLine();if(!l)return;refreshCustomLineLogo(l);titleInput.value=l.title;colorInput.value=l.color;modeInput.value=customLineMode(l);syncCustomModePicker();const preview=document.getElementById('customLogoPreviewImage');if(preview){preview.src=l.logo||customModeLogo(customLineMode(l));preview.alt='Logo de la ligne '+l.title;preview.hidden=false;}drawButton.textContent=drawing?'Terminer le tracé':(l.stops.length?'Reprendre le tracé':'Commencer le tracé');renderSavedLines();renderCustom()}
function renderStopList(){
 const host=document.getElementById('stopList'),summary=document.getElementById('stopSummary'),line=activeLine(),stops=line?.stops||[];
 summary.textContent=stops.length+' arrêt'+(stops.length===1?'':'s')+' · '+Math.max(0,stops.length-1)+' tronçon'+(stops.length===2?'':'s');
 host.replaceChildren();
 if(!stops.length){const empty=document.createElement('div');empty.className='stop-empty';empty.textContent='Aucun arrêt pour l’instant';host.appendChild(empty);return}
 stops.forEach((stop,index)=>{
  const row=document.createElement('div');row.className='stop-row';
  const order=document.createElement('span');order.className='stop-order';order.textContent=String(index+1);
  const name=document.createElement('input');name.className='field stop-name';name.type='text';name.maxLength=80;name.value=String(stop.name||('Arrêt '+(index+1)));name.setAttribute('aria-label','Nom de l’arrêt '+(index+1)+(stop.stationLines?.length?' · gare raccordée à '+stop.stationLines.join(', '):''));if(stop.stationKey)name.title='Gare existante · '+(stop.stationLines||[]).join(', ');
  name.addEventListener('change',()=>{const current=activeLine();if(!current?.stops[index])return;current.stops[index].name=name.value.trim()||('Arrêt '+(index+1));persist();renderCustom()});
  const up=document.createElement('button');up.type='button';up.className='button stop-action';up.textContent='↑';up.title='Monter cet arrêt';up.setAttribute('aria-label','Monter l’arrêt '+(index+1));up.disabled=index===0;
  up.addEventListener('click',()=>{const current=activeLine();if(!current)return;const moved=current.stops.splice(index,1)[0];current.stops.splice(index-1,0,moved);persist();renderCustom()});
  const down=document.createElement('button');down.type='button';down.className='button stop-action';down.textContent='↓';down.title='Descendre cet arrêt';down.setAttribute('aria-label','Descendre l’arrêt '+(index+1));down.disabled=index===stops.length-1;
  down.addEventListener('click',()=>{const current=activeLine();if(!current)return;const moved=current.stops.splice(index,1)[0];current.stops.splice(index+1,0,moved);persist();renderCustom()});
  const remove=document.createElement('button');remove.type='button';remove.className='button stop-action stop-remove';remove.textContent='×';remove.title='Supprimer cet arrêt';remove.setAttribute('aria-label','Supprimer l’arrêt '+(index+1));
  remove.addEventListener('click',()=>{const current=activeLine();if(!current)return;current.stops.splice(index,1);persist();renderCustom()});
  const branchButton=document.createElement('button');branchButton.type='button';branchButton.className='button stop-action';branchButton.textContent='⑂';branchButton.title='Créer un embranchement depuis cet arrêt';branchButton.setAttribute('aria-label','Créer un embranchement depuis l’arrêt '+(index+1));
  branchButton.addEventListener('click',()=>{const current=activeLine();if(!current)return;const branch={id:'b'+Date.now().toString(36),fromIndex:index,stops:[]};(current.branches=Array.isArray(current.branches)?current.branches:[]).push(branch);activeBranchId=branch.id;persist();setDrawing(true);renderStopList();setStatus('Embranchement créé depuis « '+(stop.name||('Arrêt '+(index+1)))+' » : clique sur la carte pour le tracer.')});
  row.append(order,name,up,down,remove,branchButton);host.appendChild(row);
 })
 const branches=Array.isArray(line?.branches)?line.branches:[];
 branches.forEach(branch=>{
  const fork=stops[Math.min(Number(branch.fromIndex)||0,stops.length-1)],forkName=fork?String(fork.name||('Arrêt '+((Number(branch.fromIndex)||0)+1))):'arrêt supprimé';
  const head=document.createElement('div');head.className='stop-row branch-head';
  const title=document.createElement('span');title.className='stop-branch-title';title.textContent='⑂ Embranchement depuis « '+forkName+' » · '+(branch.stops?.length||0)+' arrêt'+((branch.stops?.length||0)===1?'':'s');
  const removeBranch=document.createElement('button');removeBranch.type='button';removeBranch.className='button stop-action stop-remove';removeBranch.textContent='×';removeBranch.title='Supprimer cet embranchement';removeBranch.setAttribute('aria-label','Supprimer l’embranchement depuis '+forkName);
  removeBranch.addEventListener('click',()=>{const current=activeLine();if(!current)return;current.branches=(current.branches||[]).filter(item=>item.id!==branch.id);if(activeBranchId===branch.id){activeBranchId=null;setDrawing(false)}persist();renderStopList();renderCustom()});
  head.append(title,removeBranch);host.appendChild(head);
  (Array.isArray(branch.stops)?branch.stops:[]).forEach((stop,index)=>{
   const row=document.createElement('div');row.className='stop-row branch-stop';
   const order=document.createElement('span');order.className='stop-order';order.textContent=String(index+1);
   const name=document.createElement('input');name.className='field stop-name';name.type='text';name.maxLength=80;name.value=String(stop.name||('Arrêt '+(index+1)));
   name.addEventListener('change',()=>{const current=activeLine()?.branches?.find(item=>item.id===branch.id);if(!current?.stops?.[index])return;current.stops[index].name=name.value.trim()||('Arrêt '+(index+1));persist();renderCustom();renderStopList()});
   const remove=document.createElement('button');remove.type='button';remove.className='button stop-action stop-remove';remove.textContent='×';remove.title='Supprimer cet arrêt';
   remove.addEventListener('click',()=>{const current=activeLine()?.branches?.find(item=>item.id===branch.id);if(!current)return;current.stops.splice(index,1);persist();renderCustom();renderStopList()});
   row.append(order,name,remove);host.appendChild(row)})
 })
}
function updateCustomLogoPreview(line){const preview=document.getElementById('customLogoPreviewImage');if(!preview||!line||line.id!==activeId)return;if(line.logo){preview.src=line.logo;preview.alt='Logo de la ligne '+(line.title||'personnalisée')}}
function updateCustomLogoVisibility(){const visible=map.getZoom()>=CUSTOM_DETAIL_ZOOM;document.querySelectorAll('#customLineList .line-logo-mini').forEach(image=>{image.hidden=!visible});const preview=document.getElementById('customLogoPreviewImage');if(preview)preview.hidden=!visible}
function customLineBranchPaths(line){const main=(Array.isArray(line?.stops)?line.stops:[]).filter(isValidCustomStop),paths=[];
for(const branch of Array.isArray(line?.branches)?line.branches:[]){const fromIndex=Math.min(Math.max(0,Number(branch.fromIndex)||0),Math.max(0,main.length-1)),fork=main[fromIndex],extra=(Array.isArray(branch.stops)?branch.stops:[]).filter(isValidCustomStop);
if(fork&&extra.length)paths.push({branch,fork,stops:[fork,...extra]})}return paths}
function customPathShift(stops,lineId,pathKey,offsets){const points=stops.map(stop=>[Number(stop.lat),Number(stop.lng)]);
return points.map((point,index)=>{const before=offsets.get(lineId+'|'+pathKey+'|'+(index-1)),after=offsets.get(lineId+'|'+pathKey+'|'+index),shift=before!==undefined&&after!==undefined?(before+after)/2:(before??after??0);
if(!shift)return point;
const previous=points[Math.max(0,index-1)],next=points[Math.min(points.length-1,index+1)],north=(next[0]-previous[0])*111320,east=(next[1]-previous[1])*111320*Math.cos(point[0]*Math.PI/180),length=Math.hypot(north,east)||1;
return[point[0]+(-east/length)*shift/111320,point[1]+(north/length)*shift/(111320*Math.cos(point[0]*Math.PI/180))]})}
function customLaneOffsets(){const usage=new Map(),register=(line,pathKey,stops)=>{for(let i=0;i<stops.length-1;i++){const a=stops[i],b=stops[i+1],key=[stationCoordKey(a.lng,a.lat),stationCoordKey(b.lng,b.lat)].sort().join('>');
if(!usage.has(key))usage.set(key,new Map());
const map=usage.get(key);
if(!map.has(line.id))map.set(line.id,{line,pathKey,index:i})}};
for(const line of userLines){register(line,'main',(Array.isArray(line?.stops)?line.stops:[]).filter(isValidCustomStop));
for(const path of customLineBranchPaths(line))register(line,path.branch.id,path.stops)}const offsets=new Map();
for(const map of usage.values()){if(map.size<2)continue;
const ordered=[...map.values()].sort((a,b)=>String(a.line.id).localeCompare(String(b.line.id)));
ordered.forEach((item,index)=>offsets.set(item.line.id+'|'+item.pathKey+'|'+item.index,(index-(ordered.length-1)/2)*26))}return offsets}
function renderCustom(){
  const laneOffsets=customLaneOffsets();
  customLayer.clearLayers();customMarkers=[];customBadgePoints=[];customBadgeLocations=[];const customLabelKeys=new Set(),detail=map.getZoom()>=CUSTOM_DETAIL_ZOOM,badgesVisible=detail&&document.getElementById('lineBadgesToggle').checked;
  for(const line of userLines){
   const allStops=customRenderStops(line),editing=line.id===activeId&&drawing,stops=customViewportStops(line,allStops,map.getZoom(),editing);
   if(!stops.length)continue;
   if(stops.length>1&&customLineVisibility[line.id]===false)continue;
   try{
    const color=/^#[0-9a-f]{6}$/i.test(line.color)?line.color:'#314f88';
    const active=line.id===activeId,mainShift=customPathShift(allStops,line.id,'main',laneOffsets),startIndex=Math.max(0,allStops.indexOf(stops[0])),shiftedStops=stops.map((stop,index)=>{const point=mainShift[startIndex+index]||[stop.lat,stop.lng];
return {...stop,lat:point[0],lng:point[1]}}),pts=smoothCustomPath(shiftedStops);
    if(pts.length>1)L.polyline(pts,Object.assign({pane:'custom-lines',color:color},sharedLineStyle,editing?{weight:5,opacity:.95}:{})).addTo(customLayer);
    for(const branchPath of customLineBranchPaths(line)){const branchShift=customPathShift(branchPath.stops,line.id,branchPath.branch.id,laneOffsets),forkIndex=allStops.indexOf(branchPath.stops[0]);
if(forkIndex>=0&&mainShift[forkIndex])branchShift[0]=mainShift[forkIndex];
const branchStops=branchPath.stops.map((stop,index)=>({...stop,lat:branchShift[index][0],lng:branchShift[index][1]})),branchPts=smoothCustomPath(branchStops);
if(branchPts.length>1)L.polyline(branchPts,Object.assign({pane:'custom-lines',color:color},sharedLineStyle,editing?{weight:5,opacity:.95}:{})).addTo(customLayer);
if(detail)for(const stop of branchPath.stops.slice(1)){const record=customNetworkRecord(stop),lat=record?.anchor?record.anchor[1]:Number(stop.lat),lng=record?.anchor?record.anchor[0]:Number(stop.lng),marker=L.circleMarker([lat,lng],{pane:'custom-lines',radius:stationPointRadius,weight:stationPointWeight,color:'#fff',fillColor:color,fillOpacity:1,keyboard:true,title:String(stop.name||'Arrêt')});
marker.bindPopup('<strong>'+escapeHtml(stop.name||'Arrêt')+'</strong><br>'+escapeHtml(line.title)+' · embranchement');
marker.addTo(customLayer)}}
    if(pts.length>1&&badgesVisible){let middle=pts[Math.floor((pts.length-1)/2)];const transferStops=stops.filter(stop=>customNetworkRecord(stop));if(stationNamesAllowed()&&transferStops.length){const clearance=point=>Math.min(...transferStops.map(stop=>stationDistanceMeters([point[1],point[0]],[Number(stop.lng),Number(stop.lat)]))),best=pts.reduce((current,point)=>clearance(point)>clearance(current)?point:current,pts[0]);if(clearance(middle)<350){if(clearance(best)>=350)middle=best;else middle=null}}if(middle){const badgeWidth=30,origin=map.latLngToContainerPoint(middle),occupied=currentBadgePoints.concat(customBadgePoints),options=[origin,L.point(origin.x,origin.y-26),L.point(origin.x,origin.y+26),L.point(origin.x+badgeWidth/2+12,origin.y),L.point(origin.x-badgeWidth/2-12,origin.y),L.point(origin.x,origin.y-48),L.point(origin.x,origin.y+48)];let badgePoint=origin;for(const candidate of options){if(!occupied.some(p=>Math.abs(p.x-candidate.x)<(badgeWidth+34)/2+4&&Math.abs(p.y-candidate.y)<18)){badgePoint=candidate;break}}const badgeLatLng=map.containerPointToLatLng(badgePoint);customBadgeLocations.push([badgeLatLng.lat,badgeLatLng.lng]);customBadgePoints.push(badgePoint);L.marker(badgeLatLng,{interactive:false,zIndexOffset:5000,icon:L.divIcon({className:'route-badge-icon',html:generatedLineLogoHtml(line),iconSize:[badgeWidth,28],iconAnchor:[badgeWidth/2,14]})}).addTo(customLayer)}}
    stops.forEach((stop,i)=>{
      const size=20,label=String(i+1),connected=!!stop.stationKey,networkInfo=customNetworkRecord(stop)||{},stopKey=[Number(stop.lng).toFixed(5),Number(stop.lat).toFixed(5)].join(','),clusterKey=networkInfo.record?.key||stationClusterKeyForStop(stop),isNetworkStation=connected||!!networkInfo.record,isTransferStation=stationTransferKeys.has(clusterKey),transferLines=Array.isArray(networkInfo.lines)?networkInfo.lines:[],showTransferPoint=document.getElementById('transferToggle')?.checked!==false,visibleTransferLines=visibleStationLineCount(clusterKey),customRadius=(isTransferStation&&((showTransferPoint&&visibleTransferLines>1)||isNetworkStation&&visibleTransferLines>0))?0.1:stationPointRadius,showStation=editing||(detail&&stationDisplayMode()!=='logos');
      const marker=editing?L.marker([stop.lat,stop.lng],{draggable:true,icon:L.divIcon({className:'',html:'<span class="custom-stop-icon active" style="--stop-color:'+color+'">'+label+'</span>',iconSize:[size,size],iconAnchor:[size/2,size/2]}),keyboard:true,title:String(stop.name||('Arrêt '+(i+1)))}):L.circleMarker([stop.lat,stop.lng],{pane:'custom-lines',radius:customRadius,weight:stationPointWeight,color:'#fff',fillColor:color,fillOpacity:1,keyboard:true,title:String(stop.name||('Arrêt '+(i+1)))});
      if(marker.setRadius)marker._customTransferState={clusterKey,isTransfer:isTransferStation,isNetwork:isNetworkStation};if(showStation)marker.addTo(customLayer);
      marker.bindPopup('<strong>'+escapeHtml(stop.name||('Arrêt '+(i+1)))+'</strong><br>'+escapeHtml(line.title)+(connected?'<br>Raccordée à '+escapeHtml((stop.stationLines||[]).join(', ')):'') );
      if(customLineLabels[line.id]&&stationNamesAllowed()&&!customLabelKeys.has(stopKey)){const stationName=String(stop.name||('Arrêt '+(i+1))),textWidth=Math.max(40,Math.min(170,stationName.length*5.2+10)),transferItems=transferLines.length?[{kind:'custom',line},...transferLines.map(name=>({kind:'network',name}))]:[],badgeWidths=transferItems.map(item=>item.kind==='custom'?transferBadgeWidth(item.line.title,true):transferBadgeWidth(item.name,true)),badgeGap=3,badgeTotal=badgeWidths.reduce((sum,value)=>sum+value,0)+badgeGap*Math.max(0,badgeWidths.length-1),stationWidth=textWidth+(transferItems.length?7+badgeTotal:0),badgeHtml=transferItems.map(item=>item.kind==='custom'?generatedLineLogoHtml(item.line,''):networkLogoHtml(item.name,'')).join(''),html='<span class="station-label-combo"><span class="station-label-text"'+(transferItems.length?' style="width:'+textWidth+'px"':'')+'>'+escapeHtml(stationName)+'</span>'+(transferItems.length?'<span class="station-label-transfers">'+badgeHtml+'</span>':'')+'</span>',labelAnchorX=transferItems.length?textWidth+7+badgeTotal/2:stationWidth/2;L.marker([stop.lat,stop.lng],{interactive:false,icon:L.divIcon({className:'station-name-label',html,iconSize:[stationWidth,20],iconAnchor:[labelAnchorX,transferItems.length?10:18]})}).addTo(customLayer);customLabelKeys.add(stopKey)}
      if(editing)marker.on('dragend',e=>{const p=e.target.getLatLng(),point=map.latLngToContainerPoint(p);let nearest=null,nearestDistance=14;for(const station of connectableStations){const d=point.distanceTo(map.latLngToContainerPoint([station.lat,station.lng]));if(d<=nearestDistance){nearestDistance=d;nearest=station}}const current=stop;if(nearest){current.lat=nearest.lat;current.lng=nearest.lng;current.stationKey=nearest.key;current.stationNames=nearest.names;current.stationLines=nearest.lines;if(!current.name)current.name=nearest.name}else{current.lat=p.lat;current.lng=p.lng;delete current.stationKey;delete current.stationNames;delete current.stationLines}persist();renderCustom()});
      customMarkers.push(marker)
    })
   }catch(error){console.error('Ligne personnalisée ignorée',line.id,error)}
  }
  renderSavedLines();updateCustomLogoVisibility();renderTransferPointsOnly();updateStationNameLabels()
}
function downloadPlanFile(blob,fileName){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=fileName;link.hidden=true;document.body.appendChild(link);link.click();setTimeout(()=>link.remove(),1000);setTimeout(()=>URL.revokeObjectURL(url),60000)}
async function downloadSchematicSvg(){if(!currentPlanSvg||!currentPlanLine){setStatus('Génère d’abord un plan schématique.',true);return}try{const svg=await inlinePlanLogoImages(currentPlanSvg);downloadPlanFile(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),planFileName(currentPlanLine.title)+'-plan.svg');setStatus('Plan SVG téléchargé.')}catch(error){console.error('Échec du téléchargement SVG',error);setStatus('Impossible de préparer le fichier SVG.',true)}}
async function downloadSchematicPdf(){if(!currentPlanSvg||!currentPlanLine){setStatus('Génère d’abord un plan schématique.',true);return}try{const svg=await inlinePlanLogoImages(currentPlanSvg),pdf=await buildPlanPdf(svg);downloadPlanFile(new Blob([pdf],{type:'application/pdf'}),planFileName(currentPlanLine.title)+'-plan.pdf');setStatus('Plan PDF téléchargé.')}catch(error){console.error('Échec du téléchargement PDF',error);setStatus(error?.message||'Impossible de créer le fichier PDF.',true)}}
async function printSchematicPlan(){if(!currentPlanSvg||!currentPlanLine){setStatus('Génère d’abord un plan schématique.',true);return}const printWindow=window.open('about:blank','_blank');if(!printWindow){setStatus('Autorise les fenêtres contextuelles pour imprimer le plan.',true);return}try{const svg=await inlinePlanLogoImages(currentPlanSvg),title=escapeHtml(currentPlanLine.title),base=escapeHtml(document.baseURI);printWindow.document.open();printWindow.document.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"><base href="'+base+'"><title>'+title+' · Plan schématique</title><style>@page{size:landscape;margin:10mm}*{box-sizing:border-box}html,body{margin:0;background:#fff}body{display:flex;align-items:center;justify-content:center;min-height:100vh;padding:6mm}.plan-svg{display:block;width:100%;height:auto;max-height:95vh} @media print{body{min-height:0;padding:0}.plan-svg{max-height:calc(100vh - 20mm)}}</style></head><body>'+svg+'</body></html>');printWindow.document.close();await new Promise(resolve=>setTimeout(resolve,250));printWindow.focus();printWindow.print();printWindow.onafterprint=()=>printWindow.close();setStatus('Fenêtre d’impression du plan ouverte.')}catch(error){console.error('Échec de l’impression',error);printWindow.close();setStatus('Impossible de préparer l’impression du plan.',true)}}
document.getElementById('planPrint').addEventListener('click',printSchematicPlan);document.getElementById('planPdfDownload').addEventListener('click',downloadSchematicPdf);document.getElementById('planDownload').addEventListener('click',downloadSchematicSvg);
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderSavedLines(){const sel=document.getElementById('savedLines');sel.innerHTML='';for(const l of userLines){const o=document.createElement('option');o.value=l.id;o.textContent=l.title+' · '+(Array.isArray(l.stops)?l.stops.length:0)+' arrêts';sel.appendChild(o)}if(activeId)sel.value=activeId;document.getElementById('undoButton').disabled=!activeLine()?.stops.length;document.getElementById('exportButton').disabled=(activeLine()?.stops.length||0)<2;document.getElementById('traceDownloadButton').disabled=(activeLine()?.stops.length||0)<2;document.getElementById('traceImageButton').disabled=(activeLine()?.stops.length||0)<2;document.getElementById('planButton').disabled=(activeLine()?.stops.length||0)<2;document.getElementById('deleteLineButton').disabled=userLines.length===0;refreshCustomLineControls();renderStopList()}
function smoothCustomPath(stops){const points=stops.map(s=>[s.lat,s.lng]);if(points.length<3)return points;const result=[points[0]],samples=6;for(let i=0;i<points.length-1;i++){const p0=points[i-1]||points[i],p1=points[i],p2=points[i+1],p3=points[i+2]||p2;for(let step=1;step<=samples;step++){const t=step/samples,t2=t*t,t3=t2*t;result.push([0.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),0.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)])}}return result}
function planTransferText(name){const meta=lineMeta[name],custom=meta?null:userLines.find(line=>line.title===name);return meta?badgeText(name):custom?customLineCode(custom.title,customLineMode(custom)):String(name||'')}
function planStationNameTokens(value){return normalizeFrench(value).split(' ').filter(token=>token.length>2&&!['gare','station','arret','metro','metropolitain','rer','tram','tramway','de','du','des','la','le','les','saint','sainte','sur','sous','aux','d'].includes(token))}
function planStationNamesMatch(sourceNames,candidateNames,distance){for(const source of sourceNames){const a=planStationNameTokens(source);if(!a.length)continue;for(const candidate of candidateNames){const b=planStationNameTokens(candidate);if(!b.length)continue;if(distance<=2200&&normalizeFrench(source)===normalizeFrench(candidate))return true;if(distance<=900&&Math.min(a.length,b.length)===1){const only=a.length===1?a[0]:b[0],other=a.length===1?b:a;if(only.length>=6&&other.includes(only))return true}const shared=a.filter(token=>b.includes(token));if(distance<=650&&shared.length>=2&&shared.length/Math.min(a.length,b.length)>=.6)return true}}return false}
function planTransferOrder(a,b){const rank={RER:0,Transilien:1,Metro:2,'GPE (projet)':2,Tramway:3},left=planTransferMode(a),right=planTransferMode(b);return(rank[left]??9)-(rank[right]??9)||planTransferText(a).localeCompare(planTransferText(b),'fr',{numeric:true})}
const PLAN_MODE_LOGOS={Metro:'assets/lines-mini/mode-metro.png',RER:'assets/lines-mini/rer.png',Transilien:'assets/lines-mini/transilien.png',Tramway:'assets/lines-mini/tram.png'};
function planTransferMode(name){const mode=lineMeta[name]?.mode||'',custom=lineMeta[name]?null:userLines.find(line=>line.title===name),value=String(custom?.title||name||'');if(mode==='GPE (projet)'||mode==='Metro'||/^(?:METRO\s*|M)\s*\d/i.test(value))return'Metro';if(mode==='RER'||/^RER\s/i.test(value))return'RER';if(mode==='Tramway'||/^(?:TRAM(?:WAY)?\s*|T)\s*\d/i.test(value))return'Tramway';if(mode==='Transilien'||/^(?:TRAIN|TRANSILIEN)\s/i.test(value))return'Transilien';return custom?customLineMode(custom):mode}
function planCustomCellKey(lng,lat){return Math.floor(lng*1000)+'|'+Math.floor(lat*1000)}
function planCustomInterchangeIndex(excludeLineId){const byStation=new Map(),byName=new Map(),byCell=new Map(),add=(map,key,entry)=>{if(!key)return;let values=map.get(key);if(!values)map.set(key,values=new Set());values.add(entry)};for(const line of userLines){if(line.id===excludeLineId)continue;for(const stop of line.stops||[]){if(!isValidCustomStop(stop))continue;const lng=Number(stop.lng),lat=Number(stop.lat),record=customNetworkRecord(stop),entry={line,lng,lat},keys=new Set([stop.stationKey,record?.key,stationClusterKeyForStop(stop)].filter(Boolean));for(const key of keys)add(byStation,String(key),entry);add(byCell,planCustomCellKey(lng,lat),entry);const aliases=new Set([stop.name,...(stop.stationNames||[]),...(record?.names instanceof Map?[...record.names.keys()]:[])].map(normalizeFrench).filter(value=>value.length>=4&&!/^(?:arret|station|gare)(?: \d+)?$/.test(value)));for(const alias of aliases)add(byName,alias,entry)}}return{byStation,byName,byCell}}
function planCustomInterchangesAtStop(stop,index){if(!index)return[];const record=customNetworkRecord(stop),lng=Number(record?.lng??stop?.lng),lat=Number(record?.lat??stop?.lat);if(!Number.isFinite(lng)||!Number.isFinite(lat))return[];const matched=new Map(),addEntries=(entries,limit=Infinity)=>{for(const entry of entries||[]){if(entry.line.id===undefined||matched.has(entry.line.id))continue;if(limit!==Infinity&&stationDistanceMeters([lng,lat],[entry.lng,entry.lat])>limit)continue;matched.set(entry.line.id,entry.line)}};for(const key of new Set([stop.stationKey,record?.key,stationClusterKeyForStop(stop)].filter(Boolean)))addEntries(index.byStation.get(String(key)));const cellX=Math.floor(lng*1000),cellY=Math.floor(lat*1000);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)addEntries(index.byCell.get((cellX+dx)+'|'+(cellY+dy)),40);const aliases=new Set([stop.name,...(stop.stationNames||[]),...(record?.names instanceof Map?[...record.names.keys()]:[])].map(normalizeFrench).filter(value=>value.length>=4&&!/^(?:arret|station|gare)(?: \d+)?$/.test(value)));for(const alias of aliases)addEntries(index.byName.get(alias),350);return[...matched.values()]}
function planStationTransferLines(stop,cache,customIndex){const network=customStopNetworkLines(stop),directLines=new Set(network.lines.filter(name=>lineMeta[name])),record=network.record,names=new Set([...(record?.names instanceof Map?[...record.names.keys()]:[]),...(Array.isArray(stop?.stationNames)?stop.stationNames:[]),String(stop?.name||'')].filter(name=>name&&planStationNameTokens(name).length)),lng=Number(record?.lng??stop?.lng),lat=Number(record?.lat??stop?.lat),cacheKey=(record?.key||String(stop?.stationKey||''))+'|'+normalizeFrench(stop?.name||'')+'|'+stationCoordKey(lng,lat);if(cache?.has(cacheKey))return cache.get(cacheKey);if(names.size&&Number.isFinite(lng)&&Number.isFinite(lat))for(const candidate of nearbyStationRecords(lng,lat,2300)){const distance=stationDistanceMeters([lng,lat],[candidate.lng,candidate.lat]);if(distance>2200)continue;const candidateNames=candidate.normalizedNames||[...candidate.names.keys()];if(planStationNamesMatch([...names],candidateNames,distance))for(const name of candidate.lines)if(lineMeta[name])directLines.add(name)}for(const custom of planCustomInterchangesAtStop(stop,customIndex))if(custom.title)directLines.add(custom.title);const result=[...directLines].sort(planTransferOrder);if(cache)cache.set(cacheKey,result);return result}
function buildSchematicPlan(line){
  const stops=customPlanStops(line);if(stops.length<2)return'';
  const transferCache=new Map(),customIndex=planCustomInterchangeIndex(line.id),transfersByStop=stops.map(stop=>planStationTransferLines(stop,transferCache,customIndex)),ICON_SIZE=24,BADGES_PER_ROW=4,BADGE_GAP=4,BADGE_ROW_STEP=29;
  const itemsByStop=transfersByStop.map(names=>names.map(name=>{const custom=lineMeta[name]?null:userLines.find(candidate=>candidate.title===name);return{name,label:planTransferText(name),mode:planTransferMode(name),src:lineLogo(name)||(custom&&(custom.logo||refreshCustomLineLogo(custom))),color:lineMeta[name]?.color||custom?.color||'#667487'}}));
  const rowsByStop=itemsByStop.map(items=>{const groups=new Map();for(const item of items){const mode=item.mode||'Autres lignes';if(!groups.has(mode))groups.set(mode,[]);groups.get(mode).push(item)}const rows=[];for(const [mode,group] of groups){for(let i=0;i<group.length;i+=BADGES_PER_ROW)rows.push({mode,prefix:PLAN_MODE_LOGOS[mode]||'',items:group.slice(i,i+BADGES_PER_ROW)})}return rows});
  const itemWidth=item=>item.src?ICON_SIZE:Math.max(34,item.label.length*5.6+12),rowWidth=items=>items.reduce((sum,item)=>sum+itemWidth(item),0)+Math.max(0,items.length-1)*BADGE_GAP;
  const fullRowWidth=row=>rowWidth(row.items)+(row.prefix?ICON_SIZE+BADGE_GAP:0);
  const stationLabelLines=name=>{
    const words=String(name||'').trim().split(/\s+/).filter(Boolean),lines=[];let current=[];
    for(const word of words){const candidate=[...current,word].join(' ');if(current.length===2||(current.length&&candidate.length>36)){lines.push(current.join(' '));current=[]}current.push(word)}
    if(current.length)lines.push(current.join(' '));
    return lines.flatMap(line=>{
      if(line.length<=36)return[line];
      const chunks=[];let chunk='';
      for(const piece of line.match(/[^-]+-?/g)||[line]){
        if(piece.length>36){if(chunk){chunks.push(chunk);chunk=''}for(let i=0;i<piece.length;i+=36)chunks.push(piece.slice(i,i+36))}
        else{if(chunk&&chunk.length+piece.length>36){chunks.push(chunk);chunk=''}chunk+=piece}
      }
      if(chunk)chunks.push(chunk);return chunks;
    });
  };
  const nameOf=(stop,index)=>String(stop.name||('Arrêt '+(index+1))),fontOf=name=>name.length>32?10:name.length>23?11:12,nameExtent=name=>name.length*fontOf(name)*.52*Math.cos(35*Math.PI/180),stationTextWidth=name=>Math.max(...stationLabelLines(name).map(value=>value.length*fontOf(value)*.52));
  const slotNeeds=stops.map((stop,index)=>{const name=nameOf(stop,index),rows=rowsByStop[index],logosWidth=Math.max(0,...rows.map(fullRowWidth)),isTerminus=index===0||index===stops.length-1,stationLabel=isTerminus?0:stationTextWidth(name)+28;return Math.max(116,logosWidth+20,stationLabel)});
  const gaps=slotNeeds.slice(0,-1).map((need,index)=>Math.max(need,slotNeeds[index+1])),firstName=nameOf(stops[0],0),lastName=nameOf(stops[stops.length-1],stops.length-1),firstRows=rowsByStop[0],lastRows=rowsByStop[rowsByStop.length-1],leftMargin=Math.max(112,stationTextWidth(firstName)+24,...firstRows.map(fullRowWidth).map(value=>value/2+24)),rightMargin=Math.max(112,stationTextWidth(lastName)+24,...lastRows.map(fullRowWidth).map(value=>value/2+24)),rawWidth=leftMargin+rightMargin+gaps.reduce((sum,gap)=>sum+gap,0),width=Math.max(1260,rawWidth),offset=(width-rawWidth)/2,xs=[leftMargin+offset];for(const gap of gaps)xs.push(xs[xs.length-1]+gap);
  const maxNameExtent=Math.max(...stops.flatMap((stop,index)=>stationLabelLines(nameOf(stop,index)).map(name=>nameExtent(name)*Math.tan(35*Math.PI/180)+fontOf(name)))),routeY=Math.max(290,220+maxNameExtent);
  const transferCount=transfersByStop.filter(items=>items.length).length,maxRows=Math.max(0,...rowsByStop.map(rows=>rows.length)),badgeStartY=routeY+36,badgeBottom=badgeStartY+(maxRows?((maxRows-1)*BADGE_ROW_STEP+ICON_SIZE):0),height=badgeBottom+42;
  const color=/^#[0-9a-f]{6}$/i.test(line.color)?line.color:'#314f88',esc=escapeSvgText,logo=line.logo||refreshCustomLineLogo(line),title=String(line.title||'Ligne personnalisée'),planMode=customLineMode(line),planModeLogo=PLAN_MODE_LOGOS[planMode]||PLAN_MODE_LOGOS.Metro;
  let svg='<svg class="plan-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" width="'+width+'" height="'+height+'" role="img" aria-labelledby="planSvgTitle planSvgDesc"><title id="planSvgTitle">'+esc(title)+'</title><desc id="planSvgDesc">Plan schématique de '+esc(title)+' reliant '+esc(firstName)+' à '+esc(lastName)+', avec '+stops.length+' stations et '+transferCount+' stations de correspondance.</desc><rect width="100%" height="100%" fill="#fff"/>';
  svg+='<rect x="0" y="0" width="112" height="9" fill="#26323d"/><image href="'+esc(planModeLogo)+'" x="8" y="25" width="46" height="46" preserveAspectRatio="xMidYMid meet" aria-label="'+esc(planMode)+'"/><image href="'+esc(logo)+'" x="60" y="25" width="46" height="46" preserveAspectRatio="xMidYMid meet" aria-label="Ligne '+esc(title)+'"/>';
  svg+='<polyline points="'+xs.map(x=>x+','+routeY).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>';
  for(let i=0;i<stops.length;i++){
    const stop=stops[i],x=xs[i],y=routeY,name=nameOf(stop,i),transfers=transfersByStop[i],isTerminus=i===0||i===stops.length-1,r=isTerminus?9:6.5,labelY=y-18,rows=rowsByStop[i],rowCount=rows.length;
    svg+='<line x1="'+x+'" y1="'+(y-r-2)+'" x2="'+x+'" y2="'+(labelY+2)+'" stroke="#9ca8b4" stroke-width="1"/>';
    svg+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#fff" stroke="#26323d" stroke-width="2"/>';

    if(i===0||i===stops.length-1)svg+='<circle cx="'+x+'" cy="'+y+'" r="2.5" fill="'+color+'"/>';
    {const lines=stationLabelLines(name),anchor=i===0?'end':'start',lineStep=Math.max(...lines.map(fontOf))*1.15;for(let lineIndex=0;lineIndex<lines.length;lineIndex++){const label=lines[lineIndex],baseline=labelY-(lines.length-1-lineIndex)*lineStep;svg+='<text x="'+x+'" y="'+baseline+'" transform="rotate(-35 '+x+' '+baseline+')" text-anchor="'+anchor+'" font-family="Arial,Helvetica,sans-serif" font-size="'+fontOf(label)+'" font-weight="'+(isTerminus?'800':'600')+'" fill="#26323d" style="paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round">'+esc(label)+'</text>'}}
    if(transfers.length){svg+='<line x1="'+x+'" y1="'+(y+9)+'" x2="'+x+'" y2="'+(badgeStartY-4)+'" stroke="#9ca8b4" stroke-width="1.1"/>';for(let rowIndex=0;rowIndex<rowCount;rowIndex++){const row=rows[rowIndex];let cursor=x-ICON_SIZE/2,badgeY=badgeStartY+rowIndex*BADGE_ROW_STEP;if(row.prefix){svg+='<image href="'+esc(row.prefix)+'" x="'+cursor+'" y="'+badgeY+'" width="'+ICON_SIZE+'" height="'+ICON_SIZE+'" preserveAspectRatio="xMidYMid meet" aria-label="Mode '+esc(row.mode)+'"/>';cursor+=ICON_SIZE+BADGE_GAP}for(const item of row.items){const w=itemWidth(item);if(item.src)svg+='<image href="'+esc(item.src)+'" x="'+cursor+'" y="'+badgeY+'" width="'+ICON_SIZE+'" height="'+ICON_SIZE+'" preserveAspectRatio="xMidYMid meet" aria-label="Correspondance '+esc(item.name)+' à '+esc(name)+'"/>';else svg+='<rect x="'+cursor+'" y="'+(badgeY+3)+'" width="'+w+'" height="18" rx="5" fill="'+item.color+'"/><text x="'+(cursor+w/2)+'" y="'+(badgeY+16)+'" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="8" font-weight="800" fill="'+badgeTextColor(item.color)+'">'+esc(item.label)+'</text>';cursor+=w+BADGE_GAP}}}
  }
  svg+='</svg>';return svg
}
const planModal=document.getElementById('planModal'),planPreview=document.getElementById('planPreview'),planSubtitle=document.getElementById('planModalSubtitle');let currentPlanSvg='',currentPlanLine=null;function openSchematicPlan(){const line=activeLine();if(!line||line.stops.length<2){setStatus('Ajoute au moins deux arrêts avant de générer le plan.',true);return}currentPlanLine=line;currentPlanSvg=buildSchematicPlan(line);planPreview.innerHTML=currentPlanSvg;planSubtitle.textContent=line.title+' · '+line.stops.length+' arrêts';planModal.hidden=false}function closeSchematicPlan(){planModal.hidden=true;planPreview.replaceChildren();currentPlanSvg='';currentPlanLine=null}document.getElementById('planButton').addEventListener('click',openSchematicPlan);document.getElementById('planClose').addEventListener('click',closeSchematicPlan);planModal.addEventListener('click',event=>{if(event.target===planModal)closeSchematicPlan()});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!planModal.hidden)closeSchematicPlan()});function planFileName(title){return String(title||'ligne-personnalisee').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()||'ligne-personnalisee'}
const planLogoDataCache=new Map();function planBlobDataUrl(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error||new Error('Image de logo illisible'));reader.readAsDataURL(blob)})}
async function inlinePlanLogoImages(svgText){const doc=new DOMParser().parseFromString(svgText,'image/svg+xml'),root=doc.documentElement;if(root.querySelector('parsererror'))throw new Error('Plan SVG invalide');const images=[...root.querySelectorAll('image')];await Promise.all(images.map(async image=>{const href=image.getAttribute('href')||image.getAttribute('xlink:href')||'';if(!href||href.startsWith('data:'))return;let pending=planLogoDataCache.get(href);if(!pending){pending=fetch(new URL(href,document.baseURI)).then(response=>{if(!response.ok)throw new Error('Logo introuvable ('+response.status+')');return response.blob()}).then(planBlobDataUrl);planLogoDataCache.set(href,pending);pending.catch(()=>planLogoDataCache.delete(href))}image.setAttribute('href',await pending)}));return new XMLSerializer().serializeToString(root)}
function pdfNum(value){return Number(value||0).toFixed(3).replace(/\.?0+$/,'')}
async function buildPlanPdf(svgText){
  const doc=new DOMParser().parseFromString(svgText,'image/svg+xml'),root=doc.documentElement;if(root.querySelector('parsererror'))throw new Error('Plan SVG invalide');
  const view=String(root.getAttribute('viewBox')||'0 0 1120 620').trim().split(/\s+/).map(Number),svgW=view[2]||1120,svgH=view[3]||620;if(!(svgW>0&&svgH>0))throw new Error('Dimensions du plan invalides');
  const sourceUrl=URL.createObjectURL(new Blob([svgText],{type:'image/svg+xml;charset=utf-8'})),image=new Image();image.decoding='async';image.src=sourceUrl;
  try{await image.decode()}catch{URL.revokeObjectURL(sourceUrl);throw new Error('Le plan ne peut pas être préparé pour le PDF')}URL.revokeObjectURL(sourceUrl);
  const renderScale=Math.min(3,16000/svgW,16000/svgH,Math.sqrt(24000000/(svgW*svgH))),pixelW=Math.max(1,Math.round(svgW*renderScale)),pixelH=Math.max(1,Math.round(svgH*renderScale)),canvas=document.createElement('canvas');canvas.width=pixelW;canvas.height=pixelH;
  const context=canvas.getContext('2d',{alpha:false});if(!context)throw new Error('Le rendu PDF ne peut pas être initialisé');context.fillStyle='#fff';context.fillRect(0,0,pixelW,pixelH);context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';context.drawImage(image,0,0,pixelW,pixelH);
  const jpeg=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Conversion du plan en image impossible')),'image/jpeg',.98)),bytes=new Uint8Array(await jpeg.arrayBuffer());let imageHex='';for(const byte of bytes)imageHex+=byte.toString(16).padStart(2,'0');imageHex+='>';
  const pageW=svgW*.75,pageH=svgH*.75,contentStream='q '+pdfNum(pageW)+' 0 0 '+pdfNum(pageH)+' 0 0 cm /Im1 Do Q\n',objects=[];objects[1]='<< /Type /Catalog /Pages 2 0 R >>';objects[2]='<< /Type /Pages /Kids [3 0 R] /Count 1 >>';objects[3]='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pdfNum(pageW)+' '+pdfNum(pageH)+'] /Resources << /XObject << /Im1 5 0 R >> >> /Contents 4 0 R >>';objects[4]='<< /Length '+contentStream.length+' >>\nstream\n'+contentStream+'endstream';objects[5]='<< /Type /XObject /Subtype /Image /Width '+pixelW+' /Height '+pixelH+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length '+imageHex.length+' >>\nstream\n'+imageHex+'\nendstream';
  let pdf='%PDF-1.4\n',offsets=[0];for(let i=1;i<objects.length;i++){offsets[i]=pdf.length;pdf+=i+' 0 obj\n'+objects[i]+'\nendobj\n'}const xref=pdf.length;pdf+='xref\n0 '+objects.length+'\n0000000000 65535 f \n';for(let i=1;i<objects.length;i++)pdf+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';pdf+='trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';return Uint8Array.from(pdf,character=>character.charCodeAt(0)&255)
}
function setDrawing(value){drawing=value;if(!value)activeBranchId=null;const line=activeLine();drawButton.textContent=drawing?'Terminer le tracé':(line?.stops.length?'Reprendre le tracé':'Commencer le tracé');drawButton.classList.toggle('primary',drawing);document.getElementById('drawingNote').classList.toggle('visible',drawing);document.getElementById('map').style.cursor=drawing?'crosshair':'';setStatus(drawing?'Clique sur la carte ; à moins de 24 px d’une gare, l’arrêt s’y calera.':'Mode dessin arrêté.');}
map.on('click',e=>{if(!drawing)return;const line=activeLine();if(!line)return;const branch=activeBranchId?(line.branches||[]).find(b=>b.id===activeBranchId):null,targetStops=branch?branch.stops:line.stops;const typedName=stopNameInput.value.trim();let match=null;if(document.getElementById('snapToStations').checked){const clickPoint=map.latLngToContainerPoint(e.latlng);let nearestDistance=24;for(const station of connectableStations){const point=map.latLngToContainerPoint([station.lat,station.lng]),distance=clickPoint.distanceTo(point);if(distance<=nearestDistance){nearestDistance=distance;match=station}}}const stopName=typedName||(match?match.name:'Arrêt '+(targetStops.length+1)),lat=match?match.lat:e.latlng.lat,lng=match?match.lng:e.latlng.lng;targetStops.push({name:stopName,lat,lng,...(match?{stationKey:match.key,stationNames:match.names,stationLines:match.lines}:{})});stopNameInput.value='';persist();renderCustom();if(branch)renderStopList();setStatus((match?'Arrêt raccordé à « '+match.name+' » · '+match.lines.join(', '):('Arrêt « '+stopName+' » ajouté sur la carte.'))+(branch?' (embranchement)':''))});
drawButton.addEventListener('click',()=>setDrawing(!drawing));
titleInput.addEventListener('input',()=>{const l=activeLine();if(!l)return;l.title=titleInput.value||'Ligne hypothétique';refreshCustomLineLogo(l);persist();syncFields()});
colorInput.addEventListener('input',()=>{const l=activeLine();if(!l)return;l.color=colorInput.value;refreshCustomLineLogo(l);persist();syncFields()});
const customModeColors={Metro:'#ec0016',RER:'#8b2c83',Transilien:'#4777b8',Tramway:'#008b78'};modeInput.addEventListener('change',()=>{const l=activeLine();if(!l)return;const previousMode=customLineMode(l),previousTitle=l.title;l.mode=modeInput.value;l.color=customModeColors[l.mode]||'#314f88';colorInput.value=l.color;if(/^(?:M\d+[A-Z]?|RER\s+[A-Z0-9]+|TRAIN\s+[A-Z0-9]+|T\d+[A-Z]?)$/i.test(previousTitle)||previousTitle==='Ma ligne hypothétique')titleInput.value=l.title=customLineDefaultTitle(l.mode,userLines.filter(line=>line.id!==l.id&&customLineMode(line)===l.mode).length+1);refreshCustomLineLogo(l);persist();syncFields()});
document.querySelectorAll('#customModePicker [data-mode]').forEach(button=>button.addEventListener('click',()=>{modeInput.value=button.dataset.mode;modeInput.dispatchEvent(new Event('change',{bubbles:true}))}));
document.getElementById('newLineButton').addEventListener('click',()=>{setDrawing(false);const title=titleInput.value||'Ligne hypothétique';let mode=modeInput.value;if(/^(?:RER)\b/i.test(title))mode='RER';else if(/^(?:TRAIN|TRANSILIEN)\b/i.test(title))mode='Transilien';else if(/^(?:TRAM(?:WAY)?|T)\s*\d/i.test(title))mode='Tramway';const ordinal=userLines.filter(line=>{const l={...line,mode,title};return customLineMode(l)===mode;}).length+1;const l={id:makeId(),title,color:colorInput.value,mode,stops:[]};refreshCustomLineLogo(l);userLines.push(l);activeId=l.id;stopNameInput.value='';syncFields();persist()});

document.getElementById('savedLines').addEventListener('change',e=>{setDrawing(false);activeId=e.target.value;stopNameInput.value='';syncFields()});
document.getElementById('undoButton').addEventListener('click',()=>{const l=activeLine(),branch=activeBranchId&&l?(l.branches||[]).find(b=>b.id===activeBranchId):null,target=branch?branch.stops:l?.stops;if(!target?.length)return;target.pop();persist();renderCustom();renderStopList()});
document.getElementById('deleteLineButton').addEventListener('click',()=>{const l=activeLine();if(!l)return;if(!confirm(`Supprimer « ${l.title} » et ses arrêts ?`))return;userLines=userLines.filter(x=>x.id!==activeId);if(!userLines.length){const fallback={id:makeId(),title:'M19',color:'#ec0016',mode:'Metro',stops:[]};refreshCustomLineLogo(fallback);userLines.push(fallback)}activeId=userLines[0].id;setDrawing(false);syncFields();persist()});
document.getElementById('exportButton').addEventListener('click',()=>{const features=userLines.filter(l=>l.stops.length>1).map(l=>({type:'Feature',properties:{name:l.title,color:l.color,mode:customLineMode(l),stopNames:l.stops.map(s=>s.name),connections:l.stops.map(s=>s.stationKey?{key:s.stationKey,names:s.stationNames||[],lines:s.stationLines||[]}:null),tariffZones:l.stops.map(s=>s.tariffZone??s.fareZone??s.zone_id??s.zone??null)},geometry:{type:'LineString',coordinates:l.stops.map(s=>[s.lng,s.lat])}}));if(!features.length){setStatus('Ajoute au moins deux arrêts avant l’export.',true);return}const blob=new Blob([JSON.stringify({type:'FeatureCollection',features},null,2)],{type:'application/geo+json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='mes-lignes-hypothetiques.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);setStatus('Fichier GeoJSON exporté.')});
document.getElementById('traceDownloadButton').addEventListener('click',()=>{const line=activeLine();if(!line||line.stops.length<2){setStatus('Ajoute au moins deux arrêts avant de télécharger le tracé.',true);return}const lineFeature={type:'Feature',properties:{name:line.title,color:line.color,mode:customLineMode(line),kind:'tracé de ligne',stopCount:line.stops.length},geometry:{type:'LineString',coordinates:line.stops.map(stop=>[stop.lng,stop.lat])}},stationFeatures=line.stops.map((stop,index)=>({type:'Feature',properties:{name:stop.name,order:index+1,stationKey:stop.stationKey||null,stationNames:stop.stationNames||[],lines:stop.stationLines||[],tariffZone:stop.tariffZone??stop.fareZone??stop.zone_id??stop.zone??null},geometry:{type:'Point',coordinates:[stop.lng,stop.lat]}})),payload={type:'FeatureCollection',features:[lineFeature,...stationFeatures]};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/geo+json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=planFileName(line.title)+'-trace.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus('Tracé de la ligne téléchargé.')});

function traceMapLabelParts(value){const text=String(value||'').trim();if(text.length<=21)return[text];const target=text.length/2,breaks=[];for(let i=0;i<text.length;i++)if(/[\s\-–—]/.test(text[i]))breaks.push(i+1);let cut=breaks.length?breaks.reduce((best,pos)=>Math.abs(pos-target)<Math.abs(best-target)?pos:best):Math.ceil(target);const first=text.slice(0,cut).trim(),second=text.slice(cut).trim();return first&&second?[first,second]:[text]}
function traceMapGeometryPoints(geometry){const points=[];const walk=value=>{if(!Array.isArray(value))return;if(value.length>=2&&Number.isFinite(Number(value[0]))&&Number.isFinite(Number(value[1]))){points.push([Number(value[0]),Number(value[1])]);return}for(const child of value)walk(child)};walk(geometry?.coordinates);return points}
function traceMapPath(geometry,project,close=false){const paths=[],addLine=points=>{if(!Array.isArray(points)||points.length<2)return;const path=points.map((point,index)=>{const p=project(Number(point[0]),Number(point[1]));return(index?'L ':'M ')+p.x.toFixed(1)+' '+p.y.toFixed(1)}).join(' ')+(close?' Z':'');paths.push(path)};if(geometry?.type==='LineString')addLine(geometry.coordinates);else if(geometry?.type==='MultiLineString')for(const line of geometry.coordinates||[])addLine(line);else if(geometry?.type==='Polygon')for(const ring of geometry.coordinates||[])addLine(ring);else if(geometry?.type==='MultiPolygon')for(const polygon of geometry.coordinates||[])for(const ring of polygon||[])addLine(ring);return paths.join(' ')}
function traceMapSmoothPath(points){if(!Array.isArray(points)||points.length<2)return'';if(points.length===2)return'M '+points[0].x.toFixed(1)+' '+points[0].y.toFixed(1)+' L '+points[1].x.toFixed(1)+' '+points[1].y.toFixed(1);let d='M '+points[0].x.toFixed(1)+' '+points[0].y.toFixed(1),t=.18;for(let i=0;i<points.length-1;i++){const p0=points[i-1]||points[i],p1=points[i],p2=points[i+1],p3=points[i+2]||p2,c1={x:p1.x+(p2.x-p0.x)*t,y:p1.y+(p2.y-p0.y)*t},c2={x:p2.x-(p3.x-p1.x)*t,y:p2.y-(p3.y-p1.y)*t};d+=' C '+c1.x.toFixed(1)+' '+c1.y.toFixed(1)+' '+c2.x.toFixed(1)+' '+c2.y.toFixed(1)+' '+p2.x.toFixed(1)+' '+p2.y.toFixed(1)}return d}
function traceCanonicalLineKey(value,meta){const raw=String(value||'').trim();if(!raw||!meta)return null;if(meta[raw])return raw;const network=lineMeta[value];if(network){const code=customLineCode(value,network.mode)||(network.mode==='RER'?value.replace(/^RER\s*/i,'').toUpperCase():(network.mode==='Transilien'?value.replace(/^(?:TRAIN|TRANSILIEN)\s*/i,'').trim():network.mode==='Tramway'?value.replace(/^(?:TRAM(?:WAY)?)\s*/i,'').toUpperCase():''));if(code)return network.mode+' '+code.toUpperCase()}const simplify=value=>normalizeFrench(value).replace(/[^a-z0-9]/g,'');const target=simplify(raw);return Object.keys(meta).find(candidate=>{const key=simplify(candidate);return key===target||key.replace(/^metro/,'m')===target||key.replace(/^tram/,'t')===target||target.replace(/^m/,'metro')===key||target.replace(/^t/,'tram')===key})||null}
function traceStationTransferLines(stop,meta){const values=[];for(const name of stop?.stationLines||[])values.push(name);try{for(const name of customStopNetworkLines(stop).lines)values.push(name)}catch{}let lines=[...new Set(values.map(name=>traceCanonicalLineKey(name,meta)).filter(Boolean))];if(!lines.length){const lng=Number(stop?.lng),lat=Number(stop?.lat);if(Number.isFinite(lng)&&Number.isFinite(lat)){let nearest=null,bestDistance=Infinity;for(const record of stationClusterRecords){const distance=stationDistanceMeters([lng,lat],[record.lng,record.lat]);if(distance<=500&&distance<bestDistance){nearest=record;bestDistance=distance}}if(nearest)lines=[...new Set([...nearest.lines].map(name=>traceCanonicalLineKey(name,meta)).filter(Boolean))]}}return lines}function traceMapStationPlans(stops,routePoints,parts,meta,toBadge){meta=meta||{};toBadge=toBadge||((name)=>name);const plans=[],overlap=(a,b,pad=8)=>a.x<b.x+b.width+pad&&a.x+a.width+pad>b.x&&a.y<b.y+b.height+pad&&a.y+a.height+pad>b.y;for(let i=0;i<stops.length;i++){const name=String(stops[i].name||('Arrêt '+(i+1))),labelParts=parts(name),maxChars=Math.max(...labelParts.map(value=>value.length),1),width=Math.max(88,Math.min(280,maxChars*7.1+12)),height=labelParts.length*16,point=routePoints[i],isEndpoint=i===0||i===stops.length-1,transferLines=traceStationTransferLines(stops[i],meta),transferLabels=transferLines.map(name=>{try{return toBadge(name)}catch{return name}}),transferWidths=transferLines.map((name,index)=>traceLineLogoData(name)?20:Math.max(26,Math.min(58,String(transferLabels[index]||name).length*7+12))),transferCount=transferLabels.length,transferWidth=transferCount?transferWidths.reduce((sum,value)=>sum+value,0)+Math.max(0,transferCount-1)*4:0,transferGap=transferCount?4:0,groupWidth=width+transferGap+transferWidth,topChoices=[i%2===0,true,false].filter((value,index,array)=>array.indexOf(value)===index),sideChoices=transferCount?(point.x+groupWidth/2<=1776?['right','left']:['left','right']):['right'];let chosen=null;for(const top of topChoices){for(const side of sideChoices){const groupLeft=Math.max(24,Math.min(1776-groupWidth,point.x-groupWidth/2)),labelX=side==='right'?groupLeft:groupLeft+transferWidth+transferGap,badgeX=side==='right'?groupLeft+width+transferGap:groupLeft,labelTop=top?point.y-58-height:point.y+58,labelBox={x:labelX,y:labelTop,width,height},badgeY=labelTop+Math.max(0,(height-20)/2),badgeBox=transferCount?{x:badgeX,y:badgeY,width:transferWidth,height:20}:null;if(labelTop<122||labelTop+height>1016)continue;const conflict=plans.some(plan=>overlap(labelBox,plan.labelBox,12)||(badgeBox&&plan.badgeBox&&overlap(badgeBox,plan.badgeBox,8))||(badgeBox&&overlap(badgeBox,plan.labelBox,7))||(plan.badgeBox&&overlap(labelBox,plan.badgeBox,7)));if(!conflict){chosen={top,side,labelX,labelTop,labelBox,badgeY,badgeBox};break}}if(chosen)break}if(!chosen){const top=i%2===0,side=transferCount&&point.x+groupWidth/2>1776?'left':'right',groupLeft=Math.max(24,Math.min(1776-groupWidth,point.x-groupWidth/2)),labelX=side==='right'?groupLeft:groupLeft+transferWidth+transferGap,badgeX=side==='right'?groupLeft+width+transferGap:groupLeft,labelTop=Math.max(122,Math.min(1016-height,top?point.y-58-height:point.y+58)),labelBox={x:labelX,y:labelTop,width,height};chosen={top,side,labelX,labelTop,labelBox,badgeY:labelTop+Math.max(0,(height-20)/2),badgeBox:transferCount?{x:badgeX,y:labelTop+Math.max(0,(height-20)/2),width:transferWidth,height:20}:null}}plans.push({top:chosen.top,side:chosen.side,labelY:chosen.labelTop+15,labelX:chosen.labelX,labelBox:chosen.labelBox,badgeY:chosen.badgeY,badgeBox:chosen.badgeBox,leaderY:chosen.top?chosen.labelBox.y+chosen.labelBox.height+8:chosen.labelBox.y-8,width,height,isEndpoint,transferLines,transferLabels,transferWidths});}return plans}// Aperçu du tracé : fond cartographique raster, limites communales et vrais
// logos des lignes en correspondance. Tout est encodé en data URI pour que
// l'export PNG (SVG rendu dans un canvas) reste autonome et non teinté.
// Fond onyourmap © TomTom 2026 : tuiles raster assemblées pour l'aperçu.
const OYMAP_TILE_HOSTS=['t1','t2','t3','t4'];
function oymapTileUrl(z,x,y){if(tomtomKey)return 'https://api.tomtom.com/map/1/tile/basic/main/'+z+'/'+x+'/'+y+'.png?key='+encodeURIComponent(tomtomKey)+'&tileSize=256&language=fr-FR';
return 'https://'+OYMAP_TILE_HOSTS[Math.abs(x+y)%4]+'-ratp-prod3.onyourmap.com/oym3/map/tile/ratp/'+z+'/'+x+'/'+y+'?appKey=RATP3AAGRAGRGN022445245O1&Referer=http://www.ratp.fr'}
const traceTileCache=new Map(),traceRasterCache=new Map();
function traceViewForLine(line){const stops=customPlanStops(line);
if(stops.length<2)return null;
const linePoints=stops.map(stop=>[Number(stop.lng),Number(stop.lat)]);
for(const branchPath of customLineBranchPaths(line))for(const stop of branchPath.stops.slice(1))linePoints.push([Number(stop.lng),Number(stop.lat)]);
const minLng0=Math.min(...linePoints.map(p=>p[0])),maxLng0=Math.max(...linePoints.map(p=>p[0])),minLat0=Math.min(...linePoints.map(p=>p[1])),maxLat0=Math.max(...linePoints.map(p=>p[1])),spanLng=Math.max(.025,maxLng0-minLng0),spanLat=Math.max(.018,maxLat0-minLat0);
return{stops,linePoints,minLng:minLng0-spanLng*.16,maxLng:maxLng0+spanLng*.16,minLat:minLat0-spanLat*.18,maxLat:maxLat0+spanLat*.18}}
function traceViewKey(view){return[view.minLng,view.minLat,view.maxLng,view.maxLat].map(value=>Number(value).toFixed(3)).join('|')}
function loadOymapTile(z,x,y){const url=oymapTileUrl(z,x,y);
if(traceTileCache.has(url))return traceTileCache.get(url);
const promise=new Promise(resolve=>{const image=new Image();
image.crossOrigin='anonymous';
image.onload=()=>resolve(image);
image.onerror=()=>resolve(null);
image.src=url});
traceTileCache.set(url,promise);
return promise}
async function buildTraceRaster(view){const key=traceViewKey(view);
if(traceRasterCache.has(key))return traceRasterCache.get(key);
const ratio=(view.maxLat-view.minLat)/Math.max(1e-6,view.maxLng-view.minLng);
let width=1500,height=Math.max(300,Math.round(width*ratio));
if(height>1800){height=1800;
width=Math.max(240,Math.round(height/ratio))}
if(width>1800){width=1800}
const idealZoom=Math.log2((width*360)/(256*Math.max(1e-6,view.maxLng-view.minLng)));
let zoom=Math.max(10,Math.min(17,Math.round(idealZoom)));
const tileRange=z=>{const n=2**z,lon2x=lng=>Math.floor((lng+180)/360*n),lat2y=lat=>{const radian=lat*Math.PI/180;
return Math.floor((1-Math.log(Math.tan(radian)+1/Math.cos(radian))/Math.PI)/2*n)};
return{n,x1:Math.max(0,lon2x(view.minLng)),x2:Math.min(n-1,lon2x(view.maxLng)),y1:Math.max(0,lat2y(view.maxLat)),y2:Math.min(n-1,lat2y(view.minLat))}};
let range=tileRange(zoom);
while((range.x2-range.x1+1)*(range.y2-range.y1+1)>120&&zoom>10){zoom--;
range=tileRange(zoom)}const dark=document.body.classList.contains('dark-mode'),canvas=document.createElement('canvas');
canvas.width=width;
canvas.height=height;
const context=canvas.getContext('2d',{alpha:false});
context.fillStyle=dark?'#0b1220':'#f4f6f8';
context.fillRect(0,0,width,height);
const project=(lng,lat)=>({x:(lng-view.minLng)/(view.maxLng-view.minLng)*width,y:(view.maxLat-lat)/(view.maxLat-view.minLat)*height});
context.filter=dark?'saturate(.3) brightness(.66) contrast(1.05)':'saturate(.42) contrast(.9) brightness(1.06)';
const jobs=[];
for(let x=range.x1;x<=range.x2;x++)for(let y=range.y1;y<=range.y2;y++){const n=range.n,west=x/n*360-180,east=(x+1)/n*360-180,north=Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI,south=Math.atan(Math.sinh(Math.PI*(1-2*(y+1)/n)))*180/Math.PI,a=project(west,north),b=project(east,south);
jobs.push(loadOymapTile(zoom,x,y).then(image=>{if(image)context.drawImage(image,a.x,a.y,b.x-a.x+.6,b.y-a.y+.6)}))}
await Promise.all(jobs);
context.filter='none';
context.fillStyle=dark?'rgba(9,16,28,.40)':'rgba(246,248,250,.16)';
context.fillRect(0,0,width,height);
let blank=true;
try{const sample=context.getImageData(0,0,Math.min(width,140),Math.min(height,140)).data;
let sum=0,sumSquares=0,count=0;
for(let i=0;i<sample.length;i+=4*7){const value=(sample[i]+sample[i+1]+sample[i+2])/3;
sum+=value;
sumSquares+=value*value;
count++}const mean=sum/count;
blank=Math.sqrt(Math.max(0,sumSquares/count-mean*mean))<3}catch{blank=true}
if(blank){traceTileCache.clear();
traceRasterCache.set(key,'');
return ''}
let dataUrl='';
try{dataUrl=canvas.toDataURL('image/jpeg',.84)}catch{dataUrl=''}
const usable=dataUrl.length>20000?dataUrl:'';
traceTileCache.clear();
traceRasterCache.set(key,usable);
return usable}
function traceRasterDataUrl(view){return traceRasterCache.get(traceViewKey(view))||''}
const traceLogoDataCache=new Map();
function traceLineLogoData(name){return traceLogoDataCache.get(String(name||''))||''}
function traceLineLogoSource(name){const key=String(name||'');
if(!key)return'';
if(LINE_LOGOS[key])return LINE_LOGOS[key];
const custom=userLines.find(line=>line&&line.title===key);
if(custom){try{refreshCustomLineLogo(custom)}catch{}
if(custom.logo)return custom.logo}
return LINE_LOGOS_LC[key.toLowerCase()]||''}
async function preloadTraceLogos(names){for(const name of new Set(names.filter(Boolean))){if(traceLogoDataCache.has(name))continue;
const source=traceLineLogoSource(name);
if(!source){traceLogoDataCache.set(name,'');
continue}if(source.startsWith('data:')){traceLogoDataCache.set(name,source);
continue}try{const response=await fetch(source,{cache:'force-cache'});
if(!response.ok)throw new Error('logo '+name);
const blob=await response.blob(),dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();
reader.onload=()=>resolve(String(reader.result));
reader.onerror=reject;
reader.readAsDataURL(blob)});
traceLogoDataCache.set(name,dataUrl)}catch{traceLogoDataCache.set(name,'')}}}
function traceTransferLineNames(line){const names=[];
try{for(const stop of customPlanStops(line))for(const name of traceStationTransferLines(stop,lineMeta))names.push(name)}catch{}
return names}
function traceCommuneFeatures(){return communeGeometryFeatures||DATA.communes||[]}
async function prepareTraceAssets(line){try{await loadCommuneGeometry()}catch{}
const view=traceViewForLine(line);
await Promise.allSettled([view?buildTraceRaster(view):Promise.resolve(''),preloadTraceLogos([...traceTransferLineNames(line),String(line.title||'')])])}
function buildTraceMapSvg(line){const view=traceViewForLine(line);if(!view)return'';const stops=view.stops,linePoints=view.linePoints,minLng0=Math.min(...linePoints.map(p=>p[0])),maxLng0=Math.max(...linePoints.map(p=>p[0])),minLat0=Math.min(...linePoints.map(p=>p[1])),maxLat0=Math.max(...linePoints.map(p=>p[1])),spanLng=Math.max(.025,maxLng0-minLng0),spanLat=Math.max(.018,maxLat0-minLat0),minLng=view.minLng,maxLng=view.maxLng,minLat=view.minLat,maxLat=view.maxLat,W=1800,H=1060,marginX=75,marginTop=76,marginBottom=78,scale=Math.min((W-marginX*2)/(maxLng-minLng),(H-marginTop-marginBottom)/(maxLat-minLat)),innerW=(maxLng-minLng)*scale,innerH=(maxLat-minLat)*scale,offsetX=(W-innerW)/2,offsetY=marginTop+(H-marginTop-marginBottom-innerH)/2,dark=document.body.classList.contains('dark-mode'),bg=dark?'#0b1220':'#f4f6f8',boundary=dark?'#3b4a60':'#c5cdd7',label=dark?'#dbe7f4':'#405066',subtle=dark?'#93a4ba':'#718094',color=/^#[0-9a-f]{6}$/i.test(line.color)?line.color:'#314f88',esc=escapeHtml,project=(lng,lat)=>({x:offsetX+(lng-minLng)*scale,y:offsetY+(maxLat-lat)*scale}),inBox=point=>point[0]>=minLng&&point[0]<=maxLng&&point[1]>=minLat&&point[1]<=maxLat,featureInBox=feature=>traceMapGeometryPoints(feature.geometry).some(inBox),
  nearStops=(lng,lat)=>linePoints.reduce((best,p)=>Math.min(best,Math.hypot((p[0]-lng)*Math.cos(lat*Math.PI/180),(p[1]-lat))),Infinity),parts=traceMapLabelParts,routePoints=linePoints.map(point=>project(point[0],point[1])),routePath=traceMapSmoothPath(routePoints),stationPlans=traceMapStationPlans(stops,routePoints,parts,lineMeta,badgeText);
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-labelledby="traceMapTitle traceMapDesc"><title id="traceMapTitle">'+esc(line.title)+' · tracé cartographique</title><desc id="traceMapDesc">Tracé cartographique de '+esc(line.title)+' et ses '+stops.length+' stations.</desc><rect width="100%" height="100%" fill="'+bg+'"/>';  const raster=traceRasterDataUrl({minLng,minLat,maxLng,maxLat});
if(raster){const northWest=project(minLng,maxLat),southEast=project(maxLng,minLat);
svg+='<image x="'+northWest.x.toFixed(1)+'" y="'+northWest.y.toFixed(1)+'" width="'+(southEast.x-northWest.x).toFixed(1)+'" height="'+(southEast.y-northWest.y).toFixed(1)+'" href="'+raster+'" preserveAspectRatio="none"/>'}
  // Limites communales : aplat léger et contour net, lisibles sur le fond.
  const communeFill=dark?'#1c2c44':'#dbe4ef',communeStroke=dark?'#4b617d':'#a9b8ca';
  const communeTouchesView=feature=>{const points=traceMapGeometryPoints(feature.geometry);
let minLngF=Infinity,maxLngF=-Infinity,minLatF=Infinity,maxLatF=-Infinity;
for(const point of points){if(point[0]<minLngF)minLngF=point[0];
if(point[0]>maxLngF)maxLngF=point[0];
if(point[1]<minLatF)minLatF=point[1];
if(point[1]>maxLatF)maxLatF=point[1]}
return maxLngF>=minLng&&minLngF<=maxLng&&maxLatF>=minLat&&minLatF<=maxLat};
  for(const feature of traceCommuneFeatures()){if(!communeTouchesView(feature))continue;
const path=traceMapPath(feature.geometry,project,true);
if(path)svg+='<path d="'+path+'" fill="'+communeFill+'" fill-opacity="'+(dark?'.16':'.12')+'" stroke="'+communeStroke+'" stroke-width="1.1" stroke-opacity="'+(dark?'.75':'.85')+'" stroke-linejoin="round"/>'}

  const stopNameKeys=new Set(stops.map(stop=>normalizeFrench(stop.name||'')));
const cityCandidates=traceCommuneFeatures().map(feature=>{const c=feature.properties?.center;if(!c||!inBox(c))return null;const p=project(c[0],c[1]),routePx=Math.min(...routePoints.map(point=>Math.hypot(point.x-p.x,point.y-p.y)));return{ name:feature.properties.nom||'',lng:c[0],lat:c[1],distance:nearStops(c[0],c[1]),routePx}}).filter(city=>city&&city.name&&city.routePx>230&&!stopNameKeys.has(normalizeFrench(city.name))).sort((a,b)=>a.distance-b.distance).slice(0,12);const occupied=stationPlans.flatMap(plan=>[plan.labelBox,...(plan.badgeBox?[plan.badgeBox]:[])]).map(box=>({x:box.x,y:box.y,width:box.width,height:box.height}));for(const city of cityCandidates){const p=project(city.lng,city.lat),width=Math.max(58,city.name.length*7.5),box={x:p.x-width/2,y:p.y-9,width,height:18};if(occupied.some(q=>q.x<box.x+box.width+20&&q.x+q.width+20>box.x&&q.y<box.y+box.height+16&&q.y+q.height+16>box.y))continue;occupied.push(box);svg+='<text x="'+p.x.toFixed(1)+'" y="'+p.y.toFixed(1)+'" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="14" font-weight="600" fill="'+label+'" opacity=".78" style="paint-order:stroke;stroke:'+bg+';stroke-width:5px;stroke-linejoin:round">'+esc(city.name)+'</text>'}
  svg+='<path d="'+routePath+'" fill="none" stroke="'+bg+'" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/><path d="'+routePath+'" fill="none" stroke="'+color+'" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>';
  for(const branchPath of customLineBranchPaths(line)){const branchPoints=branchPath.stops.map(stop=>{const point=project(Number(stop.lng),Number(stop.lat));
return[point.x,point.y]}),branchRoute=traceMapSmoothPath(branchPoints.map(point=>({x:point[0],y:point[1]})));
if(!branchRoute)continue;
svg+='<path d="'+branchRoute+'" fill="none" stroke="'+bg+'" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/><path d="'+branchRoute+'" fill="none" stroke="'+color+'" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>';
for(const point of branchPoints.slice(1))svg+='<circle cx="'+point[0].toFixed(1)+'" cy="'+point[1].toFixed(1)+'" r="7" fill="'+bg+'" stroke="'+color+'" stroke-width="3"/>'}
  for(let i=0;i<stops.length;i++){const stop=stops[i],p=routePoints[i],plan=stationPlans[i],top=plan.top,partsForName=parts(stop.name||('Arrêt '+(i+1))),leaderY=plan.leaderY,labelY=plan.labelY,labelX=plan.labelX,labelCenter=labelX+plan.width/2;svg+='<line x1="'+p.x.toFixed(1)+'" y1="'+(p.y+(top?-10:10)).toFixed(1)+'" x2="'+p.x.toFixed(1)+'" y2="'+leaderY.toFixed(1)+'" stroke="'+subtle+'" stroke-width="1.4" opacity=".9"/><circle cx="'+p.x.toFixed(1)+'" cy="'+p.y.toFixed(1)+'" r="'+(plan.isEndpoint?10:7)+'" fill="'+bg+'" stroke="'+color+'" stroke-width="4"/><circle cx="'+p.x.toFixed(1)+'" cy="'+p.y.toFixed(1)+'" r="3" fill="'+color+'"/><text x="'+labelCenter.toFixed(1)+'" y="'+labelY.toFixed(1)+'" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="15" font-weight="'+(plan.isEndpoint?'800':'650')+'" fill="'+label+'" style="paint-order:stroke;stroke:'+bg+';stroke-width:6px;stroke-linejoin:round">'+partsForName.map((part,index)=>'<tspan x="'+labelCenter.toFixed(1)+'" dy="'+(index?'16':0)+'">'+esc(part)+'</tspan>').join('')+'</text>';const transferLines=plan.transferLines,transferLabels=plan.transferLabels,transferWidths=plan.transferWidths,transferGap=4,transferTotal=transferWidths.reduce((sum,width)=>sum+width,0)+Math.max(0,transferWidths.length-1)*transferGap;if(transferLabels.length){let cursor=plan.badgeBox?.x||Math.max(24,Math.min(1776-transferTotal,p.x-transferTotal/2));const badgeY=plan.badgeY;for(let j=0;j<transferLabels.length;j++){const transfer=transferLines[j],badgeColor=lineMeta[transfer]?.color||'#667487',width=transferWidths[j],logo=traceLineLogoData(transfer);if(logo){svg+='<image x="'+cursor.toFixed(1)+'" y="'+badgeY.toFixed(1)+'" width="20" height="20" href="'+logo+'" preserveAspectRatio="xMidYMid meet"/>'}else{svg+='<rect x="'+cursor.toFixed(1)+'" y="'+badgeY.toFixed(1)+'" width="'+width.toFixed(1)+'" height="20" rx="7" fill="'+badgeColor+'" stroke="'+bg+'" stroke-width="2"/><text x="'+(cursor+width/2).toFixed(1)+'" y="'+(badgeY+14).toFixed(1)+'" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="10" font-weight="800" fill="'+badgeTextColor(badgeColor)+'">'+esc(transferLabels[j])+'</text>'}cursor+=width+transferGap}}}
  let titleLogo=traceLineLogoData(String(line.title||''));
if(!titleLogo)try{const titleMode=customLineMode(line),titleCode=customLineCode(line.title||'',titleMode),badgeSvg=customLineLogoSvgFallbackForMode(titleMode,titleCode,color,badgeTextColor(color));
if(badgeSvg)titleLogo='data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(badgeSvg)}catch{}
const titleWidth=Math.max(94,Math.min(320,String(line.title||'').length*10+38+(titleLogo?46:0)));svg+='<rect x="38" y="30" width="'+titleWidth+'" height="48" rx="14" fill="'+color+'"/>';
if(titleLogo)svg+='<image x="48" y="37" width="34" height="34" href="'+titleLogo+'" preserveAspectRatio="xMidYMid meet"/><text x="92" y="61" text-anchor="start" font-family="Arial,Helvetica,sans-serif" font-size="21" font-weight="800" fill="'+badgeTextColor(color)+'">'+esc(line.title)+'</text>';
else svg+='<text x="'+(38+titleWidth/2)+'" y="61" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="21" font-weight="800" fill="'+badgeTextColor(color)+'">'+esc(line.title)+'</text>';
svg+='<text x="38" y="105" font-family="Arial,Helvetica,sans-serif" font-size="14" fill="'+label+'">Tracé cartographique · '+stops.length+' stations</text><text x="'+(W-38)+'" y="44" text-anchor="end" font-family="Arial,Helvetica,sans-serif" font-size="13" fill="'+subtle+'">Île-de-France · tracé personnalisé</text><line x1="38" y1="'+(H-38)+'" x2="'+(W-38)+'" y2="'+(H-38)+'" stroke="'+subtle+'" stroke-width="1" opacity=".45"/></svg>';return svg}async function downloadTraceImage(){const line=currentTraceLine||activeLine();
if(!line||line.stops.length<2){setStatus('Ajoute au moins deux arrêts avant de télécharger l’image.',true);
return}await prepareTraceAssets(line);
const svg=buildTraceMapSvg(line),svgUrl=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'})),image=new Image();image.onload=()=>{const canvas=document.createElement('canvas');canvas.width=1800;canvas.height=1060;const context=canvas.getContext('2d');context.drawImage(image,0,0);URL.revokeObjectURL(svgUrl);canvas.toBlob(blob=>{if(!blob){setStatus('Le navigateur ne peut pas créer cette image.',true);return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=planFileName(line.title)+'-trace.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus('Image du tracé téléchargée.')},'image/png')};image.onerror=()=>{URL.revokeObjectURL(svgUrl);setStatus('Impossible de générer l’image du tracé.',true)};image.src=svgUrl}
const tracePreviewModal=document.getElementById('tracePreviewModal'),tracePreviewContent=document.getElementById('tracePreviewContent'),tracePreviewSubtitle=document.getElementById('tracePreviewSubtitle');let currentTraceSvg='',currentTraceLine=null;async function openTracePreview(){const line=activeLine();
if(!line||line.stops.length<2){setStatus('Ajoute au moins deux arrêts avant de prévisualiser le tracé.',true);
return}currentTraceLine=line;
tracePreviewContent.textContent='Préparation du fond de carte et des logos…';
tracePreviewSubtitle.textContent=line.title+' · '+line.stops.length+' stations';
tracePreviewModal.hidden=false;
await prepareTraceAssets(line);
if(currentTraceLine!==line)return;
currentTraceSvg=buildTraceMapSvg(line);
tracePreviewContent.innerHTML=currentTraceSvg}function closeTracePreview(){tracePreviewModal.hidden=true;tracePreviewContent.replaceChildren();currentTraceSvg='';currentTraceLine=null}document.getElementById('traceImageButton').addEventListener('click',openTracePreview);document.getElementById('tracePreviewDownload').addEventListener('click',downloadTraceImage);document.getElementById('tracePreviewClose').addEventListener('click',closeTracePreview);document.getElementById('tracePreviewCancel').addEventListener('click',closeTracePreview);tracePreviewModal.addEventListener('click',event=>{if(event.target===tracePreviewModal)closeTracePreview()});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!tracePreviewModal.hidden)closeTracePreview()});
document.getElementById('importFile').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());const features=data.type==='FeatureCollection'?data.features:[data];let imported=0;for(const f of features){if(f.geometry?.type!=='LineString'||!Array.isArray(f.geometry.coordinates)||f.geometry.coordinates.length<2)continue;const coordinates=f.geometry.coordinates.slice(0,MAX_CUSTOM_STOPS).filter(c=>Array.isArray(c)&&Number.isFinite(Number(c[0]))&&Number.isFinite(Number(c[1]))&&Number(c[0])>=-180&&Number(c[0])<=180&&Number(c[1])>=-90&&Number(c[1])<=90);if(coordinates.length<2)continue;const names=f.properties?.stopNames||[],connections=f.properties?.connections||[],zones=f.properties?.tariffZones||f.properties?.fareZones||[];const importedLine={id:makeId(),title:String(f.properties?.name||f.properties?.title||file.name.replace(/\.geojson$|\.json$/i,'')),color:/^#[0-9a-f]{6}$/i.test(f.properties?.color)?f.properties.color:'#314f88',mode:['Metro','RER','Transilien','Tramway'].includes(f.properties?.mode)?f.properties.mode:'Metro',stops:coordinates.map((c,i)=>{const connection=connections[i],zone=zones[i];return{name:String(names[i]||`Arrêt ${i+1}`),lat:+c[1],lng:+c[0],...(zone!=null?{tariffZone:zone}:{}),...(connection?.key?{stationKey:String(connection.key),stationNames:Array.isArray(connection.names)?connection.names:[],stationLines:Array.isArray(connection.lines)?connection.lines:[]}:{})}})};refreshCustomLineLogo(importedLine);userLines.push(importedLine);imported++}if(!imported)throw new Error('Aucune ligne LineString trouvée.');activeId=userLines[userLines.length-1].id;setDrawing(false);syncFields();persist();setStatus(`${imported} ligne(s) importée(s).`)}catch(err){setStatus('Import impossible : '+err.message,true)}finally{e.target.value=''}});
document.getElementById('panelButton').addEventListener('click',()=>document.getElementById('sidebar').classList.toggle('open'));
map.on('click',()=>{if(window.innerWidth<=760)document.getElementById('sidebar').classList.remove('open')});
const view3dOverlay=document.getElementById('view3dOverlay'),view3dLaunch=document.getElementById('view3dLaunch'),view3dExit=document.getElementById('view3dExit'),view3dLoading=document.getElementById('view3dLoading');
const view3dStationSelect=document.getElementById('view3dStationSelect'),view3dStationTitle=document.getElementById('view3dStationTitle'),view3dStationStatus=document.getElementById('view3dStationStatus'),view3dTilt=document.getElementById('view3dTilt'),view3dTiltValue=document.getElementById('view3dTiltValue');
view3dLaunch.hidden=!window.maplibregl?.Map;
const view3dStationDefinitions=[
 {label:'Gare du Nord',aliases:['Gare du Nord','Paris Gare du Nord']},
 {label:'Gare de Lyon',aliases:['Gare de Lyon','Paris Gare de Lyon']},
 {label:'Gare de l’Est',aliases:['Gare de l’Est','Gare de l Est']},
 {label:'Saint-Lazare',aliases:['Gare Saint-Lazare','Saint-Lazare']},
 {label:'Montparnasse',aliases:['Gare Montparnasse','Montparnasse']},
 {label:'Austerlitz',aliases:['Gare d’Austerlitz','Gare d Austerlitz','Austerlitz']},
 {label:'Châtelet–Les Halles',aliases:['Châtelet–Les Halles','Chatelet Les Halles']},
 {label:'La Défense',aliases:['La Défense','La Defense']},
 {label:'Marne-la-Vallée–Chessy',aliases:['Marne-la-Vallée-Chessy','Marne la Vallée Chessy']},
 {label:'Aéroport CDG 2 TGV',aliases:['Aéroport Charles De Gaulle 2-TGV','Aéroport CDG 2 TGV']},
 {label:'Versailles-Chantiers',aliases:['Versailles-Chantiers','Versailles Chantiers']},
 {label:'Massy-Palaiseau',aliases:['Massy-Palaiseau','Massy Palaiseau']}
];
function view3dStationMatches(record,aliases){const names=[...record.names.keys()].map(normalizeFrench);return aliases.some(alias=>{const key=normalizeFrench(alias);return names.some(name=>name===key||name.endsWith(' '+key)||key.endsWith(' '+name))})}
const view3dMajorStations=view3dStationDefinitions.map(definition=>{const record=stationClusterRecords.find(candidate=>view3dStationMatches(candidate,definition.aliases));if(!record)return null;return{id:normalizeFrench(definition.label).replace(/[^a-z0-9]+/g,'-'),label:definition.label,lng:record.anchor?.[0]??record.lng,lat:record.anchor?.[1]??record.lat}}).filter(Boolean);
if(!view3dMajorStations.some(station=>station.id==='gare-du-nord'))view3dMajorStations.unshift({id:'gare-du-nord',label:'Gare du Nord',lng:2.356831,lat:48.8806675});
let view3dSelectedStation=view3dMajorStations[0];
function view3dStationCollection(station){return{type:'FeatureCollection',features:station?[{type:'Feature',properties:{name:station.label},geometry:{type:'Point',coordinates:[station.lng,station.lat]}}]:[]}}
for(const station of view3dMajorStations){const option=document.createElement('option');option.value=station.id;option.textContent=station.label;view3dStationSelect.appendChild(option)}
function view3dLineFilter(names){return['match',['get','line'],...names.flatMap(name=>[name,true]),false]}function view3dLineColorExpression(){return['match',['get','line'],...lineNames.flatMap(name=>[name,lineMeta[name].color]),'#65758b']}
function syncImmersiveLineVisibility(){if(!immersiveMap||!immersiveMap.isStyleLoaded())return;const visible=lineNames.filter(name=>routeLayers[name]&&map.hasLayer(routeLayers[name])),active=visible.filter(name=>!lineMeta[name].planned),planned=visible.filter(name=>lineMeta[name].planned);if(immersiveMap.getLayer('tl-network-casing'))immersiveMap.setFilter('tl-network-casing',view3dLineFilter(visible));if(immersiveMap.getLayer('tl-network-active'))immersiveMap.setFilter('tl-network-active',view3dLineFilter(active));if(immersiveMap.getLayer('tl-network-planned'))immersiveMap.setFilter('tl-network-planned',view3dLineFilter(planned))}
function view3dSetSelectedStation(station,moveCamera=false){if(!station)return;view3dSelectedStation=station;view3dStationSelect.value=station.id;view3dStationTitle.textContent='Autour de '+station.label;view3dStationStatus.textContent='Repérage des bâtiments autour de '+station.label+'…';immersiveMap?.getSource('tl-selected-station')?.setData(view3dStationCollection(station));immersiveMap?.getSource('tl-major-station-buildings')?.setData({type:'FeatureCollection',features:[]});if(moveCamera&&immersiveMap){immersiveMap.easeTo({center:[station.lng,station.lat],zoom:16.2,duration:850});immersiveMap.once('moveend',()=>immersiveMap?.once('idle',refreshView3dStationBuildings))}}
function view3dFootprintCenter(feature){const points=[];function collect(value){if(!Array.isArray(value))return;if(typeof value[0]==='number'&&typeof value[1]==='number'){points.push(value);return}for(const child of value)collect(child)}collect(feature.geometry?.coordinates);if(!points.length)return null;const xs=points.map(point=>point[0]),ys=points.map(point=>point[1]),west=Math.min(...xs),east=Math.max(...xs),south=Math.min(...ys),north=Math.max(...ys),latitude=(south+north)/2,area=(east-west)*111320*Math.cos(latitude*Math.PI/180)*(north-south)*111320;return{center:[(west+east)/2,latitude],area}}
function refreshView3dStationBuildings(){if(!immersiveMap||!immersiveMap.isStyleLoaded()||!view3dSelectedStation)return;const source=immersiveMap.getSource('tl-major-station-buildings');if(!source)return;const candidates=new Map();try{for(const feature of immersiveMap.querySourceFeatures('openmaptiles',{sourceLayer:'building'})){const height=Number(feature.properties?.render_height);if(!feature.geometry||!Number.isFinite(height)||height<=2)continue;const footprint=view3dFootprintCenter(feature);if(!footprint||footprint.area<35)continue;const distance=stationDistanceMeters([view3dSelectedStation.lng,view3dSelectedStation.lat],footprint.center);if(distance>260)continue;const key=feature.id!=null?'osm-'+feature.id:[footprint.center[0].toFixed(5),footprint.center[1].toFixed(5),height].join('|');if(candidates.has(key))continue;const minHeight=Number(feature.properties?.render_min_height)||0;candidates.set(key,{score:distance-Math.min(footprint.area,2200)*.035,feature:{type:'Feature',id:feature.id,properties:{render_height:height,render_min_height:minHeight},geometry:feature.geometry}})}}catch(error){console.warn('TransitLab : empreintes de gare indisponibles.',error)}const features=[...candidates.values()].sort((a,b)=>a.score-b.score).slice(0,12).map(entry=>entry.feature);source.setData({type:'FeatureCollection',features});view3dStationStatus.textContent=features.length?features.length+' emprises OpenStreetMap mises en relief · hauteurs estimées':'Bâtiments 3D du fond disponibles ; aucune emprise proche exploitable pour cette gare.'}
function syncView3dTilt(){const pitch=immersiveMap?Math.round(immersiveMap.getPitch()):Number(view3dTilt.value);view3dTilt.value=String(pitch);view3dTiltValue.textContent=pitch+'°'}
function configureImmersiveLayers(){if(!immersiveMap||!immersiveMap.isStyleLoaded())return;try{const style=immersiveMap.getStyle(),layers=style.layers||[],beforeRoad=layers.find(layer=>layer.type==='line'&&layer['source-layer']==='transportation')?.id,beforeLabels=layers.find(layer=>layer.type==='symbol')?.id;if(style.sources?.openmaptiles&&!immersiveMap.getLayer('tl-buildings-3d'))immersiveMap.addLayer({id:'tl-buildings-3d',type:'fill-extrusion',source:'openmaptiles','source-layer':'building',minzoom:14.5,filter:['all',['has','render_height'],['>', ['to-number',['get','render_height']],7]],paint:{'fill-extrusion-color':'#b8cce1','fill-extrusion-base':['to-number',['get','render_min_height'],0],'fill-extrusion-height':['to-number',['get','render_height']],'fill-extrusion-opacity':.88,'fill-extrusion-vertical-gradient':false}},beforeRoad);if(!immersiveMap.getSource('tl-major-station-buildings'))immersiveMap.addSource('tl-major-station-buildings',{type:'geojson',data:{type:'FeatureCollection',features:[]}});if(!immersiveMap.getLayer('tl-major-station-buildings-3d'))immersiveMap.addLayer({id:'tl-major-station-buildings-3d',type:'fill-extrusion',source:'tl-major-station-buildings',minzoom:14.5,filter:['all',['has','render_height'],['>', ['to-number',['get','render_height']],2]],paint:{'fill-extrusion-color':'#eea744','fill-extrusion-base':['to-number',['get','render_min_height'],0],'fill-extrusion-height':['to-number',['get','render_height']],'fill-extrusion-opacity':.94,'fill-extrusion-vertical-gradient':false}},beforeRoad);if(!immersiveMap.getSource('tl-selected-station'))immersiveMap.addSource('tl-selected-station',{type:'geojson',data:view3dStationCollection(view3dSelectedStation)});if(!immersiveMap.getSource('tl-network'))immersiveMap.addSource('tl-network',{type:'geojson',data:{type:'FeatureCollection',features:(DATA.lines||[]).filter(feature=>lineMeta[feature.properties?.line]).map(feature=>({type:'Feature',properties:{line:String(feature.properties.line)},geometry:feature.geometry}))}});if(!immersiveMap.getSource('tl-stations'))immersiveMap.addSource('tl-stations',{type:'geojson',data:{type:'FeatureCollection',features:(DATA.stations||[]).filter(feature=>feature.geometry?.type==='Point'&&Array.isArray(feature.geometry.coordinates)).map(feature=>({type:'Feature',properties:{},geometry:feature.geometry}))}});if(!immersiveMap.getLayer('tl-network-casing'))immersiveMap.addLayer({id:'tl-network-casing',type:'line',source:'tl-network',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-opacity':.92,'line-width':['interpolate',['linear'],['zoom'],13,3,17,5]}},beforeLabels);if(!immersiveMap.getLayer('tl-network-active'))immersiveMap.addLayer({id:'tl-network-active',type:'line',source:'tl-network',filter:view3dLineFilter(lineNames.filter(name=>!lineMeta[name].planned)),layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':view3dLineColorExpression(),'line-opacity':.98,'line-width':['interpolate',['linear'],['zoom'],13,1.7,16,3.1,18,4.6]}},beforeLabels);if(!immersiveMap.getLayer('tl-network-planned'))immersiveMap.addLayer({id:'tl-network-planned',type:'line',source:'tl-network',filter:view3dLineFilter(lineNames.filter(name=>lineMeta[name].planned)),layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':view3dLineColorExpression(),'line-opacity':.88,'line-width':['interpolate',['linear'],['zoom'],13,1.7,16,3.1,18,4.6],'line-dasharray':[2,1.35]}},beforeLabels);if(!immersiveMap.getLayer('tl-stations-3d'))immersiveMap.addLayer({id:'tl-stations-3d',type:'circle',source:'tl-stations',minzoom:14.5,paint:{'circle-radius':['interpolate',['linear'],['zoom'],14.5,1.4,17,2.8],'circle-color':'#ffffff','circle-stroke-color':'#244d83','circle-stroke-width':1,'circle-opacity':.92}},beforeLabels);if(!immersiveMap.getLayer('tl-selected-station-halo'))immersiveMap.addLayer({id:'tl-selected-station-halo',type:'circle',source:'tl-selected-station',paint:{'circle-radius':['interpolate',['linear'],['zoom'],14,9,17,16],'circle-color':'#2f67cb','circle-opacity':.2,'circle-blur':.55}},beforeLabels);if(!immersiveMap.getLayer('tl-selected-station-point'))immersiveMap.addLayer({id:'tl-selected-station-point',type:'circle',source:'tl-selected-station',paint:{'circle-radius':['interpolate',['linear'],['zoom'],14,4,17,6],'circle-color':'#ffffff','circle-stroke-color':'#285db4','circle-stroke-width':2.4}},beforeLabels);syncImmersiveLineVisibility()}catch(error){console.warn('TransitLab : couches 3D indisponibles.',error)}}
function hideImmersiveLoading(){if(view3dLoading)view3dLoading.hidden=true}
function closeImmersiveView(){if(view3dOverlay.hidden)return;view3dOverlay.hidden=true;immersiveViewOpen=false;view3dLaunch.setAttribute('aria-pressed','false');view3dOverlay.closest('.map-wrap')?.classList.remove('view3d-active');requestAnimationFrame(()=>map.invalidateSize({pan:false}))}
function openImmersiveView(){if(!window.maplibregl?.Map){setStatus('La vue 3D n’est pas disponible sur ce navigateur.',true);return}view3dOverlay.hidden=false;immersiveViewOpen=true;view3dOverlay.closest('.map-wrap')?.classList.add('view3d-active');view3dLaunch.setAttribute('aria-pressed','true');if(!immersiveMap){if(view3dLoading)view3dLoading.hidden=false;try{immersiveMap=new window.maplibregl.Map({container:'view3dMap',style:OPENFREEMAP_LIGHT,center:[view3dSelectedStation.lng,view3dSelectedStation.lat],zoom:16.2,minZoom:11,maxZoom:18,pitch:55,bearing:-18,maxPitch:65,maxBounds:[[panBounds.getWest(),panBounds.getSouth()],[panBounds.getEast(),panBounds.getNorth()]],antialias:false,attributionControl:true});immersiveMap.on('style.load',configureImmersiveLayers);immersiveMap.once('load',()=>{configureImmersiveLayers();immersiveMap.getSource('tl-selected-station')?.setData(view3dStationCollection(view3dSelectedStation));immersiveMap.once('idle',()=>{refreshView3dStationBuildings();hideImmersiveLoading()})});immersiveMap.on('pitch',syncView3dTilt);immersiveMap.once('idle',hideImmersiveLoading);if(window.maplibregl.NavigationControl)immersiveMap.addControl(new window.maplibregl.NavigationControl({showCompass:true,showZoom:true,visualizePitch:true}),'bottom-right')}catch(error){view3dOverlay.hidden=true;immersiveViewOpen=false;view3dOverlay.closest('.map-wrap')?.classList.remove('view3d-active');if(view3dLoading)view3dLoading.hidden=true;setStatus('Impossible d’ouvrir la vue 3D : '+(error?.message||'WebGL indisponible'),true);return}}requestAnimationFrame(()=>{immersiveMap?.resize();syncImmersiveLineVisibility();syncView3dTilt()})}
view3dStationSelect.value=view3dSelectedStation.id;view3dStationTitle.textContent='Autour de '+view3dSelectedStation.label;view3dStationSelect.addEventListener('change',()=>view3dSetSelectedStation(view3dMajorStations.find(station=>station.id===view3dStationSelect.value),true));view3dTilt.addEventListener('input',()=>{view3dTiltValue.textContent=view3dTilt.value+'°';if(immersiveMap)immersiveMap.setPitch(Number(view3dTilt.value),{duration:0})});document.getElementById('view3dRotateLeft').addEventListener('click',()=>immersiveMap?.rotateTo(immersiveMap.getBearing()-45,{duration:350}));document.getElementById('view3dRotateRight').addEventListener('click',()=>immersiveMap?.rotateTo(immersiveMap.getBearing()+45,{duration:350}));document.getElementById('view3dResetView').addEventListener('click',()=>{if(!immersiveMap)return;immersiveMap.easeTo({center:[view3dSelectedStation.lng,view3dSelectedStation.lat],zoom:16.2,pitch:Number(view3dTilt.value),bearing:-18,duration:750})});view3dLaunch.addEventListener('click',openImmersiveView);view3dExit.addEventListener('click',closeImmersiveView);map.on('layeradd layerremove',syncImmersiveLineVisibility);document.addEventListener('keydown',event=>{if(event.key==='Escape')closeImmersiveView()});
const trainTrackingLaunch=document.getElementById('trainTrackingLaunch');let trainTracker=null,trainTrackerPromise=null;
trainTrackingLaunch?.addEventListener('click',async()=>{if(trainTrackingLaunch.disabled)return;trainTrackingLaunch.disabled=true;try{if(!trainTracker){trainTrackerPromise||=import('./train-tracker.js?v=idf-trains-20261217-v1').then(({mountTrainTracker})=>mountTrainTracker({L,map,DATA,lineMeta}));trainTracker=await trainTrackerPromise}trainTracker?.toggle()}catch(error){trainTrackerPromise=null;setStatus('Chargement du suivi des rames impossible : '+(error?.message||'erreur inconnue'),true)}finally{trainTrackingLaunch.disabled=false}});
syncFields();
setTimeout(()=>map.invalidateSize(),150);
}).catch(error=>{console.error('TransitLab: chargement des données impossible',error)});
})();
