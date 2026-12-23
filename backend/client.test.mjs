import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import index from '../assets/prim-stations.json' with {type:'json'};

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const app=read('assets/map-app.js');
const code=app.slice(app.indexOf('function stationDetails('),app.indexOf('async function loadCommuneGeometry('));
const name='Châtelet';
const stop={properties:{name,line:'METRO 1'},geometry:{coordinates:[2.345803,48.859287]}};
const apiBase='https://transitlab-idf-api.transitlab-idf.workers.dev';

test('La carte complète et la carte simplifiée utilisent le Worker sans identifiants client',()=>{
 const full=read('carte-interactive-ile-de-france.html'), lite=read('carte-idf-propre.html');
 for(const page of [full,lite])assert.ok(page.includes(apiBase));
 for(const file of [app,full,lite])assert.doesNotMatch(file,/onyourmap|tomtomKey|api\.tomtom\.com|appKey=|PRIM_API_KEY|TOMTOM_API_KEY/i);
 assert.ok(app.includes('.setContent(stationDetails('));
});
function popup(enabled,features=[stop]){
 const calls=[];
 const document={createElement(tag){
  return {tag,children:[],closest(){return null;},setAttribute(){},
   add(item){this.value??=item.value;this.children.push(item);},
   append(...children){this.children.push(...children);}};
 }};
 const fn=runInNewContext(code+'\nstationDetails',{
  apiBase,apiReady:Promise.resolve({passages:enabled}),stationIndex:null,document,
  Option:class{constructor(text,value){this.text=text;this.value=value;}},
  AbortSignal,fetch:async url=>{
   calls.push(url);
   if(url.startsWith('assets/'))return Response.json(index);
   return Response.json({departures:[{at:'2026-01-03T19:00:00Z',expected:true,destination:'Vincennes'}]});
  }
 });
 const [,select,button,info]=fn(name,features).children;
 return {select,button,info,calls};
}
test('Châtelet, consultation uniquement au clic, horaires en heure de Paris',async()=>{
 const {calls,button,info}=popup(true);
 assert.equal(calls.length,0);
 await button.onclick();
 assert.deepEqual(calls,['assets/prim-stations.json?v=1',apiBase+'/v1/passages/42587']);
 assert.match(info.children[0].textContent,/20:00 · Vincennes/);
 assert.equal(button.disabled,false);
});
test('Plusieurs zones, aucune requête facturable avant le choix',async()=>{
 const rer={properties:{name:'Châtelet-Les Halles',line:'RER A'},geometry:{coordinates:[2.347013,48.861822]}};
 const {calls,select,button}=popup(true,[stop,rer]);
 await button.onclick();
 assert.equal(select.hidden,false);
 assert.equal(calls.length,1);
 select.value='45102';select.onchange();await button.onclick();
 assert.equal(calls[1],apiBase+'/v1/passages/45102');
});
test('Aucune requête PRIM pour un arrêt non identifié ou un service désactivé',async()=>{
 const off=popup(false);
 await off.button.onclick();
 assert.equal(off.calls.length,0);
 const unknown=popup(true,[{...stop,properties:{name:'Autre',line:'METRO 1'}}]);
 await unknown.button.onclick();
 assert.equal(unknown.calls.length,1);
 assert.match(unknown.info.textContent,/Aucune zone/);
});
