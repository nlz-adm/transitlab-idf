// Pré-bilan socio-économique exploratoire pour l'atelier bêta.
// Tous les paramètres restent modifiables. Voir docs/SOCIO_ECO.md.

const OPEX_DEFAULTS = {
  Tramway: { perKm: 1.8, perStop: 0.08, tripLengthKm: 3.0, railCo2: 3.3 },
  Metro: { perKm: 4.5, perStop: 0.6, tripLengthKm: 4.0, railCo2: 3.8 },
  RER: { perKm: 3.8, perStop: 0.8, tripLengthKm: 8.0, railCo2: 5.0 },
  Transilien: { perKm: 2.8, perStop: 0.4, tripLengthKm: 10.0, railCo2: 5.0 },
};

export function socioDefaults(mode) {
  const m = OPEX_DEFAULTS[mode] || OPEX_DEFAULTS.Metro;
  return {
    horizon: 30,
    discountRate: 4.5,       // Repère pratique France Stratégie / rapport É. Quinet (2013)
    operatingDays: 285,      // Conversion jour ouvré -> an (ordre de grandeur IDF)
    opexPerKm: m.perKm,      // M€ HT / km / an (hypothèse modifiable)
    opexPerStop: m.perStop,  // M€ HT / arrêt / an (hypothèse modifiable)
    valueOfTime: 16,         // € / heure (hypothèse urbaine modifiable)
    carShare: 15,            // % de voyages reportés depuis la voiture (modifiable)
    tripLengthKm: m.tripLengthKm,
    carCo2: 193,             // gCO2e / voyageur-km (voiture thermique moyenne, modifiable)
    railCo2: m.railCo2,      // gCO2e / voyageur-km (mode ferré électrique, modifiable)
    carbonPrice: 256,        // € / tCO2e (VAC 2025, France Stratégie / Quinet mars 2025)
    timeSavingOverride: null // null = utiliser le gain moyen GTFS si disponible, sinon 0 min
  };
}

export function annuityFactor(ratePct, years) {
  const n = Number(years);
  const r = Number(ratePct) / 100;
  if (!Number.isFinite(n) || n <= 0) return 0;
  if (!Number.isFinite(r) || r === 0) return n;
  return (1 - Math.pow(1 + r, -n)) / r;
}

export function internalRateOfReturn(capex, annualNet, years) {
  if (!Number.isFinite(capex) || capex <= 0) return null;
  if (!Number.isFinite(annualNet) || annualNet <= 0) return null;
  if (!Number.isFinite(years) || years <= 0) return null;
  if (annualNet * years <= capex) return null;
  let low = 0;
  let high = 2; // 200 % / an
  const npv = (rate) => annualNet * ((1 - Math.pow(1 + rate, -years)) / rate) - capex;
  while (high < 64 && npv(high) > 0) high *= 2;
  if (npv(high) > 0) return null;
  for (let i = 0; i < 64; i++) {
    const mid = (low + high) / 2;
    if (mid === 0) break;
    if (npv(mid) > 0) low = mid;
    else high = mid;
  }
  return ((low + high) / 2) * 100;
}

export function estimateTimeSaving(commutes) {
  const studies = commutes?.studies;
  if (!Array.isArray(studies) || !studies.length) {
    return { minutes: 0, sampleCount: 0, source: 'none' };
  }
  let weightedSum = 0;
  let weightTotal = 0;
  let sampleCount = 0;
  let positiveCount = 0;
  for (const study of studies) {
    for (const dir of ['out', 'inc']) {
      for (const item of study?.[dir] || []) {
        const gain = item?.route?.gain;
        if (!Number.isFinite(gain)) continue;
        const clamped = Math.max(0, Math.min(60, gain));
        const weight = Number.isFinite(item.n) && item.n > 0 ? item.n : 1;
        weightedSum += clamped * weight;
        weightTotal += weight;
        sampleCount++;
        if (clamped > 0) positiveCount++;
      }
    }
  }
  if (!sampleCount || weightTotal <= 0) {
    return { minutes: 0, sampleCount: 0, source: 'none' };
  }
  return {
    minutes: Math.round((weightedSum / weightTotal) * 10) / 10,
    sampleCount,
    positiveCount,
    source: 'gtfs',
  };
}

function evaluateCase({ capexM, dailyTrips, effectiveKm, stopCount, timeSavingMin, cfg }) {
  const opexTrackM = effectiveKm * cfg.opexPerKm;
  const opexStopsM = stopCount * cfg.opexPerStop;
  const annualOpexM = opexTrackM + opexStopsM;
  const annualTrips = dailyTrips * cfg.operatingDays;
  const hoursSaved = annualTrips * (timeSavingMin / 60);
  const annualTimeBenefitM = (hoursSaved * cfg.valueOfTime) / 1e6;
  const avoidedKgPerCarTrip = Math.max(0, cfg.carCo2 - cfg.railCo2) * cfg.tripLengthKm / 1000;
  const annualCo2Tonnes = (annualTrips * (cfg.carShare / 100) * avoidedKgPerCarTrip) / 1000;
  const annualCo2BenefitM = (annualCo2Tonnes * cfg.carbonPrice) / 1e6;
  const annualBenefitM = annualTimeBenefitM + annualCo2BenefitM;
  const annualNetM = annualBenefitM - annualOpexM;

  const pvFactor = annuityFactor(cfg.discountRate, cfg.horizon);
  const pvOpexM = annualOpexM * pvFactor;
  const pvTimeM = annualTimeBenefitM * pvFactor;
  const pvCo2M = annualCo2BenefitM * pvFactor;
  const pvBenefitsM = pvTimeM + pvCo2M;
  const pvCostsM = capexM + pvOpexM;
  const vanM = pvBenefitsM - pvCostsM;
  const vanPerEuro = capexM > 0 ? vanM / capexM : null;
  const bcr = pvCostsM > 0 ? pvBenefitsM / pvCostsM : null;
  const triPct = internalRateOfReturn(capexM, annualNetM, cfg.horizon);
  const paybackYears = annualNetM > 0 ? capexM / annualNetM : null;

  return {
    capexM,
    dailyTrips,
    annualTrips,
    opexTrackM,
    opexStopsM,
    annualOpexM,
    hoursSaved,
    annualTimeBenefitM,
    annualCo2Tonnes,
    annualCo2BenefitM,
    annualBenefitM,
    annualNetM,
    pvOpexM,
    pvTimeM,
    pvCo2M,
    pvBenefitsM,
    pvCostsM,
    vanM,
    vanPerEuro,
    bcr,
    triPct,
    paybackYears,
  };
}

export function computeSocioEco({ lengthMeters, lengthFactor = 110, stopCount, capex, dailyTrips, commutes, cfg }) {
  if (!capex || !Number.isFinite(capex.mid) || !dailyTrips || !Number.isFinite(dailyTrips.mid)) {
    return null;
  }
  const effectiveKm = (Math.max(0, Number(lengthMeters) || 0) / 1000) * (Number(lengthFactor) / 100);
  const stops = Math.max(0, Number(stopCount) || 0);
  const inferred = estimateTimeSaving(commutes);
  const hasManual = Number.isFinite(cfg.timeSavingOverride);
  const timeSavingMin = hasManual ? Math.max(0, cfg.timeSavingOverride) : inferred.minutes;
  const timeSource = hasManual ? 'manual' : inferred.source;

  const base = { effectiveKm, stopCount: stops, timeSavingMin, cfg };
  return {
    effectiveKm,
    stopCount: stops,
    timeSavingMin,
    timeSource,
    timeSampleCount: inferred.sampleCount,
    low: evaluateCase({ ...base, capexM: capex.high, dailyTrips: dailyTrips.low }),
    mid: evaluateCase({ ...base, capexM: capex.mid, dailyTrips: dailyTrips.mid }),
    high: evaluateCase({ ...base, capexM: capex.low, dailyTrips: dailyTrips.high }),
  };
}
