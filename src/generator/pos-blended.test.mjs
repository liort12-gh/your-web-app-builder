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
    POS_SEMI: () => [
      { k: 'visa', name: 'Visa Credit Consumer EEA', m: 's' },
      { k: 'mastercard', name: 'Mastercard Credit Consumer EEA', m: 's' },
    ],
    S: { docType: 'partner', fields: {}, poskorting: 0, pricing: 'blended' },
    posOpt: () => false,
    stfColsOn: () => false,
    stfRowsOn: () => false,
    rowVisible: r => !r.m || r.m === (ctx.S.pricing === 'semi' ? 's' : 'b'),
    pricingMode: () => ctx.S.pricing,
    hwTarief: r => r.def,
    posGray: () => '',
    esc: v => v,
    posCreditOrder: list => list.map((_, i) => i),
    icSfx: v => v,
    icPosOk: () => false,
    posHead: label => `<tr><td>${label}</td></tr>`,
    L: nl => nl,
    logoBlock: () => '',
    foot: () => '',
    icNote: () => '',
    POSCOLS: '',
    TERM_SVG: '',
    PHONE_SVG: '',
    FLAGS: {},
    A: { mastercard: 'mastercard-logo', visa: 'visa-logo' },
  };
  const fns = runInNewContext(`${defaults}\n${render}\n({posDefaults, ensurePosBlended, pgPos})`, ctx);
  ctx.S.pos = fns.posDefaults('nl');
  return { ...fns, S: ctx.S };
}

test('blended POS shows one combined editable entry with both card logos', () => {
  const { pgPos } = setup();
  const output = pgPos();
  assert.ok(output.includes('Creditcards en Debitcards non-domestic'));
  assert.ok(output.includes('alt="Mastercard" src="mastercard-logo"'));
  assert.ok(output.includes('alt="Visa" src="visa-logo"'));
  assert.ok(output.includes('data-pos="blend.0.val"'));
  assert.ok(!output.includes('data-pos="blend.1.val"'));
  assert.ok(!output.includes('Visa Debit'));
  assert.ok(!output.includes('Visa Credit Consumer EEA'));
  assert.ok(output.includes('American Express'));
  assert.ok(output.includes('data-pos="credit.2.val"'));
  assert.ok(!output.includes('data-pos="credit.0.val"'));
  assert.ok(!output.includes('data-pos="credit.1.val"'));
});

test('semi-blended POS keeps detailed card rows instead of the blended entries', () => {
  const { S, pgPos } = setup();
  S.pricing = 'semi';
  const output = pgPos();
  assert.ok(output.includes('Visa Credit Consumer EEA'));
  assert.ok(output.includes('Mastercard Credit Consumer EEA'));
  assert.ok(output.includes('American Express'));
  assert.ok(!output.includes('data-pos="blend.0.val"'));
  assert.ok(!output.includes('data-pos="blend.1.val"'));
});

test('older saved proposals seed blended rates from their existing Visa rows', () => {
  const { ensurePosBlended } = setup();
  const pos = {
    nondom: [{ k: 'visa', name: 'Visa Debit', val: '0,80 %' }],
    credit: [{ k: 'visa', name: 'Visa Credit', val: '1,20 %', m: 'b' }],
  };
  ensurePosBlended(pos, 'nl');
  assert.equal(pos.blend.length, 1);
  assert.equal(pos.blend[0].name, 'Creditcards en Debitcards non-domestic');
  assert.equal(pos.blend[0].val, '0,80 %');

});

test('previous separate rates are retained while the first rate becomes combined', () => {
  const { ensurePosBlended } = setup();
  const pos = {
    blend: [
      { name: 'Custom debit', val: '0,55 %' },
      { name: 'Custom credit', val: '1,05 %' },
    ],
    nondom: [{ k: 'visa', val: '0,80 %' }],
    credit: [{ k: 'visa', val: '1,20 %', m: 'b' }],
  };
  ensurePosBlended(pos, 'nl');
  assert.equal(pos.blend[0].name, 'Creditcards en Debitcards non-domestic');
  assert.equal(pos.blend[0].val, '0,55 %');
  assert.equal(pos.blend.length, 1);
  assert.equal(pos.blendLegacy[1].name, 'Custom credit');
  assert.equal(pos.blendLegacy[1].val, '1,05 %');
  ensurePosBlended(pos, 'nl');
  assert.equal(pos.blend[0].val, '0,55 %');
  assert.equal(pos.blendLegacy.length, 2);
});

 test('older combined default labels drop the region suffix without changing rates', () => {
  const { ensurePosBlended } = setup();
  for (const [lang, name, expected] of [
    ['nl', 'Creditcards en Debitcards non-domestic (EEA)', 'Creditcards en Debitcards non-domestic'],
    ['en', 'Credit cards and Debit cards non-domestic (EEA)', 'Credit cards and Debit cards non-domestic'],
    ['fr', 'Cartes de crédit et de débit non domestiques (EEE)', 'Cartes de crédit et de débit non domestiques'],
  ]) {
    const pos = { blend: [{ k: 'combined', name, val: '0,85 %' }] };
    ensurePosBlended(pos, lang);
    assert.equal(pos.blend[0].name, expected);
    assert.equal(pos.blend[0].val, '0,85 %');
  }
 });

 test('blended POS retains the saved AMEX rate and respects a disabled AMEX row', () => {
  const { S, pgPos } = setup();
  S.pos.credit[2].val = '2,25 %';
  assert.match(pgPos(), /data-pos="credit.2.val">2,25 %/);
  S.pos.credit[2].on = false;
  assert.ok(!pgPos().includes('data-pos="credit.2.val"'));
 });

 test('blended calculator includes the separate saved AMEX rate, not Visa credit', () => {
  const calc = html.slice(html.indexOf('function openCalc(){'), html.indexOf('  const posRows=prow.filter'));
  const { S } = setup();
  S.pages = { pos: true };
  S.showEcom = false;
  S.pos.credit[2].val = '2,25 %';
  const ctx = { S, pricingMode: () => 'blended', rowVisible: () => true,
    posParts: val => ({ shown: val }), posOpt: () => false };
  const rows = runInNewContext(calc + '\nreturn prow; } openCalc()', ctx);
  assert.equal(rows.find(r => r.id === 'pc2').parts.shown, '2,25 %');
  assert.ok(!rows.some(r => r.id === 'pc0' || r.id === 'pc1'));
  S.pos.credit[2].on = false;
  assert.ok(!runInNewContext(calc + '\nreturn prow; } openCalc()', ctx).some(r => r.id === 'pc2'));
 });
