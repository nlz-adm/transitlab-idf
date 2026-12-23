'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { compareStations } = require('./compare-stations.cjs');

const point = (properties, coordinates) => ({
  type: 'Feature', properties, geometry: { type: 'Point', coordinates }
});
const reference = {
  type: 'FeatureCollection',
  features: [point({ res_com: 'RER X', nom_gares: 'Le Pré' }, [2.3510002, 48.8145678])]
};

test('Compare la ligne, le nom exact et les deux positions à six décimales', () => {
  const close = [2.3510003, 48.8145679];
  const stop = { line: 'RER X', name: 'Le Pré' };
  const network = { stations: [
    point(stop, close),
    point({ ...stop, line: 'RER Y' }, close),
    point({ ...stop, name: 'Le Pre' }, close),
    point(stop, [2.351, 48.82]),
    point({ ...stop, planned: true }, [2.4, 48.9])
  ] };
  assert.deepEqual(compareStations(network, reference), {
    checked: 4, matched: 1,
    unmatched: [
      { line: 'RER Y', name: 'Le Pré', coordinates: close },
      { line: 'RER X', name: 'Le Pre', coordinates: close },
      { ...stop, coordinates: [2.351, 48.82] }
    ]
  });
});

test('Signale un export vide, un champ absent ou une coordonnée invalide', () => {
  const stop = { line: 'RER X', name: 'Le Pré' };
  const valid = { stations: [point(stop, [2, 48])] };
  assert.throws(() => compareStations(valid, { ...reference, features: [] }), /non vides/);
  assert.throws(() => compareStations(valid, { ...reference, features: valid.stations }), /res_com/);
  assert.throws(() => compareStations({ stations: [point(stop, [2, 95])] }, reference), /Point invalide/);
});
