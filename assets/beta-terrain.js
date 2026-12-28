// Grille IGN en coordonnées géographiques. Les mesures se rapportent aux centres des cellules.
export function unpackBand(encoded) {
  const values=Uint8Array.from(atob(encoded), c=>c.charCodeAt(0));
  if(values.length!==1440*290) throw Error('Bande IGN incomplète');
  for(let i=1;i<values.length;i++) if(i%1440) values[i]+=values[i-1];
  return values;
}
export function elevation(bands,x,y) {
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  // Absorber l'erreur flottante au centre exact d'une maille, y compris au
  // bord d'une bande. Un voisin de poids nul n'a pas à être renseigné.
  const snap=v=>Math.abs(v-Math.round(v))<1e-8?Math.round(v):v;
  const col=snap((x-1.42)/.0015-.5), row=snap((49.26-y)/.001-.5);
  const i=Math.floor(col), j=Math.floor(row);
  if(i<0 || col>1439 || j<0 || row>1159) return null;
  const at=(a,b)=>bands?.[Math.floor(b/290)]?.[(b%290)*1440+a];
  const u=col-i, v=row-j;
  let z=0;
  for(const [a,b,weight] of [[i,j,(1-u)*(1-v)],[i+1,j,u*(1-v)],[i,j+1,(1-u)*v],[i+1,j+1,u*v]]) {
    if(weight===0)continue;
    const h=at(a,b);
    if(!h)return null;
    z+=h*weight;
  }
  return z;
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
  if(!Number.isFinite(size) || size<=0)throw Error('Longueur de profil invalide.');
  const count=Math.max(1,Math.ceil(size/100));
  const heights=[];
  let dense=0, measured=0;
  for(let i=0;i<=count;i++) {
    const t=i/count, x=a.lng+(b.lng-a.lng)*t, y=a.lat+(b.lat-a.lat)*t;
    heights.push(elevation(bands,x,y));
    const density=lookup(x,y)?.density;
    if(Number.isFinite(density)) {measured++; if(density>=10000) dense++;}
  }
  // Deux portées fixes, indépendantes du nombre de points du profil affiché.
  // Le premier et le dernier départ sont inclus pour conserver la symétrie.
  const at=d=>elevation(bands,a.lng+(b.lng-a.lng)*d/size,a.lat+(b.lat-a.lat)*d/size);
  function maxGrade(span){
    if(size<span || heights.includes(null))return null;
    const delta=size-span, steps=Math.ceil(delta/100);
    let max=0;
    for(let i=0;i<=steps;i++){
      const start=steps?i*delta/steps:0;
      const left=at(start),right=at(start+span);
      if(left===null||right===null)return null;
      max=Math.max(max,100*Math.abs(right-left)/span);
    }
    return max;
  }
  return {heights,grade:maxGrade(250),grade500:maxGrade(500),water:crossings(water,a,b),
    dense:measured?dense/measured:null,coverage:measured/(count+1)};
}

// Les observations de surface ne démontrent ni la constructibilité ni le
// profil longitudinal. Le calcul du devis doit garder ce choix explicite.
export function insertion(segment,mode) {
  const {terrain:t,quarry,gypsum,peak,missing,paris}=segment;
  const warnings=[];
  if(paris && (quarry===null||gypsum===null))warnings.push('Inventaire du PLU parisien incomplet. Consulter les cartes locales.');
  if(quarry || gypsum)warnings.push('Carrières ou gypse repérés. Examiner les cavités, les appuis et les accès pour chaque variante.');
  if(peak===3) warnings.push('Argiles fortement exposées. Contrôler les fondations et les accès.');
  if(missing) warnings.push('Classe d’exposition manquante sur une partie du tracé.');
  if(paris)warnings.push('Paris hors grille d’argiles. Les périmètres du PLU ne renseignent pas la profondeur.');
  if(!Array.isArray(t?.water))warnings.push('Données hydrographiques absentes.');
  else if(t.water.length)warnings.push('Intersection en plan avec '+t.water.join(', ')+'. Vérifier les niveaux et les ouvrages existants.');
  if(!t?.heights?.length || t.heights.includes(null))warnings.push('Profil du sol incomplet.');
  else if(!Number.isFinite(t.grade))warnings.push('Pente sur 250 m indisponible. Étendre ou compléter le profil.');
  else if(Number.isFinite(t.grade500))warnings.push('Sur 500 m, pente maximale du sol échantillonnée de '+t.grade500.toLocaleString('fr-FR',{maximumFractionDigits:1})+' %. La pente des voies reste à étudier.');
  if(!(t?.coverage>=1))warnings.push('Densité partiellement renseignée.');
  const reason=mode==='Tramway'?
    'Vérifier la largeur disponible, les carrefours, les rampes et les réseaux enterrés.':
    'Comparer emprises, rampes, profondeurs de gare et ouvrages sur un profil ferroviaire continu.';
  return {type:null,reason,warnings};
}
