import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SAMPLE_LEAF_CROP_FILTERS,
  filterSampleLeavesByCrop,
} from './sampleLeafFilters.ts';

test('filterSampleLeavesByCrop returns all or matching crop sample leaves cleanly', () => {
  const mockSamples = [
    { id: 'rice-blast', crop: 'Rice (Paddy)' },
    { id: 'healthy-rice', crop: 'Rice (Paddy)' },
    { id: 'cotton-blight', crop: 'Cotton' },
    { id: 'tomato-early-blight', crop: 'Tomato' },
  ];

  assert.equal(SAMPLE_LEAF_CROP_FILTERS.length, 4);
  assert.equal(filterSampleLeavesByCrop(mockSamples, 'All').length, 4);
  assert.equal(filterSampleLeavesByCrop(mockSamples, '').length, 4);

  const riceSamples = filterSampleLeavesByCrop(mockSamples, 'Rice (Paddy)');
  assert.equal(riceSamples.length, 2);
  assert.deepEqual(riceSamples.map(s => s.id), ['rice-blast', 'healthy-rice']);

  const cottonSamples = filterSampleLeavesByCrop(mockSamples, 'Cotton');
  assert.equal(cottonSamples.length, 1);
  assert.equal(cottonSamples[0].id, 'cotton-blight');

  const tomatoSamples = filterSampleLeavesByCrop(mockSamples, 'Tomato');
  assert.equal(tomatoSamples.length, 1);
  assert.equal(tomatoSamples[0].id, 'tomato-early-blight');
});
