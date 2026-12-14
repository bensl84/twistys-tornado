import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const sources = ['00-tuning', '01-rng', '02-types', '04-world', '05-space', 'discoveries']
  .map(file => readFileSync(new URL('../src/game/' + file + '.js', import.meta.url), 'utf8'));
const { D, STAGES, themeForLoop } = vm.runInNewContext(sources.join('\n') + '\n({D: Discoveries, STAGES, themeForLoop})');

test('invalid and obsolete records are ignored and counters cannot exceed a goal', () => {
  for (const raw of [null, '{', 'bad', true, 100, [], { 0: { leaf: -1, chair: 1.5, giraffe: 2 } }]) {
    assert.deepEqual(Object.keys(D.create(raw)[0]), []);
  }
  const state = D.create('[{"leaf":9999,"chair":"2","can":5,"unknown":1}]');
  assert.deepEqual({ ...state[0] }, { leaf: 4, can: 1 });
});

test('collections are separate by world and only count meaningful changes', () => {
  const state = D.create();
  assert.equal(D.collect(state, 0, 'giraffe'), false);
  assert.equal(D.collect(state, 1, 'giraffe'), true);
  assert.equal(D.collect(state, 1, 'giraffe'), false);
  assert.equal(D.collect(state, 6, 'giraffe'), true);
  assert.equal(D.collect(state, 8, 'leaf'), false);
  assert.equal(D.collect(state, 7, 'leaf'), false);
  assert.equal(D.collect(state, 7, 'moon'), true);
  const saved = D.create(JSON.stringify(state));
  assert.deepEqual(saved, state);
  assert.equal(D.pages(saved)[1].items.find(item => item.id === 'giraffe').found, true);
  assert.equal(D.goals(saved, 1)[2].done, true);
});

test('all 24 challenges are reachable and a complete book fits the native 4096 byte bridge', () => {
  const state = D.create();
  const pages = D.pages(state);
  assert.equal(pages.length, 8);
  for (const [index, page] of pages.entries()) {
    assert.equal(page.challenges.length, 3);
    assert.ok(page.challenges.every(goal => !goal.done && goal.progress === 0));
    const types = new Set();
    for (const seed of [1, 3, 5]) {
      const objects = index === D.space
        ? ['solar', 'galaxy', 'universe'].flatMap(stage => STAGES[stage].generate(seed))
        : STAGES.town.generate(seed, themeForLoop(index));
      objects.forEach(obj => types.add(obj.type.id));
    }
    assert.deepEqual(new Set(page.items.map(item => item.id)), types, page.name);
    for (const item of page.items) {
      assert.ok(item.name && item.icon, item.id);
      D.collect(state, index, item.id);
    }
    for (const goal of page.challenges) {
      assert.ok(types.has(goal.id), goal.label);
      for (let n = 1; n < goal.target; n++) assert.ok(D.collect(state, index, goal.id));
      assert.equal(D.collect(state, index, goal.id), false);
    }
  }
  assert.ok(D.pages(state).every(page => page.challenges.every(goal => goal.done) && page.items.every(item => item.found)));
  assert.ok(Buffer.byteLength(JSON.stringify(state)) <= 4096);
  assert.deepEqual(D.create(JSON.stringify(state)), state);
});
