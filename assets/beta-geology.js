// Coupe de l'axe dessiné, en plan uniquement. Les fractions de longueur
// utilisent la même projection locale linéaire que beta-study.
const rad=Math.PI/180;
const classes=['unknown','low','medium','high','paris'];
const epsilon=1e-11; // tolérance numérique sur le paramètre de l'axe, pas une marge géographique
function ringContains(ring, x, y) {
  let inside = false;
  for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
    const [a,b]=ring[i], [c,d]=ring[j];
    if ((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a) inside=!inside;
  }
  return inside;
}
export function contains(geo, x, y) {
  const polys=geo.type==='Polygon' ? [geo.coordinates] : geo.coordinates;
  return polys.some(poly=>ringContains(poly[0],x,y) && !poly.slice(1).some(ring=>ringContains(ring,x,y)));
}

const column=(g,x)=>((x/360+.5)*g.n-g.x)*g.res;
const row=(g,y)=>((1-Math.asinh(Math.tan(y*rad))/Math.PI)*g.n/2-g.y)*g.res;
export function levelAt(g,lng,lat) {
  if(!g?.grid || g.grid.length!==g.w*g.h)return 0;
  const i=Math.floor(column(g,lng)), j=Math.floor(row(g,lat));
  const code=i>=0 && j>=0 && i<g.w && j<g.h ? g.grid[j*g.w+i] : 0;
  return Number.isInteger(code)&&classes[code]?code:0;
}

function intervals(cuts,visit) {
  cuts.sort((x,y)=>x-y);
  let from=0;
  for(const to of cuts) {
    if(to-from<=epsilon)continue;
    visit((from+to)/2,to-from);
    from=to;
  }
}

// Les parallèles du raster Mercator ne sont pas équidistants en latitude.
// Inverser chaque frontière traversée avant de mesurer les fractions.
function clayProfile(a,b,size,g) {
  const lengths=Object.fromEntries(classes.map(key=>[key,0]));
  const cuts=[1],dx=b.lng-a.lng,dy=b.lat-a.lat;
  function split(u,v,limit,position) {
    if(u===v)return;
    const start=Math.max(0,Math.ceil(Math.min(u,v)));
    const end=Math.min(limit,Math.floor(Math.max(u,v)));
    for(let i=start;i<=end;i++){
      const t=position(i);
      if(t>0 && t<1)cuts.push(t);
    }
  }
  if(g?.grid && g.grid.length===g.w*g.h) {
    split(column(g,a.lng),column(g,b.lng),g.w,i=>
      (360*((g.x+i/g.res)/g.n-.5)-a.lng)/dx);
    split(row(g,a.lat),row(g,b.lat),g.h,j=>
      (Math.atan(Math.sinh(Math.PI*(1-2*(g.y+j/g.res)/g.n)))/rad-a.lat)/dy);
  }
  let peak=0;
  intervals(cuts,(t,fraction)=>{
    const code=levelAt(g,a.lng+dx*t,a.lat+dy*t);
    lengths[classes[code]]+=fraction*size;
    if(code<4)peak=Math.max(code,peak);
  });
  return {lengths,peak,missing:lengths.unknown>0,paris:lengths.paris>0};
}

const bounds=new WeakMap();
function polygons(layer) {
  if(!bounds.has(layer)){
    const parts=[];
    for(const g of layer)for(const rings of g.type==='Polygon'?[g.coordinates]:g.coordinates){
      let w=Infinity,e=-Infinity,s=Infinity,n=-Infinity;
      for(const [x,y] of rings[0]){
        w=Math.min(w,x);e=Math.max(e,x);s=Math.min(s,y);n=Math.max(n,y);
      }
      parts.push({w,s,e,n,geo:{type:'Polygon',coordinates:rings}});
    }
    bounds.set(layer,parts);
  }
  return bounds.get(layer);
}

// Intersections avec tous les anneaux. Une union par couche évite de
// compter deux fois les polygones superposés. Un contact ponctuel alerte
// sans créer de mètres. Une limite longée reste un contact à vérifier.
export function polygonExposure(a,b,size,layer) {
  if(!Array.isArray(layer))return {metres:null,contact:null};
  const subset=polygons(layer).filter(({w,s,e,n})=>Math.max(a.lng,b.lng)>=w &&
    Math.min(a.lng,b.lng)<=e && Math.max(a.lat,b.lat)>=s && Math.min(a.lat,b.lat)<=n);
  const cuts=[1],edges=[];
  const dx=b.lng-a.lng,dy=b.lat-a.lat,norm=Math.hypot(dx,dy);
  let contact=false,metres=0;
  for(const {geo} of subset)for(const ring of geo.coordinates) {
    for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const px=ring[j][0]-a.lng,py=ring[j][1]-a.lat;
      const ex=ring[i][0]-ring[j][0],ey=ring[i][1]-ring[j][1];
      if(ex===0&&ey===0)continue;
      const den=dx*ey-dy*ex;
      if(Math.abs(den)<=epsilon*norm*Math.hypot(ex,ey)) {
        if(Math.abs(px*dy-py*dx)>1e-13*norm)continue;
        const t=(px*dx+py*dy)/(norm*norm);
        const u=t+(ex*dx+ey*dy)/(norm*norm);
        const lo=Math.max(0,Math.min(t,u)),hi=Math.min(1,Math.max(t,u));
        if(lo<=hi){contact=true;cuts.push(lo,hi);edges.push([lo,hi]);}
        continue;
      }
      const t=(px*ey-py*ex)/den,u=(px*dy-py*dx)/den;
      if(t>=-epsilon&&t<=1+epsilon&&u>=-epsilon&&u<=1+epsilon) {
        contact=true;
        cuts.push(Math.max(0,Math.min(1,t)));
      }
    }
  }
  intervals(cuts,(t,fraction)=>{
    if(edges.some(([lo,hi])=>t>=lo&&t<=hi) ||
      subset.some(({geo})=>contains(geo,a.lng+dx*t,a.lat+dy*t)))metres+=size*fraction;
  });
  return {metres,contact:contact||metres>0};
}

export function groundSection(a,b,size,{argiles,carriere,gypse}) {
  const soil=clayProfile(a,b,size,argiles);
  // Les contours parisiens sont indépendants du masque raster de Paris.
  const q=polygonExposure(a,b,size,carriere);
  const g=polygonExposure(a,b,size,gypse);
  soil.lengths.carriere=q.metres;soil.lengths.gypse=g.metres;
  return {...soil,quarry:q.contact,gypsum:g.contact};
}
