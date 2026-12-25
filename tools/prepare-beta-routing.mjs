// Desserte directe et durées GTFS. Aucune hypothèse de continuité entre deux missions.
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {indexIris} from '../assets/beta-study.js';
import assert from 'node:assert/strict';

const url=p=>new URL('../assets/'+p,import.meta.url);
const {snapshot,lines}=JSON.parse(readFileSync(url('horaires/index.json')));
const iris=indexIris(['75','77','78','91','92','93','94','95'].flatMap(n=>
  JSON.parse(gunzipSync(readFileSync(url('population-iris/'+n+'.geojson.gz')))).features));
const points=[],rides=[];
for(const {line,file} of lines.filter(l=>/^(METRO|TRAM|RER|TRAIN) /.test(l.line))) {
  const d=JSON.parse(gunzipSync(Buffer.from(readFileSync(url('horaires/'+file),'ascii'),'base64')));
  assert.equal(d.line,line);
  assert.equal(d.snapshot,snapshot);
  const uses=d.patterns.map(()=>0);
  const weekdays=d.periods.map(p=>p.filter(day=>(day+3)%7<5).length);
  for(const [t,service,i] of d.runs) if(t>=7*3600 && t<20*3600) uses[i]+=weekdays[service];
  const zones=new Map();
  const ids=d.stations.map(([name,x,y,zone,stop])=>{
    const key=zone||'quai'+stop;
    if(!zones.has(key)) {
      zones.set(key,points.length);
      points.push([name,x,y,line,iris(x/1e5,y/1e5)?.communeCode||null]);
    }
    return zones.get(key);
  });
  const matrix=new Map();
  for(const [i,p] of d.patterns.entries()){
    if(!uses[i])continue;
    for(let a=2;a<p.length;a+=3) for(let b=a+3;b<p.length;b+=3){
      const seconds=p[b+1]-p[a+2],x=ids[p[a]],y=ids[p[b]];
      if(seconds<=0||x===y)continue;
      const key=x*10000+y;
      if(!matrix.has(key))matrix.set(key,new Map());
      const sample=matrix.get(key);
      sample.set(seconds,(sample.get(seconds)||0)+uses[i]);
    }
  }
  for(const [key,sample] of matrix){
    let rest=[...sample.values()].reduce((a,b)=>a+b)/2;
    for(const [seconds,n] of [...sample].sort((a,b)=>a[0]-b[0])){
      rest-=n;
      if(rest<=0){rides.push([Math.floor(key/10000),key%10000,seconds]);break;}
    }
  }
}
assert.ok(points.length<10000 && rides.length>10000);
const buf=gzipSync(JSON.stringify({snapshot,points,rides}),{level:9}).toString('base64');
writeFileSync(url('etudes/reseau.txt'),buf+'\n');
console.log(snapshot,points.length,rides.length,buf.length,new Set(points.map(p=>p[3])).size);
