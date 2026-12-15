(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.BudgetCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function shippingTotal(amount, combined, lineCount) {
    return amount * (lineCount ? (combined ? 1 : lineCount) : 0);
  }

  function maxBid(target, shipping, cashBackRate) {
    const available = target / (1 - cashBackRate) - shipping;
    if (available < -1e-9) return null;
    let cents = Math.floor(Math.max(0, available) * 100 + 1e-9);
    if (effectiveCost(cents / 100, shipping, cashBackRate) > target + 1e-9) cents--;
    return cents / 100;
  }

  function effectiveCost(bid, shipping, cashBackRate) {
    return (bid + shipping) * (1 - cashBackRate);
  }

  return { shippingTotal, maxBid, effectiveCost };
});
