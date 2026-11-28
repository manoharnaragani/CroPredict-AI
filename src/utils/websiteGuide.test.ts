import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GUIDE_FAQS,
  GUIDE_WORKFLOW_STAGES,
  WEBSITE_SECTION_GUIDES,
  getGuideStepById,
  getNextGuideStepId,
  getPrevGuideStepId,
} from './websiteGuide.ts';
import { NavigationSection } from '../types/index.ts';

test('websiteGuide covers all 8 main dashboard sections with non-empty steps', () => {
  const expectedSections: NavigationSection[] = [
    'overview',
    'weather',
    'historical',
    'insights',
    'yield-predict',
    'disease',
    'soil',
    'recommendations',
    'optimization',
  ];

  assert.equal(WEBSITE_SECTION_GUIDES.length, expectedSections.length);
  for (const id of expectedSections) {
    const guide = getGuideStepById(id);
    assert.equal(guide.id, id);
    assert.ok(guide.title.length > 0);
    assert.ok(guide.whatItDoes.length > 10);
    assert.ok(guide.howToUse.length >= 2);
    assert.ok(guide.connectedTo.length > 5);
  }

  assert.equal(GUIDE_WORKFLOW_STAGES.length, 4);
  assert.ok(GUIDE_FAQS.length >= 3);
});

test('getNextGuideStepId and getPrevGuideStepId cycle through all steps cleanly', () => {
  assert.equal(getNextGuideStepId('overview'), 'weather');
  assert.equal(getNextGuideStepId('optimization'), 'overview');
  assert.equal(getPrevGuideStepId('overview'), 'optimization');
  assert.equal(getPrevGuideStepId('disease'), 'yield-predict');
});
