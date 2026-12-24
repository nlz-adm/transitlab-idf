// Exécuter depuis la racine avec Node 22+ et bsdtar (Windows) ou unzip (Unix).
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
const zip=process.argv[2], snapshot=process.argv[3];
if(!zip || !/^\d{4}-\d\d-\d\d$/.test(snapshot)) throw Error('node tools/build-rames.mjs archive.zip AAAA-MM-JJ');
const read=file=>JSON.parse(fs.readFileSync('assets/'+file+'.json'));
async function rows(name,accept,filter=()=>true){
  const child=process.platform==='win32'?spawn('tar.exe',['-xOf',zip,name+'.txt']):spawn('unzip',['-p',zip,name+'.txt']);
  const done=once(child,'close');
  child.stderr.pipe(process.stderr);
  let header;
  for await(const line of createInterface({input:child.stdout,crlfDelay:Infinity})){
    if(!header){header=line.replace(/^\uFEFF/,'').split(',');continue}
    if(!line || !filter(line.slice(0,line.indexOf(','))))continue;
    const cols=line.includes('"')?Array.from((line+',').matchAll(/(?:"((?:[^"]|"")*)"|([^,]*)),/g),m=>m[1]?.replaceAll('""','"')??m[2]):line.split(',');
    if(cols.length!==header.length)throw Error('CSV inattendu '+name);
    accept(key=>cols[header.indexOf(key)]);
  }
  if((await done)[0]!==0||!header)throw Error(name);
}
const ids=new Map(read('official-rail-traces').features.map(({properties:p})=>['IDFM:'+p.sourceId,p.line]));
const zones=Object.entries(read('prim-stations')).map(([k,id])=>[...JSON.parse(k),id]);
function withZone([name,x,y],line,id){
  // Les parent_station GTFS et zones d'arrêt PRIM utilisent des référentiels différents.
  const nearest=zones.filter(z=>z[0].toUpperCase()===line).map(z=>[Math.hypot((x-z[2]*1e5)*.73,(y-z[3]*1e5)*1.11),z[4]])
    .filter(([m])=>m<250).sort((a,b)=>a[0]-b[0]);
  const zone=nearest.length && !nearest.some(([m,id])=>id!==nearest[0][1]&&m-nearest[0][0]<65)?nearest[0][1]:0;
  const code=Number(id.split(':').pop());
  return [name,x,y,zone,Number.isSafeInteger(code)?code:0];
}
const lines=new Map(), services=new Map(), trips=new Map(), stops=new Map(), shapes=new Map();
const day=d=>Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6))/86400000;
const seconds=t=>t?t.split(':').reduce((n,x)=>n*60+Number(x),0):NaN;
await rows('routes',g=>{
  const id=g('route_id'),line=ids.get(id);
  if(!line||!['0','1','2','6','7'].includes(g('route_type')))return;
  if(!lines.has(line))lines.set(line,{line,color:g('route_color'),trips:[]});
});
await rows('calendar',g=>{
  const dates=new Set(),a=day(g('start_date')),b=day(g('end_date'));
  const flags=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'].map(g);
  for(let d=a;d<=b;d++)if(flags[(d+3)%7]==='1')dates.add(d);
  services.set(g('service_id'),dates);
});
await rows('calendar_dates',g=>{
  const id=g('service_id');
  if(!services.has(id))services.set(id,new Set());
  services.get(id)[g('exception_type')==='1'?'add':'delete'](day(g('date')));
});
await rows('stops',g=>{
  stops.set(g('stop_id'),[g('stop_name'),Math.round(+g('stop_lon')*1e5),Math.round(+g('stop_lat')*1e5)]);
});
await rows('trips',g=>{
  const id=g('route_id'),line=lines.get(ids.get(id));
  if(!line||!services.get(g('service_id'))?.size)return;
  const t={service:g('service_id'),shape:g('shape_id'),id:id.slice(5),calls:[]};
  trips.set(g('trip_id'),t);
  line.trips.push(t);
  shapes.set(t.shape,[]);
});
await rows('shapes',g=>{
  shapes.get(g('shape_id')).push([+g('shape_pt_sequence'),Math.round(+g('shape_pt_lon')*1e5),Math.round(+g('shape_pt_lat')*1e5)]);
},id=>shapes.has(id));
await rows('stop_times',g=>{
  trips.get(g('trip_id')).calls.push([+g('stop_sequence'),g('stop_id'),seconds(g('arrival_time')),seconds(g('departure_time'))]);
},id=>trips.has(id));
const dir='assets/horaires/';
fs.mkdirSync(dir,{recursive:true});
const index=[], intern=(map,key,value)=>{
  if(!map.has(key))map.set(key,[map.size,value()]);
  return map.get(key)[0];
};
const values=m=>Array.from(m.values(),v=>v[1]);
let total=0,skipped=0;
for(const {line,color,trips} of lines.values()){
  const paths=new Map(),stations=new Map(),periods=new Map(),patterns=new Map(),runs=[];
  for(const t of trips){
    t.calls.sort((a,b)=>a[0]-b[0]);
    const start=t.calls[0]?.[3];
    if(!shapes.get(t.shape).length || t.calls.length<2 || t.calls.some(([,s,a,d],i)=>!stops.has(s)||!Number.isFinite(a+d)||d<a||(i&&a<t.calls[i-1][3]))){skipped++;continue}
    const path=intern(paths,t.shape,()=>{
      let x=0,y=0;
      return shapes.get(t.shape).sort((a,b)=>a[0]-b[0]).flatMap(([,a,b])=>{
        const pair=[a-x,b-y];x=a;y=b;return pair;
      });
    });
    const calls=t.calls.flatMap(([,s,a,d])=>[intern(stations,s,()=>withZone(stops.get(s),line,s)),a-start,d-start]);
    const pattern=[t.id,path,...calls];
    runs.push([start,intern(periods,t.service,()=>[...services.get(t.service)].sort((a,b)=>a-b)),intern(patterns,pattern.join(','),()=>pattern)]);
  }
  if(!runs.length)continue;
  const dates=values(periods).flat();
  const data={line,snapshot,stations:values(stations),paths:values(paths),periods:values(periods),patterns:values(patterns),runs:runs.sort((a,b)=>a[0]-b[0])};
  const file=line.toLowerCase().replaceAll(' ','-')+'.txt';
  const base64=gzipSync(JSON.stringify(data),{level:9}).toString('base64');
  fs.writeFileSync(dir+file,base64+'\n');
  index.push({line,color,file,first:Math.min(...dates),last:Math.max(...dates),count:runs.length});
  total+=base64.length;
  console.log(line,runs.length,paths.size,patterns.size,data.stations.filter(s=>s[3]).length+'/'+stations.size,base64.length);
}
if(index.length<40)throw Error('Archive incomplète');
fs.writeFileSync(dir+'index.json',JSON.stringify({snapshot,lines:index.sort((a,b)=>a.line.localeCompare(b.line,'fr',{numeric:true}))},null,2)+'\n');
console.log(index.length,'lignes',total,'octets',skipped,'courses ignorées');
