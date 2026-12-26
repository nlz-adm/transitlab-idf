// Montants en millions d’euros constants. Sources et périmètre dans docs/SOCIO_ECO.md.
const modes = {
  // Seuls deux repères de charges directes. Les installations sont déjà comprises.
  Metro:{opexPerKm:2.69}, Tramway:{opexPerKm:2.19}
};

export function socioDefaults(mode) {
  return {opexPerKm:null,opexPerStop:0,...modes[mode],
    horizon:30,discountRate:3.2,operatingDays:290,
    valueOfTime:15.18,carbonPrice:263,
    carShare:null,excludedShare:null,tripLengthKm:null,carCo2:114,
    serviceTonnes:null,maintenanceTonnes:null,constructionTonnes:null,endTonnes:null,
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

export function operatingCosts({lengthMeters,lengthFactor=100,stopCount,cfg}) {
  if(![lengthMeters,lengthFactor,stopCount].every(nonnegative))return {annualOpexM:null};
  const effectiveKm=lengthMeters*lengthFactor/100000;
  if(![cfg.opexPerKm,cfg.opexPerStop].every(nonnegative))return {effectiveKm,annualOpexM:null};
  const opexTrackM=effectiveKm*cfg.opexPerKm;
  const opexStopsM=stopCount*cfg.opexPerStop;
  return {effectiveKm,opexTrackM,opexStopsM,annualOpexM:opexTrackM+opexStopsM};
}
const nonnegative=x=>Number.isFinite(x)&&x>=0;

function evaluateCase(capexM,costs,cfg) {
  const {trafficOverride:dailyTrips,carShare,excludedShare,serviceTonnes,maintenanceTonnes,
    constructionTonnes,endTonnes,horizon,discountRate,valueOfTime,carbonPrice,timeSavingOverride}=cfg;
  const {annualOpexM}=costs;
  const annualTrips=dailyTrips*cfg.operatingDays;
  const carTrips=annualTrips===0?0:nonnegative(carShare)?annualTrips*carShare/100:null;
  const comparableTrips=annualTrips===0 || carShare===100?0:
    carTrips!==null && nonnegative(excludedShare)?annualTrips*(100-carShare-excludedShare)/100:null;
  const hoursSaved=comparableTrips===0?0:comparableTrips!==null && Number.isFinite(timeSavingOverride)?
    comparableTrips*timeSavingOverride/60:null;
  const annualTimeBenefitM=hoursSaved===null?null:hoursSaved*valueOfTime/1e6;
  // Émissions différentielles de l'offre (y compris les autres TC), à service donné.
  const carTonnes=carTrips===0?0:carTrips!==null&&nonnegative(cfg.tripLengthKm)&&nonnegative(cfg.carCo2)?
    carTrips*cfg.tripLengthKm*cfg.carCo2/1e6:null;
  const annualCo2Tonnes=carTonnes!==null && Number.isFinite(serviceTonnes)&&Number.isFinite(maintenanceTonnes)?
    carTonnes-serviceTonnes-maintenanceTonnes:null;
  const annualCo2BenefitM=annualCo2Tonnes===null?null:annualCo2Tonnes*carbonPrice/1e6;
  const carbonPayback=nonnegative(constructionTonnes)&&annualCo2Tonnes>0?
    constructionTonnes/annualCo2Tonnes:null;
  const horizonTonnes=annualCo2Tonnes!==null && nonnegative(constructionTonnes) && nonnegative(endTonnes)?
    annualCo2Tonnes*horizon-constructionTonnes-endTonnes:null;
  const values={...costs,capexM,dailyTrips,annualTrips,carTrips,comparableTrips,carTonnes,serviceTonnes,
    maintenanceTonnes,annualCo2Tonnes,annualCo2BenefitM,carbonPayback,horizonTonnes,hoursSaved,annualTimeBenefitM,
    thresholdMin:null,vanM:null,bcr:null,triPct:null,vanPerEuro:null,paybackYears:null};
  if(horizonTonnes===null || !nonnegative(annualOpexM) || !nonnegative(capexM))return values;
  const upfrontM=capexM+constructionTonnes*carbonPrice/1e6;
  const terminalM=endTonnes*carbonPrice/1e6;
  const pvTerminalM=terminalM/(1+discountRate/100)**horizon;
  const pvFactor=annuityFactor(discountRate,horizon);
  const requiredTimeM=(upfrontM+pvTerminalM)/pvFactor+annualOpexM-annualCo2BenefitM;
  if(comparableTrips>0 && valueOfTime>0)values.thresholdMin=Math.max(0,requiredTimeM*60e6/comparableTrips/valueOfTime);
  if(hoursSaved===null)return values;
  const annualBenefitM=annualTimeBenefitM+annualCo2BenefitM;
  const annualNetM=annualBenefitM-annualOpexM;
  const pvOpexM=annualOpexM*pvFactor,pvTimeM=annualTimeBenefitM*pvFactor,pvCo2M=annualCo2BenefitM*pvFactor;
  const pvBenefitsM=Math.max(0,pvTimeM)+Math.max(0,pvCo2M);
  const pvCostsM=upfrontM+pvOpexM+pvTerminalM+Math.max(0,-pvTimeM)+Math.max(0,-pvCo2M);
  const vanM=pvBenefitsM-pvCostsM;
  return {...values,upfrontM,pvTerminalM,pvOpexM,pvCo2M,pvCostsM,annualBenefitM,annualNetM,pvTimeM,pvBenefitsM,vanM,
    vanPerEuro:capexM>0?vanM/capexM:null,bcr:pvCostsM>0?pvBenefitsM/pvCostsM:null,
    // Flux final distinct, potentiellement un second changement de signe.
    triPct:terminalM===0?internalRateOfReturn(upfrontM,annualNetM,horizon):null,
    paybackYears:terminalM===0 && annualNetM>0 && annualNetM*horizon>=upfrontM?upfrontM/annualNetM:null};
}

export function computeSocioEco(input) {
  const {capex,cfg}=input;
  if(![cfg.trafficOverride,cfg.valueOfTime,cfg.carbonPrice,cfg.discountRate].every(nonnegative)
    || !Number.isInteger(cfg.operatingDays)||cfg.operatingDays<1||cfg.operatingDays>366
    || !Number.isInteger(cfg.horizon)||cfg.horizon<1||cfg.horizon>100
    || [cfg.carShare,cfg.excludedShare].some(v=>v!=null&&(!nonnegative(v)||v>100))
    || (cfg.carShare??0)+(cfg.excludedShare??0)>100)return null;
  const costs=operatingCosts(input);
  const choice=price=>evaluateCase(capex?.[price]??capex?.mid??null,costs,cfg);
  return {effectiveKm:costs.effectiveKm,stopCount:input.stopCount,timeSavingMin:cfg.timeSavingOverride,
    timeSource:Number.isFinite(cfg.timeSavingOverride)?'manual':'none',
    low:choice('high'),mid:choice('mid'),high:choice('low')};
}
