import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = ['00-tuning', '02-types', 'skins'].map(name =>
  readFileSync(new URL('../src/game/' + name + '.js', import.meta.url), 'utf8')).join('\n');
const { createSkins, TUNING } = vm.runInNewContext(src + '\n({createSkins,TUNING})');
function fixture(data = {}) {
  return () => createSkins((key, fallback) => data[key] ?? fallback, (key, value) => { data[key] = value; });
}

test('pickup thresholds survive reload and ignore debris, moons and stars', () => {
  const load = fixture();
  let skins = load();
  const eat = (id, combo = 1) => skins.pickup({}, { type: { id } }, combo);
  for (let i = 0; i < 99; i++) { eat('house'); eat('earth'); }
  eat('chair', 24); eat('moon'); eat('sun');
  skins = load();
  for (const name of ['Fire', 'Electric', 'Galaxy']) assert.equal(skins.select(name), false);
  eat('castle', 25); eat('neptune');
  assert.ok(load().list().filter(item => item.unlocked).length === 4);
});

test('completion credits legacy towns and requires distinct wins including mixed town', () => {
  const load = fixture({ 'twisty-loop-v1': '4' });
  const skins = load();
  assert.equal(skins.select('Ice'), false);
  for (const theme of ['snow', 'snow', 'castle', 'bogus']) skins.completed(theme);
  assert.equal(load().select('Ice'), true);
  assert.equal(skins.select('Gold'), false);
  skins.completed('all');
  assert.equal(load().select('Gold'), true);
});

test('corrupt saves cannot equip locked skins, switching restores the original shade', () => {
  for (const raw of ['{', 'null', '{"combo":"25","selected":"Electric"}']) {
    const load = fixture({ 'twisty-skins-v1': raw });
    let rendered;
    const apply = skins => skins.apply({ colorId: 'blue' }, { setColor(id) { rendered = id; } });
    const skins = load();
    apply(skins);
    assert.equal(rendered, 'blue');
    skins.completed('snow');
    skins.select('Ice');
    assert.notEqual(TUNING.COLORS[rendered], TUNING.COLORS.blue);
    const restored = load();
    apply(restored);
    assert.equal(rendered, 'skin-Ice-blue');
    restored.select('Classic');
    assert.equal(rendered, 'blue');
  }
});
