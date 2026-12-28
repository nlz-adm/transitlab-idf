// Contrôle fonctionnel local. Les nombres saisis sont des cas artificiels,
// jamais des observations du prolongement du métro 1.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';

const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css',
  '.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain'};
let outage=false;
const server=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname;
    const file=path==='/beta/'?'beta/index.html':path.slice(1);
    if(!/^(assets|beta)\/[a-zA-Z0-9._/-]+$/.test(file)||file.includes('..'))throw Error();
    if(outage&&(/(argiles|carriere)\.txt$/.test(file)||file.includes('beta-sol/')))throw Error();
    const data=await readFile(new URL('../'+file,import.meta.url));
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(data);
  }catch{res.writeHead(404).end();}
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const root='http://127.0.0.1:'+server.address().port;
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  for(const width of [1366,375,320]){
    const page=await browser.newPage({viewport:{width,height:820},locale:'fr-FR'});
    const errors=[];
    page.on('response',r=>{if(r.status()>=400&&!outage)console.error(r.status(),r.url());});
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',route=>{
      const u=route.request().url();
      return u.startsWith(root+'/')?route.continue():route.abort();
    });
    page.setDefaultTimeout(15000);
    outage=width===320;
    const at=s=>page.locator(s);
    const field=n=>at('#report [name="'+n+'"]');
    const fill=async values=>{
      for(const [name,value] of Object.entries(values))await field(name).fill(String(value));
    };
    const choose=v=>field('variant').selectOption(v);
    const verdict=()=>at('[data-decision]').getAttribute('data-decision');
    const open=async selector=>{
      if(!await at(selector).evaluate(el=>el.open))await at(selector+' > summary').click();
    };
    const checkWidth=async()=>{
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('#report .simulator, #report .simulator *')]
        .filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+3&&!el.matches('input,select,option'))
        .map(el=>[el.tagName,el.className,el.scrollWidth-el.clientWidth,el.innerText.slice(0,40)]));
      assert.deepEqual(overflow,[]);
    };
    try{
      await page.goto(root+'/beta/',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>!!document.querySelector('#example')?.onclick);
      if(width<761)await at('#panelButton').click();
      await at('#example').click();
      await page.waitForFunction(()=>document.querySelector('[data-decision]')||/interrompu|indisponibles/.test(document.querySelector('#diagnosis').textContent),null,{timeout:30000});
      assert.ok(await at('[data-decision]').count());
      assert.equal(await verdict(),'automatic');
      assert.equal(await at('.auto-comparison tbody tr').count(),3);
      assert.match(await at('.estimate:not(.decision)').innerText(),/Sans barème/);
      if(!outage){
        assert.match(await at('.decision h3').innerText(),/Souterrain/);
        assert.match(await at('.decision').innerText(),/mailles bâties/);
        assert.match(await at('.auto-comparison .preferred').innerText(),/Souterrain/);
        assert.equal(await field('variant').inputValue(),'');
        assert.equal(await field('constructionTonnes').inputValue(),'');
      }else assert.match(await at('.decision').innerText(),/Comparaison partielle/);
      await checkWidth();
      if(outage) {
        assert.match(await at('#report').innerText(),/non renseignée/);
        assert.match(await at('#report').innerText(),/anciennes carrières n.d./);
        assert.deepEqual(errors,[]);
        console.log(width+' px · couches indisponibles signalées');continue;
      }
      await choose('surface');
      assert.match(await at('.decision h3').innerText(),/Souterrain/);
      await open('.dossier');
      await field('status').selectOption('compatible');
      await field('reviewed').check();
      await fill({evidence:'Avis fictif S',low:90,mid:100,high:110,costSource:'Devis fictif S'});
      await field('scope').check();
      await open('.dossier details');
      await fill({grade:4,maxGrade:3});
      assert.match(await at('.dossier').innerText(),/Pente hors limite/);
      await fill({grade:2});
      await open('.socioeco');await open('.balance-options');
      const inventory={kmLow:900000,netVehicleKm:1000000,kmHigh:1100000,constructionTonnes:1000,
        serviceTonnes:20,maintenanceTonnes:10,endTonnes:50,carbonSource:'Étude fictive'};
      await fill(inventory);
      assert.match(await at('.socioeco').innerText(),/évitées/);
      await choose('air');
      assert.equal(await field('netVehicleKm').inputValue(),'');
      assert.equal(await field('low').inputValue(),'');
      await field('status').selectOption('excluded');
      await fill({evidence:'Gabarit insuffisant, test A'});
      await choose('tunnel');
      await field('status').selectOption('compatible');await field('reviewed').check();
      await fill({evidence:'Avis fictif T',low:190,mid:200,high:210,costSource:'Devis fictif T'});
      await field('scope').check();
      assert.equal(await verdict(),'incomplete');
      await fill({...inventory,constructionTonnes:4500});
      assert.equal(await verdict(),'preferred');
      assert.match(await at('.decision h3').innerText(),/surface/);
      await fill({horizon:31});assert.equal(await verdict(),'basis');
      await fill({horizon:30,high:150});assert.equal(await verdict(),'incomplete');
      await fill({high:210,carShare:90,excludedShare:20});
      assert.equal(await verdict(),'incomplete');
      await fill({excludedShare:10});assert.equal(await verdict(),'preferred');
      await choose('surface');
      assert.equal(await field('constructionTonnes').inputValue(),'1000');
      assert.equal(await field('mid').inputValue(),'100');
      await fill({trafficOverride:10000,carShare:10,excludedShare:0,timeSavingOverride:5});
      assert.match(await at('.socioeco').innerText(),/VAN partielle/);
      await open('.profiles');
      await open('.parameters');
      await open('.socioeco > div > details:first-child');
      await checkWidth();
      await at('.balance-options button').click();
      assert.equal(await verdict(),'incomplete');
      assert.equal(await field('netVehicleKm').inputValue(),'');
      await choose('tunnel');assert.equal(await field('constructionTonnes').inputValue(),'4500');
      await at('#analyse').click();
      await at('[data-decision]').waitFor();
      assert.equal(await verdict(),'incomplete');
      assert.equal(await field('constructionTonnes').inputValue(),'4500');
      assert.deepEqual(errors,[]);
      console.log(width+' px · contrôle du tracé, des variantes et du bilan réussi');
    }catch(error){
      console.error({width,errors,diagnostic:await at('#diagnosis').textContent(),summary:(await at('#report').innerText()).slice(0,950)});
      throw error;
    }finally{await page.close();}
  }
}finally{
  await browser?.close();
  server.close();
}
