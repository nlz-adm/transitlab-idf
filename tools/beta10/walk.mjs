// Coûts et raccordements en centimètres, identifiants de nœuds locaux au millésime.
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {read,write,binary,inputs} from './io.mjs';

export function adjacency(size,edges,reverse=false){
  if(!Number.isInteger(size)||size<=0||edges.length%3)throw Error('Graphe incomplet');
  const start=new Uint32Array(size+1),to=new Uint32Array(edges.length/3),weight=new Uint32Array(to.length);
  const a=+reverse,b=1-a;
  for(let i=0;i<edges.length;i+=3){
    if(edges[i]>=size||edges[i+1]>=size||!edges[i+2])throw Error('Arc piéton invalide');
    start[edges[i+a]+1]++;
  }
  for(let i=1;i<=size;i++)start[i]+=start[i-1];
  const at=start.slice();
  for(let i=0;i<edges.length;i+=3){
    const j=at[edges[i+a]]++;
    to[j]=edges[i+b];weight[j]=edges[i+2];
  }
  const d=new Float64Array(size).fill(Infinity);
  return function search(node,initial,limit,visit){
    if(!Number.isInteger(node)||node<0||node>=size||initial<0||limit<0)throw Error('Origine invalide');
    const queue=[],touched=[];
    function relax(u,t){
      if(t>=d[u]||t>limit)return;
      if(!Number.isFinite(d[u]))touched.push(u);
      d[u]=t;
      let j=queue.length;
      while(j>0 && queue[(j-1)>>1].t>t){queue[j]=queue[(j-1)>>1];j=(j-1)>>1;}
      queue[j]={u,t};
    }
    relax(node,initial);
    while(queue.length){
      const {u,t}=queue[0],last=queue.pop();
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
      if(t!==d[u])continue;
      visit(u,t);
      for(let j=start[u];j<start[u+1];j++)relax(to[j],t+weight[j]);
    }
    for(const u of touched)d[u]=Infinity;
  };
}

export function footpaths(zones,entries,cfg,graph,backward,origins=zones){
  const stops=new Map(),dest=new Map();
  function add(map,key,info){
    if(!map.has(key))map.set(key,[]);
    map.get(key).push(info);
  }
  for(const [z,{snap}] of Object.entries(zones))if(snap)add(dest,snap[0],[z,snap[1]]);
  for(const [,,paths,snap] of Object.values(entries))if(snap)add(stops,snap[0],[paths,snap[1]]);
  const speed=100*cfg.walkingMps,reach=100*cfg.accessM,max=100*cfg.directM;
  if(![max,speed,reach].every(n=>Number.isFinite(n)&&n>0))throw Error('Profil piéton requis');
  const output={};
  for(const [z,{snap}] of Object.entries(origins)){
    if(!snap)continue;
    const row=output[z]={direct:{},in:[],out:[]};
    for(const forward of backward?[true,false]:[true]){
      const best=new Map(),network=forward?graph:backward;
      network(snap[0],snap[1],forward?Math.max(max,reach):reach,(node,d)=>{
        if(forward&&dest.has(node))for(const [target,offset] of dest.get(node)){
          if(target!==z&&d+offset<=max)row.direct[target]=Math.ceil((d+offset)/speed);
        }
        if(!stops.has(node))return;
        for(const [paths,offset] of stops.get(node)){
          if(d+offset>reach)continue;
          for(const [id,inside,type] of paths){
            if(!(type&(forward?1:2)))continue;
            const elapsed=Math.ceil((d+offset)/speed)+inside;
            if(elapsed<(best.get(id)??Infinity))best.set(id,elapsed);
          }
        }
      });
      row[forward?'out':'in']=[...best].sort((a,b)=>a[0]-b[0]);
    }
  }
  return output;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {dir,cfg}=inputs();
  const edges=binary(dir,'edges.bin'),size=read(dir,'osm-stats.json').vertices;
  const paths=footpaths(read(dir,'zones.json'),read(dir,'snap.json').entries,cfg,
    adjacency(size,edges),adjacency(size,edges,true));
  write(dir,'walk.json',paths);
  console.log(Object.keys(paths).length,'zones, dont',Object.values(paths).filter(x=>x.in.length&&x.out.length).length,'avec accès dans les deux sens');
}
