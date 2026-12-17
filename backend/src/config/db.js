/**
 * In-memory prototype storage replacing MySQL for products and versioned optimization runs.
 * Data persists for the lifetime of the Node.js process.
 */
export const memoryStore = {
  nextProductId: 1,
  nextRunId: 1,
  /** @type {Array<{ id: number, asin: string, marketplace: string, createdAt: string, updatedAt: string }>} */
  products: [],
  /** @type {Array<object>} */
  runs: [],
};

export async function checkStorageHealth() {
  return true;
}
