import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const html=readFileSync(new URL('./proposal-generator.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('const ORDER_MODELS='),html.indexOf('function renderOrderSidebar'));
function flow(order={}){
  return runInNewContext(`${source}\n({order:orderState(),fields:()=>orderSetupFields(orderState()).map(f=>f.key),models:ORDER_MODELS})`,{S:{order},L:(nl)=>nl});
}
test('existing partner is the default for new and older saved orders',()=>{
  assert.equal(flow().order.kind,'existing');
  const old=flow({partner:'Old partner, 123',q:{p3air:2}}).order;
  assert.equal(old.kind,'existing'); assert.equal(old.partnerName,'Old partner, 123'); assert.equal(old.q.p3air,2);
});
test('existing partners are asked whether they have a Sunmi account',()=>{
  assert.deepEqual(Array.from(flow({kind:'existing'}).fields()),['hasSunmi']);
});
test('new partners without Sunmi need a Controlled/Cooperation choice and email',()=>{
  assert.deepEqual(Array.from(flow({kind:'new',hasSunmi:'no'}).fields()),['hasSunmi','subType','newEmail']);
});
test('new partners with a Master account are asked about transfer consent and account details',()=>{
  assert.deepEqual(Array.from(flow({kind:'new',hasSunmi:'yes',accountType:'master',transferConsent:'yes'}).fields()),['hasSunmi','accountType','transferConsent','sunmiName','sunmiId','sunmiEmail']);
});
test('existing sub-accounts require written transfer approval',()=>{
  assert.ok(flow({kind:'new',hasSunmi:'yes',accountType:'sub'}).fields().includes('writtenApproval'));
});
test('a declined Master transfer follows the written-approval branch in the PDF',()=>{
  assert.ok(flow({kind:'new',hasSunmi:'yes',accountType:'master',transferConsent:'no'}).fields().includes('writtenApproval'));
});
test('single merchants can specify additional Sunmi apps only when needed',()=>{
  assert.deepEqual(Array.from(flow({kind:'merchant',extraApps:'no'}).fields()),['extraApps']);
  assert.deepEqual(Array.from(flow({kind:'merchant',extraApps:'yes'}).fields()),['extraApps','appNames']);
});
test('P3 Air includes all six accessories required by the PDFs and P2 Pro remains removed',()=>{
  const models=flow().models;
  assert.equal(models.find(m=>m.k==='p3air').acc.length,6);
  assert.ok(models.find(m=>m.k==='p3air').acc.includes('Protective case'));
  assert.ok(models.find(m=>m.k==='p3air').acc.includes('5000mAh Li-ion Battery'));
  assert.equal(models.some(m=>m.name==='P2 Pro'),false);
});
test('changing variants keeps previously entered partner and merchant details',()=>{
  const state=flow({kind:'new',partnerName:'Partner A',merchantName:'Merchant B',newEmail:'new@example.com'}).order;
  state.kind='merchant';
  const restored=flow(state).order;
  assert.equal(restored.partnerName,'Partner A'); assert.equal(restored.merchantName,'Merchant B'); assert.equal(restored.newEmail,'new@example.com');
});
