import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  buildLinesGeoJson,
  buildLineTraceGeoJson,
  countExportableBranches,
  parseLinesGeoJson,
} from '../assets/custom-geojson.js';

const branchedLine = {
  id: 'line-1',
  title: 'T15',
  color: '#087E72',
  mode: 'Tramway',
  stops: [
    { name: 'Gare A', lat: 48.83, lng: 2.35, tariffZone: 1, stationKey: 'st-a', stationNames: ['Gare A'], stationLines: ['METRO 5'] },
    { name: 'Carrefour B', lat: 48.835, lng: 2.36, tariffZone: 2 },
    { name: 'Parc C', lat: 48.84, lng: 2.37, tariffZone: 2 },
  ],
  branches: [
    {
      id: 'b-nord',
      fromIndex: 1,
      stops: [
        { name: 'Mairie D', lat: 48.845, lng: 2.362, tariffZone: 2, stationKey: 'st-d', stationNames: ['Mairie D'], stationLines: ['METRO 7'] },
      ],
    },
    { id: 'b-vide', fromIndex: 0, stops: [] },
  ],
};

test('Exporter puis réimporter toutes les lignes conserve les embranchements et métadonnées', () => {
  assert.equal(countExportableBranches([branchedLine]), 1);
  const geojson = buildLinesGeoJson([branchedLine, { id: 'draft', title: 'Brouillon', color: '#112233', mode: 'Metro', stops: [{ name: 'Seul', lat: 48.8, lng: 2.3 }] }]);
  assert.equal(geojson.type, 'FeatureCollection');
  assert.equal(geojson.features.length, 1);
  assert.equal(geojson.features[0].geometry.type, 'LineString');
  assert.equal(geojson.features[0].properties.schemaVersion, 2);
  assert.equal(geojson.features[0].properties.branches.length, 1);

  let seq = 0;
  const { imported, warnings } = parseLinesGeoJson(geojson, { makeId: () => `id-${++seq}` });
  assert.deepEqual(warnings, []);
  assert.equal(imported.length, 1);
  const restored = imported[0].line;
  assert.equal(restored.title, 'T15');
  assert.equal(restored.mode, 'Tramway');
  assert.equal(restored.color, '#087E72');
  assert.deepEqual(restored.stops.map((s) => s.name), ['Gare A', 'Carrefour B', 'Parc C']);
  assert.equal(restored.stops[0].stationKey, 'st-a');
  assert.deepEqual(restored.stops[0].stationLines, ['METRO 5']);
  assert.equal(restored.stops[1].tariffZone, 2);
  assert.equal(restored.branches.length, 1);
  assert.equal(restored.branches[0].id, 'b-nord');
  assert.equal(restored.branches[0].fromIndex, 1);
  assert.equal(restored.branches[0].stops[0].name, 'Mairie D');
  assert.equal(restored.branches[0].stops[0].stationKey, 'st-d');
});

test('Télécharger GeoJSON inclut les noms d’arrêts, l’embranchement et se réimporte sans doublon', () => {
  const trace = buildLineTraceGeoJson(branchedLine);
  assert.equal(trace.features.filter((f) => f.geometry.type === 'LineString').length, 2);
  assert.equal(trace.features.filter((f) => f.properties?.kind === 'embranchement').length, 1);
  const branchGeom = trace.features.find((f) => f.properties?.kind === 'embranchement');
  assert.equal(branchGeom.geometry.coordinates.length, 2);
  assert.deepEqual(branchGeom.geometry.coordinates[0], [2.36, 48.835]);

  const { imported, warnings } = parseLinesGeoJson(trace);
  assert.deepEqual(warnings, []);
  assert.equal(imported.length, 1);
  assert.deepEqual(imported[0].line.stops.map((s) => s.name), ['Gare A', 'Carrefour B', 'Parc C']);
  assert.equal(imported[0].line.branches.length, 1);
  assert.equal(imported[0].line.branches[0].stops[0].name, 'Mairie D');
});

test('L’exemple historique sans embranchement reste entièrement lisible', async () => {
  const sample = JSON.parse(await readFile(new URL('../examples/tram-des-jardins.geojson', import.meta.url), 'utf8'));
  const { imported, warnings } = parseLinesGeoJson(sample);
  assert.deepEqual(warnings, []);
  assert.equal(imported.length, 1);
  assert.equal(imported[0].line.title, 'Tram des jardins');
  assert.equal(imported[0].line.mode, 'Tramway');
  assert.equal(imported[0].line.branches, undefined);
  assert.deepEqual(imported[0].line.stops.map((s) => s.name), ['Les Glycines', 'Square des Lucioles', 'Jardin des Brumes']);
});

test('Les coordonnées invalides sont filtrées et les indices de bifurcation mal bornés sont signalés', () => {
  const payload = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          name: 'Ligne test',
          stopNames: ['A', 'Invalide', 'B'],
          tariffZones: [1, 99, 3],
          branches: [
            { id: 'b1', fromIndex: 99, stops: [{ name: 'D', lat: 48.85, lng: 2.38 }] },
            'corrupted',
          ],
        },
        geometry: {
          type: 'LineString',
          coordinates: [[2.35, 48.83], [999, 48.84], [2.36, 48.84]],
        },
      },
    ],
  };
  const { imported, warnings } = parseLinesGeoJson(payload);
  assert.equal(imported.length, 1);
  assert.equal(imported[0].line.stops.length, 2);
  assert.equal(imported[0].line.stops[1].tariffZone, 3);
  assert.equal(imported[0].line.branches[0].fromIndex, 1);
  assert.equal(warnings.length, 2);
});

test('Un fichier invalide échoue proprement sans retourner de ligne', () => {
  assert.throws(() => parseLinesGeoJson(null), /invalide/);
  assert.throws(() => parseLinesGeoJson({ type: 'FeatureCollection', features: 'bad' }), /invalide/);
  assert.throws(() => parseLinesGeoJson({ type: 'FeatureCollection', features: [] }), /LineString/);
});
