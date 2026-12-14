import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('./proposal-generator.html', import.meta.url), 'utf8');
const start = html.indexOf('function posDefaults(lang){');
const end = html.indexOf('function defaultState(dt, lang){');
assert.ok(start > -1 && end > start, 'posDefaults and normalizeTerminalPrices must sit together in the generator');

const source = html.slice(start, end);
const sandbox = {
  LL: (lg, nl, en, fr) => (lg === 'fr' ? (fr || en) : lg === 'en' ? en : nl),
  POS_SEMI: () => [],
};
const { posDefaults, normalizeTerminalPrices } = runInNewContext(
  `${source}\n({ posDefaults, normalizeTerminalPrices })`,
  sandbox,
);

for (const lang of ['nl', 'en', 'fr']) {
  test(`${lang} terminal prices are written with two decimals`, () => {
    const rows = posDefaults(lang).hw;
    assert.ok(rows.length > 0);
    for (const r of rows) {
      assert.match(r.def, /^€ \d+,\d{2}$/, `${r.name} should show two decimals, got "${r.def}"`);
      assert.ok(!r.def.includes(',-'), `${r.name} should not end with ",-"`);
    }
  });
}

test('a saved proposal with "€ 349,-" is shown as "€ 349,00"', () => {
  const pos = { hw: [{ name: 'P2 Smartpad', def: '€ 349,-', man: '€ 400,-' }] };
  normalizeTerminalPrices(pos);
  assert.equal(pos.hw[0].def, '€ 349,00');
  assert.equal(pos.hw[0].man, '€ 400,00');
});

test('terminal prices that already have decimals or are text stay untouched', () => {
  const pos = { hw: [{ def: '€ 500,50' }, { def: 'Prijs op aanvraag' }, { def: '€ 349,00' }] };
  normalizeTerminalPrices(pos);
  assert.equal(pos.hw[0].def, '€ 500,50');
  assert.equal(pos.hw[1].def, 'Prijs op aanvraag');
  assert.equal(pos.hw[2].def, '€ 349,00');
});
