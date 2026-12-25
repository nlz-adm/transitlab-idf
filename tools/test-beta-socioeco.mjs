import assert from 'node:assert/strict';
import test from 'node:test';
import {
  annuityFactor,
  computeSocioEco,
  estimateTimeSaving,
  internalRateOfReturn,
  socioDefaults,
} from '../assets/beta-socioeco.js';

test('annuityFactor gère taux nul et taux positif', () => {
  assert.equal(annuityFactor(0, 30), 30);
  const pv = annuityFactor(4.5, 30);
  assert.ok(pv > 16.2 && pv < 16.4, `attendu ~16.29, obtenu ${pv}`);
  assert.equal(annuityFactor(4.5, 0), 0);
});

test('internalRateOfReturn converge et retourne null si non rentable', () => {
  assert.equal(internalRateOfReturn(100, 0, 30), null);
  assert.equal(internalRateOfReturn(100, -5, 30), null);
  assert.equal(internalRateOfReturn(100, 2, 30), null);
  const tri = internalRateOfReturn(100, 10, 30);
  assert.ok(tri !== null && Math.abs(tri - 9.307) < 0.05, `attendu ~9.31%, obtenu ${tri}`);
  // Vérifier que la VAN s'annule au TRI trouvé
  const npvAtTri = 10 * annuityFactor(tri, 30) - 100;
  assert.ok(Math.abs(npvAtTri) < 1e-4, `VAN au TRI devrait être nulle, obtenu ${npvAtTri}`);
});

test('estimateTimeSaving pondère les flux et borne les gains négatifs à 0', () => {
  assert.deepEqual(estimateTimeSaving(null), { minutes: 0, sampleCount: 0, source: 'none' });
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
    tripLengthKm: 5,
    carCo2: 200,
    railCo2: 4,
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
  // Voyages/an = 60 000 * 300 = 18 000 000 ; 6 min = 0.1 h -> 1 800 000 h/an
  assert.equal(out.mid.hoursSaved, 1800000);
  // Valeur temps = 1.8e6 * 16 / 1e6 = 28.8 M€/an
  assert.ok(Math.abs(out.mid.annualTimeBenefitM - 28.8) < 1e-9);
  // CO2 : 18e6 * 0.2 * (196 * 5 / 1000) / 1000 = 3 528 tCO2e/an
  assert.ok(Math.abs(out.mid.annualCo2Tonnes - 3528) < 1e-6);
  // Valeur CO2 = 3528 * 256 / 1e6 = 0.903168 M€/an
  assert.ok(Math.abs(out.mid.annualCo2BenefitM - 0.903168) < 1e-9);
  // Cohérence low <= mid <= high pour la VAN
  assert.ok(out.low.vanM < out.mid.vanM && out.mid.vanM < out.high.vanM);
  assert.ok(out.mid.bcr !== null && out.mid.vanPerEuro !== null);
});

test('computeSocioEco renvoie null si le budget ou le trafic manque', () => {
  assert.equal(computeSocioEco({
    lengthMeters: 2000,
    stopCount: 2,
    capex: { low: 100, mid: 150, high: 200 },
    dailyTrips: null,
    commutes: null,
    cfg: socioDefaults('Tramway'),
  }), null);
});
