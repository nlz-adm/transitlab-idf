const fs = require('node:fs'), zlib = require('node:zlib'), assert = require('node:assert/strict');
const path = require('node:path');
const src = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]);
const read = p => { const data = fs.readFileSync(p); return JSON.parse(data[0]===31 ? zlib.gunzipSync(data) : data); };
const save = (file, name, value) => fs.writeFileSync(path.join(out,'data',file+'.js'), 'window.'+name+' = '+JSON.stringify(value)+';\n');
for (const d of ['assets','data','examples','tools','docs']) fs.mkdirSync(path.join(out,d),{recursive:true});
for (const p of ['assets/leaflet.js','assets/leaflet.css','LICENSE','examples/tram-des-jardins.geojson']) fs.copyFileSync(path.join(src,p),path.join(out,p));
const asset = p=>read(path.join(src,'assets',p));
const rail=asset('official-rail-traces.json').features;
const stations=read(process.argv[4]).features;
const line = s=>s.toUpperCase().replaceAll('-',' ').replace('FUNICULAIRE MONTMARTRE','FUNICULAIRE MONTMART');
const coords = ([x,y])=>[+y.toFixed(5),+x.toFixed(5)];
assert.equal(rail.length,1676); assert.equal(stations.length,1287);
const network = {};
for (const {properties:p,geometry:g} of rail) {
  assert.equal(g.type,'LineString');
  const r = network[line(p.line)] ??= {color:'#'+p.color,segments:[]};
  r.segments.push(g.coordinates.map(coords));
}
save('rail','rail',network);
const stops = stations.map(({properties:p,geometry:g})=>[p.nom_gares,line(p.res_com),...coords(g.coordinates)]);
for(const row of stops) assert.ok(network[row[1]],row[1]);
save('gares','gares',stops);
function simplify(points,eps) {
  if(points.length<=2)return points;
  const [y,x]=points[0], [b,a]=points.at(-1), u=a-x, v=b-y, length=u*u+v*v;
  let idx=0, maximum=eps*eps;
  for(let i=1;i<points.length-1;i++){
    const [j,k]=points[i], t=length?Math.max(0,Math.min(1,((k-x)*u+(j-y)*v)/length)):0;
    const dist=(k-x-t*u)**2+(j-y-t*v)**2;
    if(dist>maximum){maximum=dist; idx=i;}
  }
  return !idx ? [points[0],points.at(-1)] : [...simplify(points.slice(0,idx+1),eps).slice(0,-1),...simplify(points.slice(idx),eps)];
}
const hydro = asset('hydrography.geojson.gz').features.filter(f=>f.geometry.type==='LineString');
save('eau','eau',hydro.map(f=>[f.properties.waterway==='river'?1:0,simplify(f.geometry.coordinates.map(coords),0.00016)]));
const regions=new Map();
let total=0;
for(const d of asset('population-iris-index.json').departments){
  for(const {properties:p,geometry:g} of read(path.join(src,d.url)).features){
    if (!regions.has(p.communeCode)) regions.set(p.communeCode,{name:p.commune,pop:0,edges:new Map(),lat:0,lng:0,area:0});
    const zone=regions.get(p.communeCode);zone.pop+=p.population;total++;
    for (const polygon of g.type==='Polygon'?[g.coordinates]:g.coordinates){
      for (const ring of polygon) {
        const pts=ring.map(coords);
        for (let i=1;i<pts.length;i++){
          const a=pts[i-1].join(','), b=pts[i].join(',');
          if (a===b)continue;
          const key=a<b?a+'|'+b:b+'|'+a;
          if (!zone.edges.delete(key))zone.edges.set(key,[a,b]);
        }
        if (ring===polygon[0]){
          const [y,x]=pts[0];
          for(let i=2;i<pts.length;i++){
            const [b,a]=pts[i-1], [d,c]=pts[i];
            const w=((a-x)*(d-y)-(c-x)*(b-y));
            zone.lat+=w*(y+b+d)/3;zone.lng+=w*(x+a+c)/3;zone.area+=w;
          }
        }
      }
    }
  }
}
assert.equal(total,5264);
const allEdges=new Map(), centres=[];
for(const [id,r] of regions){
  for(const [k,e] of r.edges)allEdges.set(k,e);
  assert.ok(r.area);centres.push([r.name,Math.round(r.pop),+((r.lat/r.area).toFixed(5)),+((r.lng/r.area).toFixed(5)),id]);
}
centres.sort((a,b)=>b[1]-a[1]);
const nodes=new Map();
for(const [a,b] of allEdges.values())for (const [k,v] of [[a,b],[b,a]]){ if(!nodes.has(k))nodes.set(k,new Set());nodes.get(k).add(v); }
const breaks=new Set([...nodes].filter(([k,n])=>n.size!==2).map(([k])=>k));
const borders=[];
for(const start of [...breaks,...nodes.keys()]){
  while(nodes.get(start).size){
    let pt=start;
    const points=[pt.split(',').map(Number)];
    do {
      const next=nodes.get(pt).values().next().value;
      nodes.get(pt).delete(next); nodes.get(next).delete(pt);
      pt=next; points.push(pt.split(',').map(Number));
    }while(!breaks.has(pt)&&nodes.get(pt).size);
    const simplified=simplify(points,0.00055);
    if(simplified.length>2||String(simplified[0])!==String(simplified[1])) borders.push(simplified);
  }
}
save('territoire','territoire',{centres,borders});
console.log({towns:centres.length,edges:borders.length,water:hydro.length,stops:stops.length,lines:Object.keys(network).length,segments:rail.length});
