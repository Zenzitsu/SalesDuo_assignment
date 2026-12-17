import { memoryStore } from '../config/db.js';

function attachPreviousRunId(run) {
  if (!run) return null;
  const previous = memoryStore.runs.find(
    (r) => r.productId === run.productId && r.version === run.version - 1
  );
  return {
    ...run,
    previousRunId: previous ? previous.id : null,
  };
}

/**
 * Atomically ensures the product exists in memory, increments version, and stores the run.
 * @param {object} payload
 * @returns {Promise<object>}
 */
export async function createVersionedRun(payload) {
  const now = new Date().toISOString();

  let product = memoryStore.products.find(
    (p) => p.asin === payload.asin && p.marketplace === payload.marketplace
  );

  if (!product) {
    product = {
      id: memoryStore.nextProductId++,
      asin: payload.asin,
      marketplace: payload.marketplace,
      createdAt: now,
      updatedAt: now,
    };
    memoryStore.products.push(product);
  } else {
    product.updatedAt = now;
  }

  const maxVersion = memoryStore.runs
    .filter((r) => r.productId === product.id)
    .reduce((max, r) => (r.version > max ? r.version : max), 0);

  const nextVersion = maxVersion + 1;

  const newRun = {
    id: memoryStore.nextRunId++,
    productId: product.id,
    asin: product.asin,
    marketplace: product.marketplace,
    version: nextVersion,
    fetchSource: payload.fetchSource,
    original: {
      title: payload.originalTitle,
      bullets: Array.isArray(payload.originalBullets) ? [...payload.originalBullets] : [],
      description: payload.originalDescription ?? null,
    },
    optimized: {
      title: payload.optimizedTitle,
      itemHighlights: payload.itemHighlights,
      bullets: Array.isArray(payload.optimizedBullets) ? [...payload.optimizedBullets] : [],
      description: payload.optimizedDescription,
      keywords: Array.isArray(payload.keywords) ? [...payload.keywords] : [],
    },
    warnings: Array.isArray(payload.warnings) ? [...payload.warnings] : [],
    modelName: payload.modelName,
    promptVersion: payload.promptVersion,
    createdAt: now,
  };

  memoryStore.runs.push(newRun);
  return attachPreviousRunId(newRun);
}

/**
 * Fetches a single optimization run by ID from memory.
 * @param {number} id
 * @returns {Promise<object|null>}
 */
export async function findRunById(id) {
  const run = memoryStore.runs.find((r) => r.id === id);
  return attachPreviousRunId(run || null);
}

/**
 * Lists optimization runs for an ASIN (optionally filtered by marketplace), newest first.
 * @param {string} asin
 * @param {string} [marketplace]
 * @returns {Promise<Array<object>>}
 */
export async function listRunsByAsin(asin, marketplace) {
  const runs = memoryStore.runs
    .filter((r) => r.asin === asin && (!marketplace || r.marketplace === marketplace))
    .sort((a, b) => {
      const timeDiff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return timeDiff !== 0 ? timeDiff : b.version - a.version;
    });

  return runs.map(attachPreviousRunId);
}
