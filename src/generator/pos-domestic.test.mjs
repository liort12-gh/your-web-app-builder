import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('./proposal-generator.html', import.meta.url), 'utf8');
const defaults = html.slice(html.indexOf('function posDefaults(lang){'), html.indexOf('function defaultState(dt, lang){'));
const render = html.slice(html.indexOf('function pgPos(){'), html.indexOf('function pgSig(){'));

function setup() {
  const ctx = {
    LL: (lg, nl, en, fr) => lg === 'fr' ? fr || en : lg === 'en' ? en : nl,
    POS_SEMI: () => [],
    S: { docType: 'partner', fields: {}, poskorting: 0 },
    posOpt: () => false, stfColsOn: () => false, stfRowsOn: () => false,
    rowVisible: () => true, pricingMode: () => 'blended',
    hwTarief: r => r.def, posGray: () => '', esc: v => v,
    posCreditOrder: list => list.map((_, i) => i), icSfx: v => v, icPosOk: () => false,
    posHead: label => `<tr><td>${label}</td></tr>`,
    L: nl => nl, logoBlock: () => '', foot: () => '', icNote: () => '',
    POSCOLS: '', TERM_SVG: '', PHONE_SVG: '', FLAGS: {}, A: {},
  };
  const fns = runInNewContext(`${defaults}\n${render}\n({posDefaults, pgPos})`, ctx);
  ctx.S.pos = fns.posDefaults('nl');
  return { ...fns, S: ctx.S };
}

for (const country of ['NL', 'BE', 'DE']) {
  test(`${country} domestic debit defaults to on and can be hidden independently`, () => {
    const { S, pgPos } = setup();
    const row = S.pos.dom.find(r => r.fl === country);
    assert.equal(row.on, true);
    assert.ok(pgPos().includes(row.name));
    row.on = false;
    assert.ok(!pgPos().includes(row.name));
    for (const other of S.pos.dom.filter(r => ['NL', 'BE', 'DE'].includes(r.fl) && r !== row)) {
      assert.ok(pgPos().includes(other.name));
    }
    row.on = true;
    assert.ok(pgPos().includes(row.name));
  });
}

test('older saved domestic rows without an on flag remain enabled and keep their rates', () => {
  const { S, pgPos } = setup();
  for (const row of S.pos.dom.slice(0, 3)) {
    delete row.on;
    row.val = '€ 0,123';
  }
  const output = pgPos();
  for (const row of S.pos.dom.slice(0, 3)) assert.ok(output.includes(row.name));
  assert.equal((output.match(/€ 0,123/g) || []).length, 3);
});