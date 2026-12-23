// Format de projet de l’édition autonome. Les coordonnées GeoJSON sont en longitude, latitude.
'use strict';
const Projet = (() => {
  const max = 200;
  const modes = ['Metro','Tramway','Transilien','RER'];
  const attribution = 'Gares éventuellement reprises d’Île-de-France Mobilités, 21 décembre 2026, Licence Ouverte 2.0.';
  const label = (value, fallback) => typeof value === 'string' && value.trim()
    ? value.trim().replace(/[\x00-\x1f]/g,' ').slice(0,70) : fallback;
  const color = x => /^#[0-9a-f]{6}$/i.test(x) ? x : '#2456d2';
  const empty = () => ({name:'Ma ligne',mode:'Metro',color:'#2456d2',stops:[]});
  function read(data, draft=false) {
    const list = data?.type==='FeatureCollection' ? data.features : [data];
    if (!Array.isArray(list) || list.length!==1 || list[0]?.geometry?.type!=='LineString')
      throw Error('Sélectionnez un seul tracé GeoJSON de type LineString.');
    const {geometry,properties}=list[0], p=properties || {}, coords=geometry.coordinates;
    if (!Array.isArray(coords) || coords.length>max || (!draft && coords.length<2))
      throw Error('Le tracé doit contenir de 2 à 200 points.');
    const stops = coords.map((c,i)=>{
      if (!Array.isArray(c) || !Number.isFinite(c[0]) || !Number.isFinite(c[1])
          || c[0]<0 || c[0]>5 || c[1]<47 || c[1]>51)
        throw Error('Point '+(i+1)+' invalide ou hors de la zone couverte.');
      return {name:label(p.stopNames?.[i],'Arrêt '+(i+1)),lat:c[1],lng:c[0]};
    });
    return {name:label(p.name || p.title,'Ma ligne'), mode:modes.includes(p.mode)?p.mode:'Metro', color:color(p.color), stops};
  }
  function exportLine(l) {
    return {type:'FeatureCollection',features:[{type:'Feature',
      properties:{name:label(l.name,'Ma ligne'),color:color(l.color),mode:l.mode,stopNames:l.stops.map((s,i)=>label(s.name,'Arrêt '+(i+1))),attribution},
      geometry:{type:'LineString',coordinates:l.stops.map(s=>[s.lng,s.lat])}}]};
  }
  const xml = str=>str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  function plan(l) {
    const {properties:p}=exportLine(l).features[0];
    const end=104+(l.stops.length-1)*38, height=end+78;
    return [
      '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="'+height+'" viewBox="0 0 1024 '+height+'">',
      '<rect width="100%" height="100%" fill="white"/><g font-family="system-ui,sans-serif" fill="#152952">',
      '<text x="30" y="31" font-size="14">TransitLab Île-de-France · Projet · '+xml(p.mode)+'</text>',
      '<text x="30" y="66" font-size="22" font-weight="bold">'+xml(p.name)+'</text>',
      '<path stroke="'+p.color+'" stroke-width="9" d="M44 104V'+end+'"/>',
      ...p.stopNames.map((name,i)=>'<circle cx="44" cy="'+(104+i*38)+'" r="7" stroke="#142747" stroke-width="3" fill="white"/><text x="67" y="'+(110+i*38)+'" font-size="17">'+xml(name)+'</text>'),
      '<text x="30" y="'+(end+54)+'" font-size="13">'+xml(attribution)+'</text></g></svg>'
    ].join('\n');
  }
  return {empty,read,exportLine,plan,max};
})();
if (typeof module !== 'undefined') module.exports=Projet;
