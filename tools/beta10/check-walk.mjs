// Comparateur de chemins de surface uniquement. Aucune matrice de temps de correspondance dans Dijkstra.
import {adjacency} from './walk.mjs';
import {inputs,read,write,binary} from './io.mjs';
const {dir,cfg}=inputs();
const offer=read(dir,'offer.json'),entries=read(dir,'snap.json').entries;
const search=adjacency(read(dir,'osm-stats.json').vertices,binary(dir,'edges.bin'));
const coords=new Map();
for(const [id,modes] of offer.points){
  if(modes.length&&modes.every(t=>cfg.busTypes.includes(t)))coords.set(id,entries[id]);
}
const group=new Map(),sample=[];
let tooFar=0,unsnapped=0,excluded=0;
for(const [u,v,t] of offer.transfers){
  const a=coords.get(offer.points[u][0]),b=coords.get(offer.points[v][0]);
  if(!a||!b||u===v)continue;
  const d=Math.hypot((a[1]-b[1])*111320,(a[0]-b[0])*73200);
  if(d>250){tooFar++;continue;}
  if(!a[3]||!b[3]){unsnapped++;continue;}
  if(!group.has(u))group.set(u,{start:a[3],list:new Map()});
  const list=group.get(u).list;
  if(!list.has(b[3][0]))list.set(b[3][0],[]);
  list.get(b[3][0]).push({offset:b[3][1],d,t});
}
for(const {start,list} of group.values()){
  search(...start,cfg.accessM*100,(at,distance)=>{
    if(!list.has(at))return;
    for(const {offset,d,t} of list.get(at)){
      const meters=(distance+offset)/100;
      if(meters>cfg.accessM){excluded++;continue;}
      sample.push([Math.round(d*10)/10,Math.round(meters*10)/10,t,
        Math.round(180+d*1.2/1.25),Math.ceil(meters/cfg.walkingMps)]);
    }
    list.delete(at);
  });
  for(const rows of list.values())excluded+=rows.length;
}
write(dir,'path-check.json',{kind:'derived',source:'GTFS minimum, not elapsed time',tooFar,unsnapped,excluded,sample});
console.log({n:sample.length,tooFar,unsnapped,excluded});
