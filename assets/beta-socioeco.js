// Montants en millions d’euros constants. Sources et périmètre dans docs/SOCIO_ECO.md.
const modes = {
  // Les repères M13 et T2 incluent déjà les installations fixes.
  Metro:      {opexPerKm:2.69, opexPerStop:0, railCo2:4.3},
  Tramway:    {opexPerKm:2.19, opexPerStop:0, railCo2:3.8},
  RER:        {opexPerKm:3.8, opexPerStop:0.8, railCo2:4.9},
  Transilien: {opexPerKm:2.8, opexPerStop:0.4, railCo2:4.9}
};

export function socioDefaults(mode) {
  return {...(modes[mode]||modes.Metro),
    horizon:30,discountRate:3.2,operatingDays:290,
    valueOfTime:15.18,carbonPrice:263,
    carShare:10,tripLengthKm:10,carCo2:114,
    railShare:60,constructionTonnes:null,
    timeSavingOverride:null,trafficOverride:null
  };
}

export function annuityFactor(ratePct,years) {
  if(!Number.isFinite(years)||years<=0)return 0;
  const r=ratePct/100;
  return r===0?years:-Math.expm1(-years*Math.log1p(r))/r;
}

// Un seul décaissement initial, puis des flux annuels constants.
// Le taux peut être négatif même si le solde de chaque année est positif.
export function internalRateOfReturn(capex,annualNet,years) {
  if(![capex,annualNet,years].every(v=>Number.isFinite(v)&&v>0))return null;
  if(annualNet*years===capex)return 0;
  let low=-100,high=100;
  while(annualNet*annuityFactor(high,years)>capex)high*=2;
  for(let i=0;i<80;i++) {
    const mid=(low+high)/2;
    if(annualNet*annuityFactor(mid,years)>capex)low=mid;
    else high=mid;
  }
  return (low+high)/2;
}

// Une relation dirigée entre deux communes n'apporte son poids Insee qu'une fois.
// La moyenne de ses différents points d'accès conserve les gains nuls.
export function estimateTimeSaving(commutes,zones=[]) {
  const groups=new Map();
  for(const [i,s] of (commutes?.studies||[]).entries()) {
    for(const dir of ['out','inc'])for(const [j,item] of (s?.[dir]||[]).entries()){
      if(!Number.isFinite(item.n)||item.n<=0)continue;
      const local=zones[i]||s.market?.name;
      const other=item.point?.code||s.market?.[dir]?.[j]?.[0];
      const key=local && other?(dir==='out'?local+'>'+other:other+'>'+local):[i,dir,j].join('/');
      if(!groups.has(key))groups.set(key,{weight:item.n,sum:0,count:0});
      const g=groups.get(key),gain=item.route?.gain;
      if(!Number.isFinite(gain))continue;
      g.sum+=Math.max(0,Math.min(60,gain));
      g.count++;
    }
  }
  let sum=0,weight=0,sampleCount=0,positiveCount=0;
  for(const g of groups.values()) {
    if(!g.count)continue;
    sum+=g.weight*g.sum/g.count;
    weight+=g.weight;
    sampleCount++;
    if(g.sum>0)positiveCount++;
  }
  return {minutes:weight?sum/weight:null,sampleCount,positiveCount,
    pairCount:groups.size,source:weight?'gtfs':'none'};
}

export function operatingCosts({lengthMeters,lengthFactor=110,stopCount,cfg}) {
  const effectiveKm=Math.max(0,lengthMeters)*lengthFactor/100000;
  const opexTrackM=effectiveKm*cfg.opexPerKm;
  const opexStopsM=Math.max(0,stopCount)*cfg.opexPerStop;
  return {effectiveKm,opexTrackM,opexStopsM,annualOpexM:opexTrackM+opexStopsM};
}

function evaluateCase({capexM,dailyTrips,costs,timeSavingMin,cfg}) {
  const {annualOpexM,effectiveKm}=costs;
  const annualTrips=dailyTrips*cfg.operatingDays;
  const carTrips=annualTrips*cfg.carShare/100;
  const comparableTrips=annualTrips-carTrips;
  const hoursSaved=comparableTrips===0?0:timeSavingMin===null?null:comparableTrips*timeSavingMin/60;
  const annualTimeBenefitM=hoursSaved===null?null:hoursSaved*cfg.valueOfTime/1e6;
  const carTonnes=carTrips*cfg.tripLengthKm*cfg.carCo2/1e6;
  const railKm=effectiveKm*cfg.railShare/100;
  const railTonnes=annualTrips*railKm*cfg.railCo2/1e6;
  const annualCo2Tonnes=carTonnes-railTonnes;
  const annualCo2BenefitM=annualCo2Tonnes*cfg.carbonPrice/1e6;
  const carbonDebt=cfg.constructionTonnes;
  const carbonPayback=carbonDebt==null?null:carbonDebt===0?0:annualCo2Tonnes>0?carbonDebt/annualCo2Tonnes:null;
  const horizonTonnes=carbonDebt==null?null:annualCo2Tonnes*cfg.horizon-carbonDebt;
  const upfrontM=capexM+(carbonDebt??0)*cfg.carbonPrice/1e6;
  const pvFactor=annuityFactor(cfg.discountRate,cfg.horizon);
  const pvOpexM=annualOpexM*pvFactor,pvCo2M=annualCo2BenefitM*pvFactor;
  // Un surcroît d'émissions figure au dénominateur du ratio, sans double compte.
  const pvCostsM=upfrontM+pvOpexM+Math.max(0,-pvCo2M);
  const requiredTimeM=Math.max(0,upfrontM/pvFactor+annualOpexM-annualCo2BenefitM);
  const thresholdMin=comparableTrips>0 && cfg.valueOfTime>0
    ?requiredTimeM*60e6/comparableTrips/cfg.valueOfTime:null;
  const values={...costs,capexM,upfrontM,dailyTrips,annualTrips,carTrips,comparableTrips,
    railKm,carTonnes,railTonnes,annualCo2Tonnes,annualCo2BenefitM,carbonPayback,horizonTonnes,
    hoursSaved,annualTimeBenefitM,pvOpexM,pvCo2M,pvCostsM,thresholdMin};
  if(hoursSaved===null)return {...values,vanM:null,bcr:null,triPct:null,vanPerEuro:null,paybackYears:null};
  const annualBenefitM=annualTimeBenefitM+annualCo2BenefitM;
  const annualNetM=annualBenefitM-annualOpexM;
  const pvTimeM=annualTimeBenefitM*pvFactor;
  const pvBenefitsM=pvTimeM+Math.max(0,pvCo2M);
  const vanM=pvBenefitsM-pvCostsM;
  return {...values,annualBenefitM,annualNetM,pvTimeM,pvBenefitsM,vanM,
    vanPerEuro:capexM>0?vanM/capexM:null,bcr:pvCostsM>0?pvBenefitsM/pvCostsM:null,
    triPct:internalRateOfReturn(upfrontM,annualNetM,cfg.horizon),
    paybackYears:annualNetM>0 && annualNetM*cfg.horizon>=upfrontM?upfrontM/annualNetM:null};
}

export function computeSocioEco(input) {
  const {capex,dailyTrips,commutes,zones,cfg}=input;
  const daily=Number.isFinite(cfg.trafficOverride)?cfg.trafficOverride:dailyTrips?.mid;
  if(!Number.isFinite(capex?.mid)||!Number.isFinite(daily)||daily<0)return null;
  const costs=operatingCosts(input);
  const inferred=estimateTimeSaving(commutes,zones);
  const manual=Number.isFinite(cfg.timeSavingOverride);
  const timeSavingMin=manual?Math.max(0,cfg.timeSavingOverride):inferred.minutes;
  const choice=(price,traffic)=>evaluateCase({capexM:capex[price]??capex.mid,
    dailyTrips:cfg.trafficOverride??dailyTrips?.[traffic]??daily,costs,timeSavingMin,cfg});
  return {effectiveKm:costs.effectiveKm,stopCount:input.stopCount,timeSavingMin,
    timeSource:manual?'manual':inferred.source,timeSampleCount:inferred.sampleCount,pairCount:inferred.pairCount,
    low:choice('high','low'),mid:choice('mid','mid'),high:choice('low','high')};
}
