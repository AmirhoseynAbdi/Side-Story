import test from 'node:test';
import assert from 'node:assert/strict';
import { buildStudioSearchIndex, filterStudioSearchItems } from './studioSearchService';

test('studioSearchService indexes quests, npcs, locations, and ranks exact/prefix matches first', () => {
  const index = buildStudioSearchIndex();
  assert.ok(index.some((i) => i.kind === 'quest'));
  assert.ok(index.some((i) => i.kind === 'agent'));
  assert.ok(index.some((i) => i.kind === 'location'));
  assert.ok(index.some((i) => i.kind === 'module'));

  const farmerResults = filterStudioSearchItems(index, 'Farmer');
  assert.ok(farmerResults.length >= 1);
  assert.equal(farmerResults[0].kind, 'quest');
  assert.equal(farmerResults[0].editorCategory, 'quests');

  const crossroadsResults = filterStudioSearchItems(index, 'Crossroads', 'location');
  assert.ok(crossroadsResults.length >= 1);
  assert.equal(crossroadsResults[0].id, 'crossroads');
  assert.equal(crossroadsResults[0].editorCategory, 'world');
});
