// Compare each TransitLab stop on a line to the IDFM "emplacement-des-gares-idf" export.
// Read-only. A missing match is a lead for review, not a proposed correction.
'use strict';

const { readFileSync } = require('node:fs');
const { gunzipSync } = require('node:zlib');
const { join } = require('node:path');

function readJson(path) {
  const bytes = readFileSync(path);
  const data = bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes;
  return JSON.parse(data.toString('utf8').replace(/^\uFEFF/, ''));
}

function stationKey(feature, lineField, nameField) {
  const line = feature?.properties?.[lineField];
  const name = feature?.properties?.[nameField];
  const coords = feature?.geometry?.coordinates;
  if (typeof line !== 'string' || !line.trim() || typeof name !== 'string' || !name.trim()
      || feature?.geometry?.type !== 'Point' || !Array.isArray(coords)
      || !Number.isFinite(coords[0]) || !Number.isFinite(coords[1])
      || Math.abs(coords[0]) > 180 || Math.abs(coords[1]) > 90) {
    throw new Error(`Point invalide ou champs ${lineField} et ${nameField} absents.`);
  }
  return JSON.stringify([line, name, +coords[0].toFixed(6), +coords[1].toFixed(6)]);
}

function compareStations(network, reference) {
  if (!Array.isArray(network?.stations) || !network.stations.length
      || reference?.type !== 'FeatureCollection'
      || !Array.isArray(reference.features) || !reference.features.length) {
    throw new Error('Un réseau TransitLab et un export GeoJSON IDFM non vides sont nécessaires.');
  }
  const known = new Set(reference.features.map(f => stationKey(f, 'res_com', 'nom_gares')));
  const current = network.stations.filter(f => !f?.properties?.planned);
  const unmatched = [];
  for (const stop of current) {
    if (!known.has(stationKey(stop, 'line', 'name'))) {
      const { line, name } = stop.properties;
      unmatched.push({ line, name, coordinates: stop.geometry.coordinates });
    }
  }
  return { checked: current.length, matched: current.length - unmatched.length, unmatched };
}

if (require.main === module) {
  try {
    const [, , file, network = join(__dirname, '../assets/network-data.json')] = process.argv;
    if (!file) throw new Error('Usage : node examples/compare-stations.cjs gares.geojson [network-data.json]');
    const report = compareStations(readJson(network), readJson(file));
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { compareStations };
