// Le décodage et la recherche des courses des quatre modes restent hors du fil de rendu.
import {clock,prepare,services,position,decode,applyFeed} from './rail-motion.js?v=14';
const lines=[],local=new URL('horaires/',import.meta.url).href;
let day,feed,timer,paused=false,total=0,done=0,failed=0;
function update(line){
  line.trips=services(line.data,day);
  if(feed)adjust(line);
}
function adjust(line){
  const rows=feed.journeys.filter(j=>line.ids.has(j[0]));
  const recent=(feed.recent||[]).filter(j=>line.ids.has(j[0]));
  if(rows.length||recent.length)applyFeed(line.trips,rows,feed.at,recent);
}
function tick(){
  clearTimeout(timer);
  if(paused)return;
  const now=Date.now()/1000,current=clock(now*1000).day;
  if(day!==current){day=current;lines.forEach(update)}
  const markers=[];
  for(const {trips,line,color} of lines){
    for(const t of trips){
      if(now<t.start-900||now>t.end+900)continue;
      const p=position(t,now);
      if(!p)continue;
      const q=position(t,now+1)??p;
      markers.push({line,color,key:t.key,lat:p.lat,lng:p.lng,lat1:q.lat,lng1:q.lng,
        angle:p.angle,live:p.live,next:p.next.name,eta:p.eta,terminal:t.pattern.terminal,
        dwell:p.dwell,station:p.prev.name,departure:p.departure});
    }
  }
  postMessage({markers,now,done,failed,total,at:feed?.at||0});
  timer=setTimeout(tick,1000);
}
async function read(base,row,snapshot){
  if(!/^[a-z0-9-]+\.txt$/.test(row.file))throw Error();
  const response=await fetch(base+row.file,{credentials:'omit',signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error();
  const raw=await decode(await response.text());
  if(raw.line!==row.line||snapshot&&raw.snapshot!==snapshot)throw Error();
  return raw;
}
async function load({index,base}){
  day=clock(Date.now()).day;
  const queue=index.lines.filter(row=>/^(METRO|TRAM|RER|TRAIN) /.test(row.line));
  total=queue.length;
  tick();
  async function next(){
    while(queue.length){
      const row=queue.shift();
      try{
        const raw=await read(base||local,row,index.snapshot).catch(e=>{
          if(!base)throw e;
          return read(local,row);
        });
        const data=prepare(raw);
        if(!data.periods.some(p=>p.includes(day)||p.includes(day-1)))throw Error();
        const line={line:row.line,color:'#'+row.color,data,ids:new Set(data.patterns.map(p=>p.id))};
        update(line);lines.push(line);
      }catch{failed++}
      done++;
    }
  }
  await Promise.all(Array.from({length:6},next));
  tick();
}
self.onmessage=({data})=>{
  if(data.index)load(data);
  if(data.feed){feed=data.feed;lines.forEach(adjust);tick()}
  if('paused' in data){paused=data.paused;tick()}
};
