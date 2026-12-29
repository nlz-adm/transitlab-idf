import {addProject,compare} from './beta-routing.js?v=14';

const hubs=[
  ['La Défense','RER A','La Défense'],
  ['Paris · Saint-Lazare','METRO 14','Saint-Lazare'],
  ['La Plaine Saint-Denis','RER B','La Plaine Stade de France'],
  ['Roissy · CDG 2','RER B','Aéroport Charles de Gaulle 2 (Terminal 2)'],
  ['Orly','METRO 14',"Aéroport d'Orly"],
  ['Massy','RER B','Massy - Palaiseau'],
  ['Issy · Val de Seine','RER C','Issy - Val de Seine'],
  ['Val de Fontenay','RER A','Val de Fontenay'],
  ['Noisy · Mont d’Est','RER A',"Noisy-le-Grand - Mont d'Est"],
  ['Paris · Bercy','METRO 14','Bercy']
];
const rank=(rows,self)=>Object.entries(rows).filter(([id,n])=>id!==self && n>0).sort((a,b)=>b[1]-a[1]);
const sum=rows=>rows.reduce((n,r)=>n+r[1],0);
const short=s=>s?.replace(' Arrondissement','');
export function markets(flows,code) {
  if(!flows?.names[code])return null;
  const rows=flows.rows[code]||{};
  const into={};
  for(const [id,r] of Object.entries(flows.rows)) if(r[code])into[id]=r[code];
  const out=rank(rows,code),inc=rank(into,code);
  return {name:short(flows.names[code]),out:out.slice(0,8),inc:inc.slice(0,8),
    leaving:sum(out)+(flows.outgoing[code]||0),entering:sum(inc)+(flows.incoming[code]||0),local:rows[code]||0};
}
export function commuteStudy(result,request,network,flows) {
  const marketCache=new Map();
  const project=network?addProject(network,request):null;
  const poles=network?hubs.map(([title,line,name])=>({title,point:network.served.find(p=>p.name===name&&p.line===line)})).filter(h=>h.point):[];
  const items=rows=>rows.map(([id,n])=>({title:short(flows.names[id]),n,point:network?.places.get(id)}));
  const studies=result.stops.map((stop,i)=>{
    const code=result.zones[i];
    if(!marketCache.has(code))marketCache.set(code,markets(flows,code));
    const market=marketCache.get(code);
    const out=items(market?.out||[]),inc=items(market?.inc||[]);
    const jobs=poles.map(h=>({...h}));
    function calculate(entries,inbound) {
      if(!project || !entries.length)return;
      const routes=compare(network.real,project,stop,entries.map(e=>e.point),inbound);
      entries.forEach((e,i)=>{e.route=routes[i];});
    }
    calculate(out.concat(jobs),false);
    calculate(inc,true);
    const links=[...new Set((network?.served||[]).filter(p=>p.line!==request.extension &&
      Math.hypot((stop.lat-p.lat)*111320,(stop.lng-p.lng)*73200)<=250).map(p=>p.line))];
    return {market,out,inc,jobs,links};
  });
  return {studies,year:flows?.year,reference:network?.snapshot,connected:!!project};
}
