import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {unpackBand,elevation,profile,insertion} from '../assets/beta-terrain.js';

const center=(i,j)=>[1.42+.0015*(i+.5),49.26-.001*(j+.5)];
const bands=[0,1,2,3].map(n=>unpackBand(JSON.parse(gunzipSync(Buffer.from(
  readFileSync(new URL('../assets/etudes/relief-'+n+'.txt',import.meta.url),'ascii'),'base64')))));

test('Les cellules valides du bord restent lisibles sans extrapoler hors de la grille',()=>{
  const edge=[new Uint8Array(1440*290),null,null,new Uint8Array(1440*290)];
  edge[0][1440*289+10]=40;
  edge[3][1440*290-1]=70;
  assert.equal(elevation(edge,...center(10,289)),40);
  assert.equal(elevation(edge,...center(10,289.1)),null);
  assert.equal(elevation(edge,...center(1439,1159)),70);
  assert.equal(elevation(edge,...center(1439.001,1159)),null);
  assert.equal(elevation(edge,NaN,48.5),null);
});

test('Chaque centre de maille restitue exactement la valeur stockée, même près des cellules absentes',t=>{
  let n=0,previousMissing=0;
  for(let j=0;j<1160;j++)for(let i=0;i<1440;i++){
    const expected=bands[Math.floor(j/290)][(j%290)*1440+i]||null;
    const [x,y]=center(i,j);
    const value=elevation(bands,x,y);
    if(value!==expected)assert.fail('Centre incohérent '+i+','+j);
    if(!value)continue;
    n++;
    // V7, 7d3861f. L'interpolation exigeait quatre cellules même sur un centre.
    const u=Math.floor((x-1.42)/.0015-.5),v=Math.floor((49.26-y)/.001-.5);
    const at=(a,b)=>bands[Math.floor(b/290)]?.[(b%290)*1440+a];
    if(u<0||u>=1439||v<0||v>=1159||!(at(u,v)&&at(u+1,v)&&at(u,v+1)&&at(u+1,v+1)))previousMissing++;
  }
  assert.equal(n,981025);
  assert.equal(previousMissing,10219);
  t.diagnostic('Centres valides non restitués avant correction · '+previousMissing+' sur '+n+'. Après correction · 0.');
});

test('Fenêtres exactes de 250 et 500 m, pente constante et symétrie du tracé',()=>{
  const synthetic=[new Uint8Array(1440*290)];
  // Le segment fictif de 650 m parcourt 6,5 pas. Chaque pas gagne 3 m.
  for(let i=0;i<8;i++)synthetic[0][1440*50+100+i]=20+i*3;
  const point=i=>{const [lng,lat]=center(i,50);return {lng,lat};};
  const again=(x,y,n)=>profile({a:point(x),b:point(y),size:n},()=>({density:10000}),{bands:synthetic,water:[]});
  for(const p of [again(100,106.5,650),again(106.5,100,650)]){
    assert.ok(Math.abs(p.grade-3)<1e-8);
    assert.ok(Math.abs(p.grade500-3)<1e-8);
  }
  assert.equal(again(100,102,200).grade,null);
  assert.equal(again(100,103,300).grade500,null);
  assert.ok(Math.abs(again(100,102.5,250).grade-3)<1e-8);
  synthetic[0][1440*50+101]=0;
  assert.equal(again(100,106.5,650).grade,null);
});

test('Une variation localisée est décrite à deux échelles au lieu de choisir un ouvrage',()=>{
  const synthetic=[new Uint8Array(1440*290)];
  for(let i=0;i<=6;i++)synthetic[0][i]=[10,10,10,40,10,10,10][i];
  const a={lng:center(0,0)[0],lat:center(0,0)[1]},b={...a,lng:center(6,0)[0]};
  const terrain=profile({a,b,size:600},()=>({density:0}),{bands:synthetic,water:[]});
  assert.equal(terrain.grade500,0);
  // Fenêtre 87,5–337,5 m. Le sommet à 300 m ne coïncide pas avec une extrémité.
  assert.ok(Math.abs(terrain.grade-7.5)<1e-8);
  assert.equal(insertion({terrain},'Metro').type,null);
});

test('Une densité, une exposition ou une rivière ne suffisent jamais à choisir une insertion',()=>{
  for(const mode of ['Metro','Tramway','Transilien','RER']){
    for(const grade of [null,1,4,8])for(const dense of [0,.5,1])for(const water of [null,[],['Seine']]){
      const terrain={grade,heights:[30,10,32],coverage:1,water,dense};
      const response=insertion({terrain,missing:true,quarry:true,peak:3},mode);
      assert.equal(response.type,null);
      assert.match(response.warnings.join(' '),/manquante/);
      if(water?.length)assert.match(response.warnings.join(' '),/Seine/);
      if(!water)assert.match(response.warnings.join(' '),/hydrographiques absentes/);
    }
  }
});
