import {profile} from './beta-terrain.js?v=14';
import {contains,groundSection} from './beta-geology.js?v=14';
export {contains,levelAt} from './beta-geology.js?v=14';
import {mobility} from './beta-scenarios.js?v=14';
// Projection locale et maillage commun à tous les disques pour éviter les doubles comptes.
const rad = Math.PI / 180;
const metres = 111320;
// Une grille commune à l'étalonnage et à la carte, indépendante du sens du dessin.
const gridEast=metres*Math.cos(48.85*rad);
export function indexIris(features) {
  const index=new Map(), bin=v=>Math.floor(50*v);
  for (const f of features) {
    const [w,s,e,n]=f.bbox;
    for(let i=bin(w);i<=bin(e);i++) for(let j=bin(s);j<=bin(n);j++) {
      const key=i+','+j;
      if(!index.has(key)) index.set(key,[]);
      index.get(key).push(f);
    }
  }
  return (x,y)=>index.get(bin(x)+','+bin(y))?.find(f=>{
    const [w,s,e,n]=f.bbox;
    return x>=w && x<=e && y>=s && y<=n && contains(f.geometry,x,y);
  })?.properties;
}
export function validate({paths,radius}) {
  if(![500,800,1000].includes(radius)) throw Error('Rayon non pris en charge.');
  if(!paths[0]?.length || paths.some(p=>!p.length))throw Error('Tracé vide.');
  const points=paths.flat();
  if(points.some(p=>!Number.isFinite(p.lat)||!Number.isFinite(p.lng)))throw Error('Coordonnées invalides.');
  if(!paths.some(path=>path.length>=2)) throw Error('Ajoute un arrêt pour former un tronçon.');
  if(points.length>160) throw Error('Limite de la bêta atteinte. Étudie le tracé par sections de 160 points maximum.');
  if(points.some(p=>!(p.lat>=47.5 && p.lat<=50 && p.lng>=.5 && p.lng<=4.5))) throw Error('Tracé trop éloigné de l’Île-de-France pour cette étude.');
}
// Le contour de Pierrefitte figure encore dans le fond IRIS 2022.
export const geoCode=code=>code==='93059'?'93066':code;
const townCode=code=>/^751\d\d$/.test(code)?'75056':geoCode(code);
export function employmentLookup(features,lookup,communes) {
  const areas=new Map(),proxy=new Map();
  for(const {properties:p} of features) {
    const k=townCode(p.communeCode);
    areas.set(k,(areas.get(k)||0)+p.areaKm2);
  }
  return (x,y)=>{
    const p=lookup(x,y);
    if(!p||!Number.isFinite(p.density))return p;
    const k=townCode(p.communeCode), jobs=communes[k]?.jobs;
    if(!Number.isFinite(jobs)||!(areas.get(k)>0))return {...p,density:null};
    if(!proxy.has(p.code)) {
      const density=jobs/areas.get(k);
      proxy.set(p.code,{...p,density,population:density*p.areaKm2});
    }
    return proxy.get(p.code);
  };
}
export function analyse(request, data) {
  validate(request);
  const {paths,extension,radius,stations}=request;
  const {communes,features}=data;
  const lookup=indexIris(features);
  const projectStops=paths.flatMap((p,i)=>p.slice(i || extension ? 1 : 0));
  const stops=[...new Map(projectStops.filter(p=>!extension || p.lat!==paths[0][0].lat || p.lng!==paths[0][0].lng).map(p=>[p.lat+','+p.lng,p])).values()];
  if(!stops.length)throw Error('Choisis deux arrêts distincts.');
  const east=gridEast;
  const distance=(a,b)=>Math.hypot((a.lng-b.lng)*east,(a.lat-b.lat)*metres);
  const basin=catchment(stops,stations,radius,lookup,communes,extension,east);
  basin.zones=stops.map(s=>geoCode(lookup(s.lng,s.lat)?.communeCode));
  if(['Metro','Tramway'].includes(request.mode)) {
    const jobs=catchment(stops,stations,radius,employmentLookup(features,lookup,communes),communes,extension,east);
    if(jobs.coverage===basin.coverage && !jobs.trips.unknown) basin.employment=jobs.trips;
  }
  const segments=[];
  // Un retour sur une portion déjà chiffrée, même avec une subdivision, est ambigu.
  function overlaps(a,b,size) {
    const ux=(b.lng-a.lng)*east/size,uy=(b.lat-a.lat)*metres/size;
    const project=p=>[(p.lng-a.lng)*east,(p.lat-a.lat)*metres];
    return segments.some(s=>{
      const [x,y]=project(s.a),[u,v]=project(s.b);
      if(Math.max(Math.abs(x*uy-y*ux),Math.abs(u*uy-v*ux))>.01)return false;
      const t=x*ux+y*uy,r=u*ux+v*uy;
      return Math.min(size,Math.max(t,r))-Math.max(0,Math.min(t,r))>.01;
    });
  }
  const lengths={unknown:0,low:0,medium:0,high:0,paris:0,carriere:0,gypse:0};
  let length=0;
  for(const path of paths) for(let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i], size=distance(a,b);
    if(size<1) {
      if(size===0)continue;
      throw Error('Arrêts distants de moins d’un mètre. Vérifier le tracé.');
    }
    if(overlaps(a,b,size))throw Error('Tronçons superposés. Séparer les variantes pour ne pas compter deux fois les travaux.');
    length+=size;
    const segment={a,b,size,...groundSection(a,b,size,data)};
    for(const [key,value] of Object.entries(segment.lengths)) {
      if(value===null)lengths[key]=null;
      else if(lengths[key]!==null)lengths[key]+=value;
    }
    segment.terrain=profile(segment,lookup,data);
    segments.push(segment);
  }
  if(!segments.length) throw Error('Choisis deux arrêts distincts.');
  return {length,lengths,segments,...basin,extension:extension||null,branched:paths.length>1};
}

export function catchment(stops,stations,radius,lookup,communes={},extension=null,east=gridEast) {
  const distance=(a,b)=>Math.hypot((a.lng-b.lng)*east,(a.lat-b.lat)*metres);
  const lines=new Set(), towns=new Map(), cells=new Set(), areas=new Map(), interchanges=[];
  const step=75;
  let covered=0, total=0, added=0, unlocated=0;
  for(const stop of stops) {
    const iris=lookup(stop.lng,stop.lat);
    if(iris) {
      const paris=/^751\d\d$/.test(iris.communeCode), code=townCode(iris.communeCode);
      towns.set(code,{code,name:paris?'Paris':iris.communeCode==='93059'?'Saint-Denis':iris.commune,...communes[code]});
    } else unlocated++;
    const close=stations.filter(st=>distance(st,stop)<=radius*2);
    for(const st of close) if(distance(st,stop)<=250) {
      const others=st.lines.filter(line=>line!==extension);
      for(const line of others) lines.add(line);
      if(others.length)interchanges.push({stop:stop.name,station:st.name||stop.name,
        distance:Math.round(distance(st,stop)),lines:others});
    }
    const x=stop.lng*east/step, y=stop.lat*metres/step, r=radius/step;
    for(let i=Math.ceil(x-r);i<=x+r;i++) for(let j=Math.ceil(y-r);j<=y+r;j++) {
      const key=i+','+j;
      if(cells.has(key) || Math.hypot(i-x,j-y)>r) continue;
      cells.add(key);
      const lng=i*step/east, lat=j*step/metres, tract=lookup(lng,lat);
      if(!tract || !Number.isFinite(tract.density)) continue;
      covered++;
      const a=areas.get(tract.code) || {tract,count:0,extra:0};
      a.count++;
      if(!close.some(st=>distance(st,{lng,lat})<=radius)) a.extra++;
      areas.set(tract.code,a);
    }
  }
  const trips={fresh:0,shared:0,unknown:false};
  for(const {tract,count,extra} of areas.values()) {
    const estimate=Math.min(tract.population,tract.density*count*step*step/1e6);
    const rate=mobility(tract.communeCode);
    if(rate===null) trips.unknown=true;
    else {
      trips.fresh+=estimate*rate*extra/count;
      trips.shared+=estimate*rate*(count-extra)/count;
    }
    total+=estimate;
    added+=estimate*extra/count;
  }
  return {trips,stops,lines:[...lines],interchanges,towns:[...towns.values()],unlocated,
    sampledAreaKm2:covered*step*step/1e6,coverage:covered/cells.size,total:covered?Math.round(total):null,added:covered?Math.round(added):null};
}
