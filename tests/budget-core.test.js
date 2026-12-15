const test = require('node:test');
const assert = require('node:assert/strict');
const budget = require('../budget-core.js');

test('shipping is charged once per basket or once per line', () => {
  assert.equal(budget.shippingTotal(5, true, 3), 5);
  assert.equal(budget.shippingTotal(5, false, 3), 15);
  assert.equal(budget.shippingTotal(5, true, 0), 0);
});

test('cash back applies to the whole invoice and the bid stays within target', () => {
  const bid = budget.maxBid(100, 5, 0.05);
  assert.equal(bid, 100.26);
  assert.ok(budget.effectiveCost(bid, 5, 0.05) <= 100);
  assert.ok(budget.effectiveCost(bid + 0.01, 5, 0.05) > 100);
  assert.equal(budget.maxBid(100, 5, 0), 95);
});

test('shipping above target leaves no feasible bid', () => {
  assert.equal(budget.maxBid(4, 5, 0), null);
  assert.equal(budget.maxBid(5, 5, 0), 0);
  assert.equal(budget.maxBid(4.75, 5, 0.05), 0);
  assert.equal(budget.maxBid(4.74, 5, 0.05), null);
});

test('a mixed basket combines targets before applying shipping and cash back', () => {
  const target = 100 + 2000;
  assert.equal(budget.maxBid(target, budget.shippingTotal(5, false, 2), 0.05), 2200.52);
  assert.equal(budget.maxBid(target, budget.shippingTotal(5, true, 2), 0.05), 2205.52);
});

test('rounding down preserves cent boundaries', () => {
  assert.equal(budget.maxBid(1000.99, 0, 0), 1000.99);
  assert.equal(budget.maxBid(1000.999, 0, 0), 1000.99);
});
