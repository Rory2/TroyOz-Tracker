const test = require('node:test');
const assert = require('node:assert/strict');
const budget = require('../budget-core.js');

test('shipping is charged once per basket or once per line', () => {
  assert.equal(budget.shippingTotal(5, true, 3), 5);
  assert.equal(budget.shippingTotal(5, false, 3), 15);
  assert.equal(budget.shippingTotal(5, true, 0), 0);
});

test('budget deducts shipping and keeps the invoice within target', () => {
  const bid = budget.maxBid(100, 5);
  assert.equal(bid, 95);
  assert.ok(budget.effectiveCost(bid, 5) <= 100);
  assert.ok(budget.effectiveCost(bid + 0.01, 5) > 100);
});

test('shipping above target leaves no feasible bid', () => {
  assert.equal(budget.maxBid(4, 5), null);
  assert.equal(budget.maxBid(5, 5), 0);
});

test('a mixed basket combines targets before applying shipping', () => {
  const target = 100 + 2000;
  assert.equal(budget.maxBid(target, budget.shippingTotal(5, false, 2)), 2090);
  assert.equal(budget.maxBid(target, budget.shippingTotal(5, true, 2)), 2095);
});

test('rounding down preserves cent boundaries', () => {
  assert.equal(budget.maxBid(1000.99, 0), 1000.99);
  assert.equal(budget.maxBid(1000.999, 0), 1000.99);
});
