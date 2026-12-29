// Dimensionnement minimal du service : fréquence de pointe, temps de cycle,
// parc de rames avec réserve, et ordres de grandeur matériel roulant et
// dépôt issus de docs/MATERIEL_ROULANT_DEPOTS.md. Jamais additionnés au
// coût d'infrastructure, bases de prix hétérogènes signalées à l'affichage.
export const serviceDefaults={
  Metro:{headwayMin:5,speedKmh:28,turnaroundMin:4,train:[7.8,12],depotPerTrain:2.6,
    trainNote:'rame de 6 voitures à 1,3–2,0 M€/voiture'},
  Tramway:{headwayMin:6,speedKmh:18,turnaroundMin:4,train:[2.6,3.5],depotPerTrain:2,
    trainNote:'rame urbaine de 32 à 45 m'},
  RER:{headwayMin:10,speedKmh:45,turnaroundMin:8,train:[14,18],depotPerTrain:5.23,
    trainNote:'rame deux niveaux de 104 à 130 m, prix récurrent'},
  Transilien:{headwayMin:15,speedKmh:50,turnaroundMin:8,train:[14,18],depotPerTrain:5.23,
    trainNote:'rame deux niveaux de 104 à 130 m, prix récurrent'}
};
export function servicePlan({lengthM,mode,headwayMin,speedKmh,reservePct=15,branches=1}={}) {
  const d=serviceDefaults[mode];
  if(!d||!(lengthM>0))return null;
  const headway=headwayMin>0?headwayMin:d.headwayMin;
  const speed=speedKmh>0?speedKmh:d.speedKmh;
  const oneWayMin=lengthM/1000/speed*60;
  const cycleMin=2*oneWayMin+2*d.turnaroundMin;
  const inService=Math.max(1,Math.ceil(cycleMin/headway));
  const reserve=Math.max(1,Math.ceil(inService*reservePct/100));
  const fleet=inService+reserve;
  return {headwayMin:headway,speedKmh:speed,turnaroundMin:d.turnaroundMin,
    oneWayMin,cycleMin,inService,reserve,fleet,
    trainsPerHour:60/headway,
    branches:Math.max(1,branches|0),
    branchHeadwayMin:headway*Math.max(1,branches|0),
    rollingStock:[fleet*d.train[0],fleet*d.train[1]],
    depotCapacity:fleet*d.depotPerTrain,
    trainNote:d.trainNote};
}
