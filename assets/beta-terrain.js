// Grille IGN en coordonnées géographiques. Les mesures se rapportent aux centres des cellules.
export function unpackBand(encoded) {
  const values=Uint8Array.from(atob(encoded), c=>c.charCodeAt(0));
  if(values.length!==1440*290) throw Error('Bande IGN incomplète');
  for(let i=1;i<values.length;i++) if(i%1440) values[i]+=values[i-1];
  return values;
}
export function elevation(bands,x,y) {
  const col=(x-1.42)/.0015-.5, row=(49.26-y)/.001-.5;
  const i=Math.floor(col), j=Math.floor(row);
  if(i<0 || i>=1439 || j<0 || j>=1159) return null;
  const at=(a,b)=>bands?.[Math.floor(b/290)]?.[(b%290)*1440+a];
  const a=at(i,j), b=at(i+1,j), c=at(i,j+1), d=at(i+1,j+1);
  if(!(a&&b&&c&&d)) return null;
  const u=col-i, v=row-j;
  return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v;
}
function intersects(a,b,c,d) {
  const orient=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  return orient(a,b,c)*orient(a,b,d)<=0 && orient(c,d,a)*orient(c,d,b)<=0 &&
    [0,1].every(i=>Math.max(a[i],b[i])>=Math.min(c[i],d[i]) && Math.min(a[i],b[i])<=Math.max(c[i],d[i]));
}
export function crossings(water,a,b) {
  if(!water) return null;
  const names=new Set(), from=[a.lng,a.lat], to=[b.lng,b.lat];
  for(const {bbox:[w,s,e,n],geometry,properties} of water) {
    if(geometry.type!=='LineString' || !['river','canal'].includes(properties.waterway)) continue;
    if(Math.max(a.lng,b.lng)<w || Math.min(a.lng,b.lng)>e || Math.max(a.lat,b.lat)<s || Math.min(a.lat,b.lat)>n) continue;
    const points=geometry.coordinates;
    for(let i=1;i<points.length;i++) if(intersects(from,to,points[i-1],points[i])) {
      names.add(properties.name || 'Cours d’eau');break;
    }
  }
  return [...names];
}
export function profile({a,b,size},lookup,{bands,water}) {
  const count=Math.max(1,Math.ceil(size/100));
  const heights=[];
  let dense=0, measured=0;
  for(let i=0;i<=count;i++) {
    const t=i/count, x=a.lng+(b.lng-a.lng)*t, y=a.lat+(b.lat-a.lat)*t;
    heights.push(elevation(bands,x,y));
    const density=lookup(x,y)?.density;
    if(Number.isFinite(density)) {measured++; if(density>=10000) dense++;}
  }
  const span=Math.ceil(250*count/size);
  let grade=null;
  if(!heights.includes(null)) for(let i=span;i<=count;i++) {
    grade=Math.max(grade??0,100*Math.abs(heights[i]-heights[i-span])*count/(span*size));
  }
  return {heights,grade,water:crossings(water,a,b),dense:measured?dense/measured:null,coverage:measured/(count+1)};
}

// Les seuils traduisent des préférences exploratoires. Aucune validation technique.
export function insertion(segment,mode) {
  const {terrain:t,quarry,gypsum,peak,missing}=segment;
  const cave=quarry || gypsum;
  const warnings=[];
  if(cave) warnings.push('Carrières ou gypse repérés. Examiner les cavités pour toute solution, y compris les appuis et les accès.');
  if(peak===3) warnings.push('Argiles fortement exposées. Contrôler les fondations et les accès.');
  if(missing) warnings.push('Classe d’exposition manquante sur une partie du tracé.');
  const result=(type,reason)=>({type,reason,warnings});
  if(!t || t.coverage<.9 || !t.water || t.heights.includes(null))
    return result(null,'Données de terrain, d’eau ou de densité insuffisantes pour arbitrer.');
  const dense=t.dense>=.5, steep=t.grade>=4, river=t.water.length>0, tram=mode==='Tramway';
  if(t.grade===null) warnings.push('Tronçon trop court pour calculer la pente sur 250 m.');
  if(river && (!dense || tram)) return result('air','Franchissement de '+t.water.join(', ')+'. Étudier un pont localisé et ses rampes avant un viaduc continu.');
  if(dense && (!tram || steep || river))
    return result('tunnel','Secteur densément habité'+(river?' avec franchissement d’eau':steep?' et relief marqué':'')+'. Examiner une solution qui limite les emprises en surface.');
  if(steep) {
    const h=t.heights;
    const valley=h.some((z,i)=>z+8<h[0]+(h.at(-1)-h[0])*i/(h.length-1));
    return valley?result('air','Creux de terrain marqué. Tester un viaduc pour limiter les remblais.'):
      result('tunnel','Variation d’altitude marquée. Comparer un passage sous le relief à un détour en surface.');
  }
  if(t.grade===null) return result(null,'Étendre l’étude aux tronçons voisins avant de choisir le profil.');
  if(tram) return result('surface','Relief modéré sur ce tronçon. Vérifier la largeur de voirie, les carrefours et le partage avec les autres usages.');
  return result('surface','Relief modéré et densité plus faible. Vérifier la disponibilité d’un couloir ferroviaire intégralement séparé.');
}
