import test from 'node:test';
import assert from 'node:assert/strict';
import { assignToday, completeCount, createState, definition, exportMarkdown, isAppState, localDay, percentage, shuffle, writeEntry } from './doctrine.ts';

test('each doctrine receives one stable prompt per local day', () => {
  const initial = assignToday(createState(), '2026-12-15');
  const repeated = assignToday(initial, '2026-12-15');
  assert.equal(initial, repeated);
  for (const id of ['philosophy', 'constitution', 'personal-code'] as const) {
    assert.ok(initial.manuscripts[id].assignments['2026-12-15']);
    assert.equal(Object.keys(initial.manuscripts[id].assignments).length, 1);
  }
});

test('random order is a permutation and covers every topic without repetition', () => {
  assert.deepEqual(shuffle([1, 2, 3, 4], () => 0), [2, 3, 4, 1]);
  let state = createState();
  const assigned = new Set<string>();
  const count = definition('philosophy').topics.length;
  for (let i = 0; i < count; i++) {
    const date = new Date(2026, 0, i + 1);
    const day = localDay(date);
    state = assignToday(state, day);
    const topic = state.manuscripts.philosophy.assignments[day];
    assert.ok(!assigned.has(topic));
    assigned.add(topic);
    state = writeEntry(state, 'philosophy', topic, `Entry ${i}`, true);
  }
  assert.equal(assigned.size, count);
  state = assignToday(state, '2027-01-01');
  assert.equal(state.manuscripts.philosophy.assignments['2027-01-01'], undefined);
  assert.equal(percentage('philosophy', state.manuscripts.philosophy), 100);
});

test('sealing, revising, and switching doctrine cannot unlock an extra daily prompt', () => {
  let state = assignToday(createState(), '2026-12-15');
  const first = state.manuscripts.philosophy.assignments['2026-12-15'];
  const constitution = state.manuscripts.constitution.assignments['2026-12-15'];
  state = writeEntry(state, 'philosophy', first, 'A thought.', true);
  const sealTime = state.manuscripts.philosophy.entries[first].sealedAt;
  state = writeEntry(state, 'philosophy', first, 'A revised thought.', true);
  state = assignToday(state, '2026-12-15');
  assert.equal(state.manuscripts.philosophy.assignments['2026-12-15'], first);
  assert.equal(state.manuscripts.philosophy.entries[first].sealedAt, sealTime);
  assert.equal(state.manuscripts.constitution.assignments['2026-12-15'], constitution);
  assert.equal(completeCount(state.manuscripts.philosophy), 1);
  assert.equal(completeCount(state.manuscripts.constitution), 0);
  const next = assignToday(state, '2026-12-16');
  assert.notEqual(next.manuscripts.philosophy.assignments['2026-12-16'], first);
});

test('unfinished drafts survive rollover and do not count as completed', () => {
  let state = assignToday(createState(), '2026-12-15');
  const first = state.manuscripts.philosophy.assignments['2026-12-15'];
  state = writeEntry(state, 'philosophy', first, 'An unfinished thought.');
  state = assignToday(state, '2026-12-16');
  assert.equal(state.manuscripts.philosophy.entries[first].body, 'An unfinished thought.');
  assert.notEqual(state.manuscripts.philosophy.assignments['2026-12-16'], first);
  assert.equal(percentage('philosophy', state.manuscripts.philosophy), 0);
});

test('empty entries cannot be sealed and exports follow canonical section order', () => {
  let state = createState();
  state = writeEntry(state, 'philosophy', '3', '   ', true);
  assert.equal(completeCount(state.manuscripts.philosophy), 0);
  state = writeEntry(state, 'philosophy', '5', 'Remembering.', true);
  state = writeEntry(state, 'philosophy', '1', 'Being.', true);
  state = writeEntry(state, 'philosophy', '4', 'A draft.');
  const exported = exportMarkdown('philosophy', state.manuscripts.philosophy);
  assert.ok(exported.indexOf('I. On Being') < exported.indexOf('V. On Memory'));
  assert.ok(exported.includes('IV. On Time (Draft)'));
  assert.ok(exported.includes('2 of 36 sections complete.'));
});

test('saved data validates before loading', () => {
  const state = assignToday(createState());
  assert.ok(isAppState(JSON.parse(JSON.stringify(state))));
  assert.equal(isAppState(null), false);
  assert.equal(isAppState({ version: 1 }), false);
  const invalid = JSON.parse(JSON.stringify(state));
  invalid.manuscripts.philosophy.order[0] = '1000';
  assert.equal(isAppState(invalid), false);
});

test('unfinished subjects cycle after the first pass instead of repeating one subject forever', () => {
  let state = createState();
  const count = definition('philosophy').topics.length;
  const topics: string[] = [];
  for (let i = 0; i < count * 2; i++) {
    const day = localDay(new Date(2026, 0, i + 1));
    state = assignToday(state, day);
    topics.push(state.manuscripts.philosophy.assignments[day]);
  }
  assert.equal(new Set(topics.slice(0, count)).size, count);
  assert.equal(new Set(topics.slice(count)).size, count);
  assert.deepEqual(topics.slice(0, count), topics.slice(count));
});

test('unfinished revisions preserve the sealed original and cannot erase it', () => {
  let state = writeEntry(createState(), 'philosophy', '1', 'Original.', true);
  state = writeEntry(state, 'philosophy', '1', '');
  assert.equal(state.manuscripts.philosophy.entries['1'].body, 'Original.');
  assert.equal(state.manuscripts.philosophy.entries['1'].revision, '');
  const unchanged = writeEntry(state, 'philosophy', '1', '', true);
  assert.equal(unchanged, state);
  state = writeEntry(state, 'philosophy', '1', 'Revised.', true);
  assert.equal(state.manuscripts.philosophy.entries['1'].body, 'Revised.');
  assert.equal(state.manuscripts.philosophy.entries['1'].revision, undefined);
  assert.equal(completeCount(state.manuscripts.philosophy), 1);
});
