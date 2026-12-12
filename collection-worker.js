importScripts('./collection-core.js');

self.addEventListener('message', (event) => {
  const { requestId, entries, spots } = event.data || {};
  try {
    const result = self.CollectionCore.calculateHoldings(entries, spots);
    self.postMessage({ requestId, result });
  } catch (error) {
    self.postMessage({ requestId, error: error instanceof Error ? error.message : String(error) });
  }
});
