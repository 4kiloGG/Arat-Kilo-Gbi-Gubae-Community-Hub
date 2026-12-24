import test from 'node:test';
import assert from 'node:assert/strict';
import { updateExpandedPlans } from './curriculumState.js';

test('opening and hiding one schedule leaves the other schedule unchanged', () => {
    const oldOpen = updateExpandedPlans([], 'old', true);
    const bothOpen = updateExpandedPlans(oldOpen, 'new', true);
    const onlyNewOpen = updateExpandedPlans(bothOpen, 'old', false);

    assert.deepEqual(oldOpen, ['old']);
    assert.deepEqual(bothOpen, ['old', 'new']);
    assert.deepEqual(onlyNewOpen, ['new']);
});

test('opening an already open schedule does not duplicate it', () => {
    assert.deepEqual(updateExpandedPlans(['old'], 'old', true), ['old']);
});
