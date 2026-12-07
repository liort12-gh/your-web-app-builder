import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('./proposal-generator.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('const ORDER_MODELS='), html.indexOf('function renderOrderSidebar'));

function runSend(order, storedTo) {
  const captured = {};
  const ctx = {
    S: { order },
    localStorage: { getItem: () => storedTo, setItem() {} },
    setTimeout: (fn) => fn(),
    document: {
      getElementById: (id) => (id === 'orderTo' ? { value: '' } : { click() {} }),
      createElement: () => ({
        set href(v) { captured.href = v; },
        click() {},
        remove() {},
      }),
      body: { appendChild() {} },
    },
  };
  runInNewContext(`${source}\n({ sendOrderMail, orderTo })`, ctx).sendOrderMail();
  return captured.href;
}

test('POS order mail goes to request-pos@multisafepay.com by default', () => {
  const href = runSend({ partnerName: 'Kassa Partner BV', partnerNo: '1234567', q: { p3: 1 } }, '');
  assert.ok(href.startsWith('mailto:request-pos@multisafepay.com?'), href);
});

test('POS order mail subject is "POS Order voor [Account Name, Account ID]"', () => {
  const href = runSend({ partnerName: 'Kassa Partner BV', partnerNo: '1234567', q: { p3: 1 } }, '');
  const subject = decodeURIComponent(new URL(href.replace('mailto:', 'https://x/')).searchParams.get('subject'));
  assert.equal(subject, 'POS Order voor Kassa Partner BV, 1234567');
});

test('POS order mail body is the fixed Dutch request', () => {
  const href = runSend({ partnerName: 'Kassa Partner BV', partnerNo: '1234567', q: { p3: 1 } }, '');
  const body = decodeURIComponent(new URL(href.replace('mailto:', 'https://x/')).searchParams.get('body'));
  assert.equal(body, 'Hi team,\r\n\r\nZouden jullie de POS order in de bijlage kunnen verwerken aub? Dank!');
});

test('a saved address overrides the default recipient', () => {
  const href = runSend({ partnerName: 'X', partnerNo: '1', q: { p3: 1 } }, 'iemand@multisafepay.com');
  assert.ok(href.startsWith('mailto:iemand@multisafepay.com?'), href);
});

 test('single merchant mail subject uses merchant account name and ID', () => {
  const href = runSend({ kind: 'merchant', merchantName: 'Merchant BV', merchantNo: '7654321', partnerName: 'Different partner', partnerNo: '1234567', q: { p3: 1 } }, '');
  const subject = new URL(href.replace('mailto:', 'https://x/')).searchParams.get('subject');
  assert.equal(subject, 'POS Order voor Merchant BV, 7654321');
});

function missing(order) {
  return runInNewContext(`${source}\n orderMissing(orderState())`, { S: { order }, localStorage: { getItem: () => '' } });
}

test('POS order cannot be sent without account name, number or any device', () => {
  assert.deepEqual([...missing({ q: {} })], ['Accountnaam', 'Accountnummer', 'minimaal 1 device of accessoire']);
});

test('single merchant order needs merchant name and number', () => {
  assert.deepEqual([...missing({ kind: 'merchant', q: { p3: 1 } })], ['Merchant naam', 'Merchant accountnummer']);
});

test('complete existing-partner order passes the check', () => {
  assert.deepEqual([...missing({ partnerName: 'X', partnerNo: '1', q: { p3: 2 } })], []);
});

test('incomplete order does not open Outlook', () => {
  assert.equal(runSend({ q: {} }, ''), undefined);
});
