// Arcs orientés gare à gare. Chaque arc est un trajet sans changement de rame.
import {geoCode} from './beta-study.js?v=14';
const distance=(a,b)=>Math.hypot((a.lat-b.lat)*111320,(a.lng-b.lng)*73200);
const walk=m=>m*1.2/75;
const wait=line=>line.startsWith('METRO')?3:line.startsWith('TRAM')?4:line.startsWith('RER')?6:8;
const key=s=>s.lat+','+s.lng;

function graph(points,rides) {
  const edges=points.map(()=>[]), reverse=points.map(()=>[]), near=points.map(()=>[]);
  for(const [a,b,sec,project=false] of rides) {
    const time=sec/60+points[a].wait;
    edges[a].push({i:b,time,project});
    reverse[b].push({i:a,time,project});
  }
  for(const [i,p] of points.entries()) for(let j=0;j<=i;j++) {
    if(Math.abs(p.lat-points[j].lat)>.0023) continue;
    const d=distance(p,points[j]);
    if(d<=250) {
      near[i].push({i:j,time:3+walk(d)});
      if(i!==j)near[j].push({i,time:3+walk(d)});
    }
  }
  return {points,edges,reverse,near};
}
export function buildNetwork({snapshot,points,rides}) {
  const nodes=points.map(([name,x,y,line,code])=>({name,lng:x/1e5,lat:y/1e5,line,code:geoCode(code),wait:wait(line)}));
  const real=graph(nodes,rides);
  const served=nodes.filter((p,i)=>real.edges[i].length||real.reverse[i].length);
  // Une gare repère par destination, en privilégiant la diversité de la desserte.
  const places=new Map();
  for(const [i,p] of nodes.entries()) {
    if(!p.code || !real.edges[i].length && !real.reverse[i].length)continue;
    const degree=new Set(real.near[i].map(e=>nodes[e.i].line)).size;
    const score=degree*1000+real.edges[i].length+real.reverse[i].length;
    if(!places.has(p.code) || places.get(p.code).score<score)places.set(p.code,{...p,score});
  }
  return {snapshot,real,rides,served,places};
}
export function projectSeconds(a,b,mode) {
  const speed={Metro:28,Tramway:18,RER:45,Transilien:50}[mode];
  if(!speed)throw Error('Mode non évalué.');
  return Math.max(45,distance(a,b)*1.1*3.6/speed);
}
export function addProject({real,rides},{paths,extension,mode}) {
  paths=paths.map(path=>path.filter((p,i)=>!i||key(p)!==key(path[i-1])));
  if(paths.some(p=>new Set(p.map(key)).size!==p.length))return null;
  const points=[...real.points], all=[...rides];
  const line=extension||'Projet';
  const delay=extension?wait(line):({Metro:3,Tramway:4,RER:6,Transilien:8}[mode]||4);
  const ids=new Map();
  const origin=paths[0][0];
  let anchor;
  if(extension) {
    let best=400;
    for(const [i,p] of points.entries()) if(p.line===line && (real.edges[i].length||real.reverse[i].length)) {
      const d=distance(origin,p);
      if(d<best){best=d;anchor=i;}
    }
    if(anchor===undefined)return null;
    ids.set(key(origin),anchor);
  }
  function node(s) {
    if(!ids.has(key(s)))ids.set(key(s),points.push({...s,line,wait:delay})-1);
    return ids.get(key(s));
  }
  // Une branche partage le tronc initial, sans liaison directe entre les deux extrémités.
  for(const [i,part] of paths.entries()) {
    if(!part.length)continue;
    const fork=i?paths[0].findIndex(s=>key(s)===key(part[0])):0;
    if(fork<0)return null;
    const path=paths[0].slice(0,fork).concat(part);
    const start=i?fork+1:1;
    let elapsed=0;
    const times=path.map((s,k)=>{
      if(k)elapsed+=projectSeconds(path[k-1],s,mode);
      return elapsed;
    });
    for(let b=start;b<path.length;b++) {
      const target=node(path[b]);
      for(let a=0;a<b;a++){
        const from=node(path[a]),sec=times[b]-times[a];
        if(from===target)continue;
        all.push([from,target,sec,true],[target,from,sec,true]);
      }
      if(extension && target!==anchor) {
        for(const e of real.edges[anchor])all.push([target,e.i,times[b]+30+(e.time-delay)*60,true]);
        for(const e of real.reverse[anchor])all.push([e.i,target,times[b]+30+(e.time-delay)*60,true]);
      }
    }
  }
  return graph(points,all);
}

// Dijkstra à deux états par gare : prêt à monter, ou descendu. Un nouvel embarquement
// exige un transfert, même sur une autre mission de la même ligne.
function search(g,from,inbound) {
  const n=g.points.length, queue=[];
  const dist=new Float64Array(2*n).fill(Infinity);
  const prev=new Int32Array(2*n).fill(-1),project=new Uint8Array(2*n);
  function offer(i,t,parent,viaProject) {
    if(t>=dist[i])return;
    dist[i]=t; prev[i]=parent;project[i]=viaProject?1:0;
    let j=queue.length;
    while(j>0 && queue[(j-1)>>1].t>t){queue[j]=queue[(j-1)>>1];j=(j-1)>>1;}
    queue[j]={i,t};
  }
  for(const [i,p] of g.points.entries()){
    const d=distance(from,p);
    if(d<=1500)offer(i,walk(d),-1,false);
  }
  const rides=inbound?g.reverse:g.edges;
  while(queue.length) {
    const {i,t}=queue[0],last=queue.pop();
    if(queue.length){
      let j=0;
      while(2*j+1<queue.length){
        let k=2*j+1;
        if(k+1<queue.length&&queue[k+1].t<queue[k].t)k++;
        if(queue[k].t>=last.t)break;
        queue[j]=queue[k];j=k;
      }
      queue[j]=last;
    }
    if(t>dist[i])continue;
    if(i<n)for(const e of rides[i])offer(e.i+n,t+e.time,i,e.project);
    else for(const e of g.near[i-n])offer(e.i,t+e.time,i,false);
  }
  return to=>{
    if(!to)return null;
    const d=distance(from,to);
    let minutes=d<=2000?walk(d):Infinity,end=-1;
    for(let i=0;i<n;i++) {
      if(dist[i+n]>=minutes)continue;
      const m=distance(g.points[i],to);
      if(m<=1500 && dist[i+n]+walk(m)<minutes){end=i+n;minutes=dist[end]+walk(m);}
    }
    if(!Number.isFinite(minutes))return null;
    const legs=[];
    for(let a=end;a!==-1;a=prev[prev[a]]) {
      const p=g.points[prev[a]],q=g.points[a-n];
      const [u,v]=inbound?[q,p]:[p,q];
      legs.push({from:u.name,to:v.name,line:u.line,project:!!project[a]});
    }
    if(!inbound)legs.reverse();
    let foot=end<0?minutes:walk(distance(g.points[end-n],to));
    for(let a=end;a!==-1;a=prev[prev[a]]) {
      const prevStop=prev[prev[a]];
      foot+=walk(distance(g.points[prev[a]],prevStop===-1?from:g.points[prevStop-n]));
    }
    return {minutes,foot,legs,changes:Math.max(0,legs.length-1)};
  };
}
export function compare(real,extended,stop,targets,inbound=false) {
  if(!extended)return targets.map(()=>null);
  const before=search(real,stop,inbound),after=search(extended,stop,inbound);
  return targets.map(p=>{
    if(!p)return null;
    const a=before(p),b=after(p);
    return {before:a,after:b,gain:a&&b?Math.max(0,a.minutes-b.minutes):null};
  });
}
