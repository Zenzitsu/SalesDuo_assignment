import { memoryStore } from '../config/db.js';

/**
 * Lists all tracked products along with run counts and latest run metadata from memory.
 * @returns {Promise<Array<object>>}
 */
export async function listProductsWithStats() {
  const results = [];

  for (const product of memoryStore.products) {
    const productRuns = memoryStore.runs
      .filter((r) => r.productId === product.id)
      .sort((a, b) => b.version - a.version);

    if (productRuns.length === 0) continue;

    const latest = productRuns[0];
    results.push({
      id: product.id,
      asin: product.asin,
      marketplace: product.marketplace,
      runCount: productRuns.length,
      latestVersion: latest.version,
      lastRunAt: latest.createdAt,
      latestRunId: latest.id,
      latestTitle: latest.optimized.title,
      latestFetchSource: latest.fetchSource,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    });
  }

  return results.sort((a, b) => {
    const timeDiff = new Date(b.lastRunAt).getTime() - new Date(a.lastRunAt).getTime();
    return timeDiff !== 0 ? timeDiff : b.id - a.id;
  });
}
