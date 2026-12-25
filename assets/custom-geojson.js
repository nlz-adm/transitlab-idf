export const VALID_MODES = ['Metro', 'RER', 'Transilien', 'Tramway'];
export const GEOJSON_SCHEMA_VERSION = 2;

export function isValidCoord(lng, lat) {
  const x = Number(lng);
  const y = Number(lat);
  return Number.isFinite(x) && Number.isFinite(y) && x >= -180 && x <= 180 && y >= -90 && y <= 90;
}

export function normalizeMode(line) {
  const explicit = String(line?.mode || '');
  const title = String(line?.title || line?.name || '');
  if (VALID_MODES.includes(explicit)) {
    if (/^(?:RER)\b/i.test(title)) return 'RER';
    if (/^(?:TRAIN|TRANSILIEN)\b/i.test(title)) return 'Transilien';
    if (/^(?:TRAM(?:WAY)?|T)\s*\d/i.test(title)) return 'Tramway';
    return explicit;
  }
  if (/^(?:RER)\b/i.test(title)) return 'RER';
  if (/^(?:TRAIN|TRANSILIEN)\b/i.test(title)) return 'Transilien';
  if (/^(?:TRAM(?:WAY)?|T)\s*\d/i.test(title)) return 'Tramway';
  return 'Metro';
}

function readTariffZone(stop) {
  return stop?.tariffZone ?? stop?.fareZone ?? stop?.zone_id ?? stop?.zone ?? null;
}

export function serializeStop(stop, fallbackName = 'Arrêt') {
  const zone = readTariffZone(stop);
  const out = {
    name: String(stop?.name || fallbackName),
    lat: Number(stop.lat),
    lng: Number(stop.lng),
  };
  if (zone != null) out.tariffZone = zone;
  if (stop?.stationKey) {
    out.stationKey = String(stop.stationKey);
    out.stationNames = Array.isArray(stop.stationNames) ? stop.stationNames.map(String) : [];
    out.stationLines = Array.isArray(stop.stationLines) ? stop.stationLines.map(String) : [];
  }
  return out;
}

export function sanitizeBranches(branches, stopCount, maxStops = 240, warnings = null) {
  if (!Array.isArray(branches) || stopCount < 1) return [];
  const result = [];
  const usedIds = new Set();
  for (let i = 0; i < branches.length; i++) {
    const branch = branches[i];
    if (!branch || typeof branch !== 'object' || !Array.isArray(branch.stops)) {
      warnings?.push(`Embranchement ${i + 1} ignoré (format invalide).`);
      continue;
    }
    const validStops = branch.stops
      .filter((stop) => stop && isValidCoord(stop.lng, stop.lat))
      .slice(0, maxStops)
      .map((stop, idx) => serializeStop(stop, `Arrêt ${idx + 1}`));
    if (!validStops.length) {
      if (branch.stops.length) warnings?.push(`Embranchement ${i + 1} ignoré (aucun arrêt valide).`);
      continue;
    }
    const rawFrom = Number(branch.fromIndex);
    const clampedFrom = Number.isInteger(rawFrom)
      ? Math.min(Math.max(0, rawFrom), stopCount - 1)
      : Math.min(Math.max(0, Math.floor(Number.isFinite(rawFrom) ? rawFrom : 0)), stopCount - 1);
    if (Number.isFinite(rawFrom) && clampedFrom !== rawFrom) {
      warnings?.push(`Point de bifurcation de l’embranchement ${i + 1} ajusté à l’arrêt ${clampedFrom + 1}.`);
    }
    let id = typeof branch.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(branch.id) ? branch.id : `b${i + 1}`;
    while (usedIds.has(id)) id += `_${i + 1}`;
    usedIds.add(id);
    result.push({ id, fromIndex: clampedFrom, stops: validStops });
  }
  return result;
}

export function countExportableBranches(lines) {
  if (!Array.isArray(lines)) return 0;
  let total = 0;
  for (const line of lines) {
    const mainCount = Array.isArray(line?.stops) ? line.stops.length : 0;
    if (mainCount < 2) continue;
    total += sanitizeBranches(line.branches, mainCount).length;
  }
  return total;
}

function buildMainLineFeature(line, extraProperties = {}) {
  const stops = (Array.isArray(line?.stops) ? line.stops : []).filter((stop) => stop && isValidCoord(stop.lng, stop.lat));
  const branches = sanitizeBranches(line?.branches, stops.length);
  const properties = {
    schemaVersion: GEOJSON_SCHEMA_VERSION,
    name: String(line?.title || 'Ligne personnalisée'),
    color: /^#[0-9a-f]{6}$/i.test(line?.color) ? line.color : '#314f88',
    mode: normalizeMode(line),
    stopNames: stops.map((s, i) => String(s.name || `Arrêt ${i + 1}`)),
    connections: stops.map((s) => (s.stationKey ? {
      key: String(s.stationKey),
      names: Array.isArray(s.stationNames) ? s.stationNames.map(String) : [],
      lines: Array.isArray(s.stationLines) ? s.stationLines.map(String) : [],
    } : null)),
    tariffZones: stops.map(readTariffZone),
    ...extraProperties,
  };
  if (line?.extension !== undefined) properties.extension = line.extension;
  if (branches.length) properties.branches = branches;
  return {
    type: 'Feature',
    properties,
    geometry: {
      type: 'LineString',
      coordinates: stops.map((s) => [Number(s.lng), Number(s.lat)]),
    },
  };
}

export function buildLinesGeoJson(lines) {
  const features = (Array.isArray(lines) ? lines : [])
    .filter((line) => Array.isArray(line?.stops) && line.stops.filter((s) => s && isValidCoord(s.lng, s.lat)).length > 1)
    .map((line) => buildMainLineFeature(line));
  return { type: 'FeatureCollection', features };
}

export function buildLineTraceGeoJson(line) {
  const stops = (Array.isArray(line?.stops) ? line.stops : []).filter((stop) => stop && isValidCoord(stop.lng, stop.lat));
  const mode = normalizeMode(line);
  const color = /^#[0-9a-f]{6}$/i.test(line?.color) ? line.color : '#314f88';
  const lineFeature = buildMainLineFeature(line, {
    kind: 'tracé de ligne',
    stopCount: stops.length,
  });
  const branches = lineFeature.properties.branches || [];
  const branchLineFeatures = branches.map((branch) => {
    const fork = stops[branch.fromIndex];
    const pathStops = [fork, ...branch.stops];
    return {
      type: 'Feature',
      properties: {
        kind: 'embranchement',
        parentLine: lineFeature.properties.name,
        branchId: branch.id,
        fromIndex: branch.fromIndex,
        color,
        mode,
        stopNames: pathStops.map((s, i) => String(s.name || `Arrêt ${i + 1}`)),
      },
      geometry: {
        type: 'LineString',
        coordinates: pathStops.map((s) => [Number(s.lng), Number(s.lat)]),
      },
    };
  });
  const stationFeatures = stops.map((stop, index) => ({
    type: 'Feature',
    properties: {
      name: String(stop.name || `Arrêt ${index + 1}`),
      order: index + 1,
      stationKey: stop.stationKey || null,
      stationNames: Array.isArray(stop.stationNames) ? stop.stationNames.map(String) : [],
      lines: Array.isArray(stop.stationLines) ? stop.stationLines.map(String) : [],
      tariffZone: readTariffZone(stop),
    },
    geometry: { type: 'Point', coordinates: [Number(stop.lng), Number(stop.lat)] },
  }));
  const branchStationFeatures = branches.flatMap((branch) => branch.stops.map((stop, index) => ({
    type: 'Feature',
    properties: {
      kind: 'arrêt d’embranchement',
      parentLine: lineFeature.properties.name,
      branchId: branch.id,
      name: String(stop.name || `Arrêt ${index + 1}`),
      order: index + 1,
      stationKey: stop.stationKey || null,
      stationNames: Array.isArray(stop.stationNames) ? stop.stationNames.map(String) : [],
      lines: Array.isArray(stop.stationLines) ? stop.stationLines.map(String) : [],
      tariffZone: readTariffZone(stop),
    },
    geometry: { type: 'Point', coordinates: [Number(stop.lng), Number(stop.lat)] },
  })));
  return {
    type: 'FeatureCollection',
    features: [lineFeature, ...branchLineFeatures, ...stationFeatures, ...branchStationFeatures],
  };
}

export function parseLinesGeoJson(data, options = {}) {
  const {
    maxStops = 240,
    fallbackTitle = 'Ligne importée',
    makeId = () => 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
  } = options;
  if (!data || typeof data !== 'object') {
    throw new Error('Fichier GeoJSON invalide.');
  }
  const features = data.type === 'FeatureCollection'
    ? (Array.isArray(data.features) ? data.features : null)
    : [data];
  if (!features) {
    throw new Error('Propriété features invalide dans la FeatureCollection.');
  }
  const imported = [];
  const warnings = [];
  for (const feature of features) {
    if (!feature || typeof feature !== 'object') continue;
    if (feature.properties?.kind === 'embranchement') continue;
    if (feature.geometry?.type !== 'LineString' || !Array.isArray(feature.geometry.coordinates) || feature.geometry.coordinates.length < 2) {
      continue;
    }
    const rawCoords = feature.geometry.coordinates.slice(0, maxStops);
    const names = Array.isArray(feature.properties?.stopNames) ? feature.properties.stopNames : [];
    const connections = Array.isArray(feature.properties?.connections) ? feature.properties.connections : [];
    const zones = Array.isArray(feature.properties?.tariffZones)
      ? feature.properties.tariffZones
      : (Array.isArray(feature.properties?.fareZones) ? feature.properties.fareZones : []);
    const stops = [];
    for (let i = 0; i < rawCoords.length; i++) {
      const coord = rawCoords[i];
      if (!Array.isArray(coord) || !isValidCoord(coord[0], coord[1])) continue;
      const connection = connections[i];
      const zone = zones[i];
      stops.push({
        name: String(names[i] || `Arrêt ${stops.length + 1}`),
        lat: Number(coord[1]),
        lng: Number(coord[0]),
        ...(zone != null ? { tariffZone: zone } : {}),
        ...(connection?.key ? {
          stationKey: String(connection.key),
          stationNames: Array.isArray(connection.names) ? connection.names.map(String) : [],
          stationLines: Array.isArray(connection.lines) ? connection.lines.map(String) : [],
        } : {}),
      });
    }
    if (stops.length < 2) continue;
    const rawBranches = feature.properties?.branches;
    const branches = sanitizeBranches(rawBranches, stops.length, maxStops, warnings);
    const line = {
      id: makeId(),
      title: String(feature.properties?.name || feature.properties?.title || fallbackTitle),
      color: /^#[0-9a-f]{6}$/i.test(feature.properties?.color) ? feature.properties.color : '#314f88',
      mode: VALID_MODES.includes(feature.properties?.mode) ? feature.properties.mode : 'Metro',
      stops,
      ...(branches.length ? { branches } : {}),
    };
    imported.push({ line, extension: feature.properties?.extension });
  }
  if (!imported.length) {
    throw new Error('Aucune ligne LineString trouvée.');
  }
  return { imported, warnings };
}
