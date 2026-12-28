// © contributeurs OpenStreetMap, ODbL 1.0, extrait Geofabrik 01/01/2026.
// Une cellule ne décrit ni la parcelle, ni le gabarit disponible en hauteur.
const N=2048,DX=.00011,DY=.000072;
const east=111320*Math.cos(48.85*Math.PI/180),north=111320;
export const cell=Math.max(east*DX,north*DY);
const key=(i,j)=>i+'-'+j;

export function decodeTile(data,i,j) {
  if(!Array.isArray(data)||data[0]!==i||data[1]!==j||typeof data[2]!=='string')throw Error('Tuile de bâti incorrecte');
  const str=atob(data[2]),bytes=new Uint8Array(str.length);
  for(let k=0;k<str.length;k++)bytes[k]=str.charCodeAt(k);
  if(bytes.length!==N*N/8)throw Error('Bâti incomplet');
  return bytes;
}

function walk(segment,visit) {
  const {a,b,size}=segment;
  const dx=b.lng-a.lng,dy=b.lat-a.lat;
  const steps=Math.ceil(size/(cell/2));
  const ux=-dy*north/size*cell/east,uy=dx*east/size*cell/north;
  for(let n=0;n<steps;n++){
    const t=(n+.5)/steps;
    visit([-1,0,1].map(side=>[Math.floor((a.lng+t*dx+side*ux-1.4)/DX),
      Math.floor((a.lat+t*dy+side*uy-48.1)/DY)]),size/steps);
  }
}

export function inspectBuildings(segment,lookup) {
  let sampled=0,axis=0,persistent=0,longest=0,run=0;
  walk(segment,(points,length)=>{
    const hit=points.map(([x,y])=>lookup(x,y));
    if(hit.some(x=>x==null)){run=0;return;}
    sampled+=length;
    if(hit[1])axis+=length;
    if(hit.every(Boolean)){
      run+=length;persistent+=length;
      longest=Math.max(longest,run);
    }else run=0;
  });
  return {axis,persistent,longest,complete:sampled>=segment.size-1e-5};
}

// Charger exclusivement les tuiles traversées. Une erreur n'est pas assimilée à du terrain libre.
export async function inspectCorridor(segments,read) {
  // Limite de calcul pour les imports manifestement disproportionnés.
  // Une analyse partielle reste visible en cas de dépassement.
  if(segments.reduce((n,s)=>n+s.size,0)>2_000_000)return;
  const needed=new Map();
  for(const s of segments)walk(s,points=>{
    for(const [x,y] of points){
      const i=Math.floor(x/N),j=Math.floor(y/N);
      if(i>=0&&i<10&&j>=0&&j<8)needed.set(key(i,j),[i,j]);
    }
  });
  const tiles=new Map(),queue=[...needed];
  async function load(){
    while(queue.length){
      const [k,[i,j]]=queue.pop();
      try{
        const data=await read('./beta-sol/'+k+'.txt');
        tiles.set(k,decodeTile(data,i,j));
      }catch{ /* couverte partiellement, à signaler */ }
    }
  }
  await Promise.all(Array.from({length:Math.min(4,queue.length)},load));
  function lookup(x,y) {
    const tile=tiles.get(key(Math.floor(x/N),Math.floor(y/N)));
    if(!tile)return null;
    const pos=(y%N)*N+x%N;
    return !!(tile[pos>>3]&(128>>(pos%8)));
  }
  for(const segment of segments)segment.built=inspectBuildings(segment,lookup);
}
