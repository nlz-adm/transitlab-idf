// Entry point: load the modern vector basemap adapter before the Leaflet app.
function loadScript(src){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=src;
    script.crossOrigin='anonymous';
    script.onload=resolve;
    script.onerror=()=>reject(new Error('Chargement impossible : '+src));
    document.head.appendChild(script);
  });
}
async function loadVectorMap(){
  if(!window.maplibregl)await loadScript('https://cdn.jsdelivr.net/npm/maplibre-gl@5.6.1/dist/maplibre-gl.js');
  if(!window.MapLibreGLLeaflet?.maplibreGL)await loadScript('https://cdn.jsdelivr.net/npm/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js');
}
const start=async()=>{
  try{await loadVectorMap()}catch(error){console.warn('TransitLab: fond vectoriel indisponible, utilisation du fond de secours.',error)}
  import('./map-app.js?v=idf-train-tracking-20261217-v8').catch((error)=>{
    const map=document.getElementById('map');
    if(!map)return;
    map.textContent='Impossible de charger le moteur de la carte. '+(error?.message||'');
    map.style.cssText='padding:24px;color:#a42c36;font:13px system-ui';
    console.error('TransitLab map boot:',error);
  });
};
if('requestIdleCallback'in window)window.requestIdleCallback(start,{timeout:180});else window.setTimeout(start,0);
