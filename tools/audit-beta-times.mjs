// Un parcours par ligne. Chronos GTFS théoriques, hors accès et attentes.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {projectSeconds} from '../assets/beta-routing.js';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../assets/horaires/'+p,import.meta.url));
const {lines,snapshot}=JSON.parse(read('index.json'));
const speeds={METRO:28,TRAM:18,TRAIN:50,RER:45};
const median=xs=>{
  const a=xs.slice().sort((x,y)=>x-y);
  return (a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2;
};
const rows=[];
for(const {line,file} of lines) {
  const mode=line.split(' ')[0];
  if(!speeds[mode])continue;
  const d=JSON.parse(gunzipSync(Buffer.from(read(file).toString(),'base64')));
  assert.equal(d.snapshot,snapshot);
  const weekdays=d.periods.map(p=>p.filter(day=>(day+3)%7<5).length);
  const groups=new Map();
  for(const [t,service,i] of d.runs) {
    if(t<7*3600||t>=20*3600||!weekdays[service])continue;
    const pattern=d.patterns[i],path=[];
    for(let k=2;k<pattern.length;k+=3)path.push(pattern[k]);
    const seconds=pattern.at(-2)-pattern[4];
    if(seconds<=0||path.length<2)continue;
    const key=path.join(',');
    if(!groups.has(key))groups.set(key,{path,seconds:[]});
    const group=groups.get(key);
    for(let j=0;j<weekdays[service];j++)group.seconds.push(seconds);
  }
  if(!groups.size)continue;
  const {path,seconds}=[...groups.values()].sort((a,b)=>b.seconds.length-a.seconds.length)[0];
  const stops=path.map(i=>d.stations[i]);
  const distances=stops.slice(1).map(([,x,y],i)=>Math.hypot((x-stops[i][1])*.732,(y-stops[i][2])*1.1132));
  const target=median(seconds)/60;
  const minutes=speed=>distances.reduce((m,d)=>m+Math.max(45,d*1.1*3.6/speed),0)/60;
  const point=([,x,y])=>({lng:x/1e5,lat:y/1e5});
  const projectMode={TRAM:'Tramway',TRAIN:'Transilien',RER:'RER',METRO:'Metro'}[mode];
  const predicted=stops.slice(1).reduce((sum,p,i)=>sum+projectSeconds(point(stops[i]),point(p),projectMode),0)/60;
  assert.ok(Math.abs(predicted-minutes(speeds[mode]))<1e-6);
  const implied=distances.reduce((a,b)=>a+b)*1.1*.06/target;
  rows.push({key:line,mode,from:stops[0][0],to:stops.at(-1)[0],stops:path.length,
    count:seconds.length,target,predicted,minutes,implied});
}
for(const r of rows){
  const others=rows.filter(o=>o.mode===r.mode&&o.key!==r.key);
  r.testSpeed=median(others.map(o=>o.implied));
  r.cross=r.minutes(r.testSpeed);
  delete r.minutes;
}
console.log(JSON.stringify({snapshot,rows}));
