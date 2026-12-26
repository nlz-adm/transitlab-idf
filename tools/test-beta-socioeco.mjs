import assert from 'node:assert/strict';
import test from 'node:test';
import {projectHistory} from '../assets/beta-balance.js';
import {
  annuityFactor,
  computeSocioEco,
  estimateTimeSaving,
  internalRateOfReturn,annualIRR,priceFactor,
  socioDefaults,
} from '../assets/beta-socioeco.js';

test('annuityFactor gère taux nul et taux positif', () => {
  assert.equal(annuityFactor(0, 30), 30);
  const pv = annuityFactor(4.5, 30);
  assert.ok(pv > 16.2 && pv < 16.4, `attendu ~16.29, obtenu ${pv}`);
  assert.equal(annuityFactor(4.5, 0), 0);
});

test('internalRateOfReturn distingue taux négatif et absence de solution', () => {
  assert.equal(internalRateOfReturn(100, 0, 30), null);
  assert.equal(internalRateOfReturn(100, -5, 30), null);
  const negative=internalRateOfReturn(100, 2, 30);
  assert.ok(negative<0 && Math.abs(2*annuityFactor(negative,30)-100)<1e-6);
  assert.equal(internalRateOfReturn(300,10,30),0);
  const tri = internalRateOfReturn(100, 10, 30);
  assert.ok(tri !== null && Math.abs(tri - 9.307) < 0.05, `attendu ~9.31%, obtenu ${tri}`);
  // Vérifier que la VAN s'annule au TRI trouvé
  const npvAtTri = 10 * annuityFactor(tri, 30) - 100;
  assert.ok(Math.abs(npvAtTri) < 1e-4, `VAN au TRI devrait être nulle, obtenu ${npvAtTri}`);
});

test('estimateTimeSaving pondère les flux et borne les gains négatifs à 0', () => {
  assert.deepEqual(estimateTimeSaving(null), { minutes: null, sampleCount: 0, positiveCount: 0, pairCount: 0, source: 'none' });
  const commutes = {
    studies: [
      {
        out: [
          { n: 300, route: { gain: 10 } },
          { n: 100, route: { gain: 2 } },
          { n: 200, route: { gain: -4 } }, // doit être borné à 0 (trajet existant toujours dispo)
          { n: 500, route: null },
        ],
        inc: [{ n: 400, route: { gain: 5 } }],
      },
    ],
  };
  const res = estimateTimeSaving(commutes);
  assert.equal(res.source, 'gtfs');
  assert.equal(res.sampleCount, 4);
  assert.equal(res.positiveCount, 3);
  // (300*10 + 100*2 + 200*0 + 400*5) / (300+100+200+400) = 5200 / 1000 = 5.2
  assert.equal(res.minutes, 5.2);
});

test('computeSocioEco calcule OPEX, heures économisées, CO2 évité, VAN et BCR', () => {
  const cfg = {
    ...socioDefaults('Metro'),
    horizon: 30,
    discountRate: 4.5,
    operatingDays: 300,
    opexPerKm: 4,
    opexPerStop: 0.5,
    valueOfTime: 16,
    carShare: 20,
    netVehicleKm: 18000000,
    trafficOverride:60000,excludedShare:0,constructionTonnes:0,endTonnes:0,maintenanceTonnes:0,
    carCo2: 200,
    serviceTonnes:216,
    carbonPrice: 256,
    timeSavingOverride: 6,
  };
  const out = computeSocioEco({
    lengthMeters: 5000,
    lengthFactor: 100,
    stopCount: 4,
    capex: { low: 800, mid: 1000, high: 1200 },
    dailyTrips: { low: 40000, mid: 60000, high: 80000 },
    commutes: null,
    cfg,
  });
  assert.ok(out);
  assert.equal(out.timeSource, 'manual');
  assert.equal(out.effectiveKm, 5);
  // OPEX = 5*4 + 4*0.5 = 22 M€/an
  assert.equal(out.mid.annualOpexM, 22);
  // 18 millions de voyages dont 20 % venant de la voiture, sans durée routière.
  assert.equal(out.mid.hoursSaved,1440000);
  assert.ok(Math.abs(out.mid.annualTimeBenefitM-23.04)<1e-9);
  // 18 M véhicules-km évités saisis, 216 t de service données en entrée.
  assert.equal(out.mid.carTonnes,3600);
  assert.equal(out.mid.serviceTonnes,216);
  assert.equal(out.mid.annualCo2Tonnes,3384);
  assert.ok(Math.abs(out.mid.annualCo2BenefitM-3384*256/1e6)<1e-9);
  // Cohérence low <= mid <= high pour la VAN
  assert.ok(out.low.vanM < out.mid.vanM && out.mid.vanM < out.high.vanM);
  assert.ok(out.mid.bcr !== null && out.mid.vanPerEuro !== null);
});

test('computeSocioEco renvoie null si le trafic manque', () => {
  assert.equal(computeSocioEco({
    lengthMeters: 2000,
    stopCount: 2,
    capex: { low: 100, mid: 150, high: 200 },
    dailyTrips: null,
    commutes: null,
    cfg: socioDefaults('Tramway'),
  }), null);
});

const manual={trafficOverride:15000,excludedShare:0,carShare:10,netVehicleKm:3000000,serviceTonnes:50,
  constructionTonnes:0,maintenanceTonnes:5,endTonnes:0};
const scenario=(options={},extra={})=>computeSocioEco({
  lengthMeters:4000,lengthFactor:100,stopCount:3,capex:{low:600,mid:800,high:1000},
  dailyTrips:{low:10000,mid:15000,high:20000},commutes:null,
  cfg:{...socioDefaults('Metro'),...manual,...options},...extra
});
test('Une relation entre communes ne reçoit pas de poids supplémentaire à chaque arrêt',()=>{
  const journey=(code,gain,n=150)=>({point:{code},n,route:{gain}});
  const r=estimateTimeSaving({studies:[
    {out:[journey('B',10),journey('C',0),journey('D',null)]},
    {out:[journey('B',5)]},{inc:[journey('A',15)]}
  ]},['A','A','B']);
  assert.equal(r.sampleCount,2);
  assert.equal(r.pairCount,3);
  assert.equal(r.minutes,5);
});
test('Un gain manquant laisse les émissions et les charges disponibles sans donner de verdict',()=>{
  const m=scenario().mid;
  assert.equal(m.hoursSaved,null);
  assert.equal(m.vanM,null);
  assert.ok(m.annualOpexM>0 && m.annualCo2Tonnes>0);
  const known=scenario({timeSavingOverride:0}).mid;
  assert.equal(known.hoursSaved,0);
  assert.ok(known.vanM<0);
});
test('Sans report automobile le surcroît ferroviaire est un coût, même à taux nul',()=>{
  const m=scenario({carShare:0,netVehicleKm:0,discountRate:0,timeSavingOverride:0}).mid;
  assert.ok(m.annualCo2Tonnes<0);
  assert.equal(m.bcr,0);
  assert.ok(Math.abs(m.vanM-(-800-30*m.annualOpexM+m.pvCo2M))<1e-8);
});
test('Compensation carbone, horizon et coût initial des travaux',()=>{
  const base=scenario({timeSavingOverride:9}).mid;
  const debt=base.annualCo2Tonnes*4;
  const withDebt=scenario({timeSavingOverride:9,constructionTonnes:debt,carbonPrice:263}).mid;
  assert.equal(withDebt.carbonPayback,4);
  assert.ok(Math.abs(base.vanM-withDebt.vanM-debt*263/1e6)<1e-8);
  assert.equal(scenario({constructionTonnes:null}).mid.horizonTonnes,null);
  assert.equal(withDebt.horizonTonnes,base.annualCo2Tonnes*30-debt);
  assert.equal(scenario({carShare:0,netVehicleKm:0,constructionTonnes:100}).mid.carbonPayback,null);
});
test('Le seuil de minutes correspond bien à une VAN nulle',()=>{
  const required=scenario().mid.thresholdMin;
  const m=scenario({timeSavingOverride:required}).mid;
  assert.ok(Math.abs(m.vanM)<1e-7 && Math.abs(m.bcr-1)<1e-8);
  assert.ok(Math.abs(m.triPct-3.2)<1e-7);
});
test('Un trafic saisi prime sur les estimations manquantes, y compris zéro',()=>{
  const s=scenario({trafficOverride:0,netVehicleKm:0},{dailyTrips:null});
  assert.equal(s.high.annualTrips,0);
  assert.equal(s.mid.hoursSaved,0);
  assert.equal(s.mid.annualCo2Tonnes,-55);
  assert.ok(s.mid.vanM<0);
});
test('Le comparatif retire les tracés modifiés et respecte chaque projet',()=>{
  const lines=['A','B'].map(id=>({id,title:id,stops:[{name:'Départ'},{name:'Arrivée'}]}));
  const history=projectHistory(()=>lines);
  assert.equal(history(lines[0],{radius:800}).length,1);
  const both=history(lines[1],{radius:500});
  assert.deepEqual(both.map(l=>l.radius),[800,500]);
  lines[0].stops[1].lat=49;
  assert.equal(history(lines[1],{radius:1000}).length,1);
});
test('Chaque mode garde ses paramètres, un coût par arrêt de 0,08 reste saisissable',()=>{
  for(const mode of ['Metro','Tramway','RER','Transilien']){
    const cfg=socioDefaults(mode);
    const m=scenario({...cfg,...manual,opexPerKm:cfg.opexPerKm??3,timeSavingOverride:6,opexPerStop:.08}).mid;
    assert.ok(Number.isFinite(m.bcr));
    assert.equal(m.opexStopsM,.24);
    assert.ok(m.annualOpexM>0 && m.serviceTonnes>0);
  }
});

test('Aucune annualisation automatique sur validations ou relation isolée',()=>{
  const commutes={studies:[{out:[{n:100,route:{gain:8}}]}]};
  assert.equal(scenario({trafficOverride:null},{commutes}),null);
  assert.equal(scenario({},{commutes}).mid.vanM,null);
  for(const field of Object.keys(manual)){
    const output=scenario({timeSavingOverride:7,[field]:null});
    assert.equal(output?.mid.vanM??null,null,field);
  }
  assert.equal(scenario({timeSavingOverride:7},{capex:null}).mid.vanM,null);
  assert.equal(scenario({timeSavingOverride:7,opexPerKm:null}).mid.vanM,null);
});
test('Exclusions distinctes, pertes de temps et valeur terminale sans double compte',()=>{
  assert.equal(scenario({carShare:51,excludedShare:50}),null);
  const m=scenario({excludedShare:20,timeSavingOverride:-4,constructionTonnes:100,endTonnes:500}).mid;
  assert.equal(m.hoursSaved,-203000);
  assert.equal(m.triPct,null);
  assert.equal(m.horizonTonnes,30*m.annualCo2Tonnes-600);
  assert.ok(Math.abs(m.vanM-(-800-100*263/1e6+(m.annualTimeBenefitM-m.annualOpexM)*annuityFactor(3.2,30)+m.annualCo2BenefitM*30-500*263/1e6))<1e-8);
  assert.equal(m.pvBenefitsM-m.pvCostsM,m.vanM);
  assert.equal(scenario({carShare:0,netVehicleKm:0}).mid.carTonnes,0);
  assert.equal(scenario({serviceTonnes:-40,carShare:0,netVehicleKm:0}).mid.annualCo2Tonnes,35);
});

test('Le trafic de personnes ne crée jamais des kilomètres supprimés',()=>{
  const base={carShare:15,timeSavingOverride:8,netVehicleKm:null};
  const u=scenario(base).mid;
  assert.ok(u.hoursSaved>0);
  assert.equal(u.carTonnes,null);
  assert.equal(u.carbonPayback,null);
  assert.equal(u.vanM,null);
  assert.equal(scenario({...base,netVehicleKm:0}).mid.annualCo2Tonnes,-55);
  assert.equal(scenario({...base,netVehicleKm:-1000000}).mid.annualCo2Tonnes,-214);
  for(const carShare of [0,20,100])assert.equal(scenario({carShare,netVehicleKm:1000000}).mid.carTonnes,159);
});
test('Prix carbone en euros constants, plateau et actualisation sans double comptage',()=>{
  assert.equal(priceFactor(0),1);
  assert.equal(priceFactor(60),1.032**35);
  const a=scenario({timeSavingOverride:10,endTonnes:2000}).mid;
  assert.ok(Math.abs(a.pvCo2M-30*a.annualCo2BenefitM)<1e-9);
  assert.ok(Math.abs(a.pvTerminalM-.526)<1e-9);
  assert.equal(annualIRR(100,[120,-1,50]),null);
  assert.ok(Math.abs(annualIRR(100,[110])-10)<1e-9);
  assert.equal(scenario({constructionTonnes:1e6}).mid.carbonPayback,null);
  const b=scenario({timeSavingOverride:10,endTonnes:2000,discountRate:0}).mid;
  assert.equal(b.horizonTonnes,a.horizonTonnes);
  assert.ok(b.pvTerminalM>a.pvTerminalM);
});
