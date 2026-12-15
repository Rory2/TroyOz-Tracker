(function () {
  const form = document.getElementById('practice-budget');
  const output = document.getElementById('practice-result');
  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

  function reveal(id) {
    const target = document.getElementById(id);
    if (!target) return null;
    let details = target.matches('details') ? target :
      target.querySelector(':scope > details.guide-accordion') || target.closest('details');
    while (details) {
      details.open = true;
      details = details.parentElement.closest('details');
    }
    return target;
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link) reveal(link.getAttribute('href').slice(1));
  });
  function revealHash() {
    const target = reveal(location.hash.slice(1));
    if (target) requestAnimationFrame(() => target.scrollIntoView());
  }
  window.addEventListener('hashchange', revealHash);
  if (location.hash) revealHash();

  function update() {
    const fields = ['weight', 'target', 'shipping', 'lines', 'cashback', 'bid'];
    const values = {};
    for (const name of fields) {
      const input = form.elements.namedItem(name);
      if (!input.validity.valid || input.value.trim() === '' || !Number.isFinite(input.valueAsNumber)) {
        output.textContent = 'Enter a valid non-negative value in each field. Lines must be a whole number of at least one, and cash back must be between 0 and 5%.';
        return;
      }
      values[name] = input.valueAsNumber;
    }
    const shipping = BudgetCore.shippingTotal(values.shipping, form.elements.namedItem('mode').value === 'combined', values.lines);
    const target = values.weight * values.target;
    const rate = values.cashback / 100;
    if (!Number.isSafeInteger(values.lines) || !Number.isFinite(shipping) || !Number.isFinite(target) ||
        !Number.isFinite(target / (1 - rate)) || !Number.isFinite(values.bid + shipping)) {
      output.textContent = 'These values are too large to calculate. Enter smaller amounts and a whole number of lines.';
      return;
    }
    const maximum = BudgetCore.maxBid(target, shipping, rate);
    const finalCost = BudgetCore.effectiveCost(values.bid, shipping, rate);
    output.textContent = `Target total: ${currency.format(target)}. Shipping: ${currency.format(shipping)}. ` +
      (maximum == null ? 'No bid meets the target because shipping alone exceeds it. ' : `Maximum item bid: ${currency.format(maximum)}. `) +
      `The example bid plus shipping is ${currency.format(values.bid + shipping)} before cash back and ${currency.format(finalCost)} after cash back.`;
  }

  form.addEventListener('input', update);
  form.addEventListener('submit', event => event.preventDefault());
  update();
})();
