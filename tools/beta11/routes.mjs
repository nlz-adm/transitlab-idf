// Aucun accès aux cibles IDFM. Les fractions des flux sont consommées à la volée.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {read,write,binary} from '../beta10/io.mjs';
import {adjacency,footpaths} from '../beta10/walk.mjs';
import {timetable,scan} from '../../assets/beta-mobility-engine.js';
import {unpack,cfg} from '../beta10/review.mjs';
export const plan=JSON.parse(readFileSync(new URL('./plan.json',import.meta.url)));
export const variants=['centre','both','origin','destination','local','noBus','noChange','split','school'];
const sum=x=>x.reduce((s,n)=>s+n,0);
export function weights(zones,iris,focus){
  const groups={},support={};
  for(const z of focus){
    const rows=Object.entries(iris).filter(([,r])=>r.zone===z);
    const n=sum(rows.map(([,r])=>r.population));
    if(!zones[z]?.snap||n!==zones[z].population||n<=0)throw Error('Population ou centre absent '+z);
    const list=rows.filter(([,r])=>r.snap);
    const fallback=n-sum(list.map(([,r])=>r.population));
    const a=groups[z]=list.map(([id,r])=>[id,r.population/n]);
    if(fallback)a.push([z,fallback/n]);
    if(a.some(([,p])=>!(p>0))||Math.abs(sum(a.map(([,p])=>p))-1)>1e-10)throw Error('Masse non conservée');
    support[z]={population:n,fallback,linked:list.length,total:rows.length};
  }
  return {groups,support};
}
export function splitRoute(find,exit,direct,best){
  const last=best?.steps.at(-1)?.to;
  if(last==null)return [[best,1]];
  const other=find(exit.filter(([i])=>i!==last),direct);
  return other?.steps.length&&other.duration<=best.duration+plan.gap?
    [[best,1-plan.share],[other,plan.share]]:[[best,1]];
}
export function compareFrozen(market,field){
  const original=unpack('exposures').market;
  for(const key of new Set([...Object.keys(original),...Object.keys(market)])){
    if((market[key]??0)!==(original[key]?.[field]??0))throw Error('Écart avec V10 '+key);
  }
}
function calculate(dir,variant){
  const start=performance.now(),cpu=process.cpuUsage();
  const zones=read(dir,'zones.json'),iris=read(dir,'iris.json'),od=read(dir,variant==='school'?'b11-school-od.json':'flows.json').od;
  const {groups,support}=weights(zones,iris,plan.focus);
  const local=variant==='local',origin=local||['origin','both'].includes(variant);
  const destination=local||['destination','both'].includes(variant);
  const points={...zones,...Object.fromEntries(Object.entries(iris).filter(([,p])=>groups[p.zone]))};
  const offer=read(dir,'offer.json'),events=binary(dir,'events.bin');
  if(offer.date!==cfg.date||offer.stats.events*6!==events.length)throw Error('Offre différente');
  const noChange=variant==='noChange';
  const network=timetable({size:offer.points.length,runs:offer.runRoutes.length,events,
    transfers:noChange?[]:offer.transfers,sameStopSeconds:noChange?cfg.limit+1:cfg.sameStopSeconds});
  const edges=binary(dir,'edges.bin'),size=read(dir,'osm-stats.json').vertices;
  const graph=adjacency(size,edges),back=adjacency(size,edges,true);
  const ready=performance.now();
  const access=footpaths(destination?points:zones,read(dir,'snap.json').entries,cfg,graph,back,origin||destination?points:zones);
  if(origin||destination)for(const z of plan.focus)for(const [id] of groups[z]){
    if(!access[id]?.in||!access[id]?.out)throw Error('Raccordement piéton non construit '+id);
  }
  const walkDone=performance.now();
  const mass={total:0,reached:0,rail:0,split:0},market={},details={};
  const modes=offer.points.map(([,types])=>types.includes('1'));
  let scans=0,queries=0;
  const starts=cfg.departures;
  function affect(result,value,a,b){
    if(!result)return;
    mass.reached+=value;
    if(result.firstRail==null)return;
    mass.rail+=value;
    for(const node of new Set([result.firstRail,result.lastRail])){
      const id=offer.points[node][0];
      market[id]=(market[id]??0)+value;
      if(!modes[node])continue;
      const d=details[id]??={first:0,last:0,busIn:0,change:0,flows:{}};
      const first=node===result.firstRail;
      d[first?'first':'last']+=value;
      if(first&&result.feeder)d.busIn+=value;
      if(result.changes)d.change+=value;
      const key=a+'>'+b;
      d.flows[key]=(d.flows[key]??0)+value;
    }
  }
  for(const a of Object.keys(od).sort()){
    if(local&&!groups[a])continue;
    const pairs=Object.entries(od[a]).filter(([b])=>local?b===a:b!==a).sort(([a],[b])=>a<b?-1:1);
    mass.total+=sum(pairs.map(([,v])=>v));
    if(!pairs.length)continue;
    for(const [i,p] of (origin&&groups[a])||[[a,1]]){
      const from=access[i];
      if(!from||(!from.out.length&&!Object.keys(from.direct).length&&!local))continue;
      const searches=starts.map(t=>scan(network,from.out,t,cfg.limit,variant!=='noBus'));
      scans+=searches.length;
      for(const [b,n] of pairs)for(const [j,q] of (destination&&groups[b])||[[b,1]]){
        const exit=access[j]?.in;
        if(!exit)continue;
        const direct=i===j?0:from.direct[j];
        const weight=n*p*q/starts.length;
        for(const find of searches){
          const best=find(exit,direct);
          queries++;
          if(variant!=='split')affect(best,weight,a,b);
          else{
            const paths=splitRoute(find,exit,direct,best);
            if(paths.length>1)mass.split+=weight;
            for(const [result,w] of paths)affect(result,weight*w,a,b);
          }
        }
      }
    }
  }
  const done=performance.now(),used=process.cpuUsage(cpu);
  for(const id in market)market[id]=Math.round(100*market[id])/100;
  if(variant==='centre'||variant==='noBus')compareFrozen(market,variant==='centre'?'all':'rail');
  if(!(mass.rail<=mass.reached+1e-4&&mass.reached<=mass.total+1e-4))throw Error('Flux incohérents');
  const cost={scans,queries,loadMs:Math.round(ready-start),walkMs:Math.round(walkDone-ready),
    routeMs:Math.round(done-walkDone),elapsedMs:Math.round(done-start),
    cpuMs:Math.round((used.user+used.system)/1000),peakMiB:Math.round(process.resourceUsage().maxRSS/1024)};
  write(dir,'b11-'+variant+'.json',{kind:'simulated',variant,support,mass,market,details,cost});
  console.log(variant,cost,mass);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [dir,v]=process.argv.slice(2);
  if(!dir||!variants.includes(v))throw Error('Dossier du calcul V10 et variante requis');
  calculate(dir,v);
}
