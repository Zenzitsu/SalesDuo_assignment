import test from 'node:test';
import assert from 'node:assert/strict';
import { memoryStore } from '../src/config/db.js';
import {
  createVersionedRun,
  findRunById,
  listRunsByAsin,
} from '../src/repositories/run.repository.js';
import { listProductsWithStats } from '../src/repositories/product.repository.js';

test('stores versioned optimization runs in memory and tracks previousRunId', async () => {
  memoryStore.nextProductId = 1;
  memoryStore.nextRunId = 1;
  memoryStore.products = [];
  memoryStore.runs = [];

  const v1 = await createVersionedRun({
    asin: 'B0TEST1234',
    marketplace: 'amazon.com',
    fetchSource: 'direct',
    originalTitle: 'Original Title',
    originalBullets: ['Bullet A', 'Bullet B', 'Bullet C'],
    originalDescription: 'Original description.',
    optimizedTitle: 'Optimized Title v1',
    itemHighlights: 'Feature one, feature two',
    optimizedBullets: ['Benefit 1', 'Benefit 2', 'Benefit 3'],
    optimizedDescription: 'Optimized description v1.',
    keywords: ['kw one', 'kw two', 'kw three'],
    warnings: [],
    modelName: 'openai/gpt-oss-120b',
    promptVersion: 'v1',
  });

  assert.equal(v1.version, 1);
  assert.equal(v1.previousRunId, null);

  const v2 = await createVersionedRun({
    asin: 'B0TEST1234',
    marketplace: 'amazon.com',
    fetchSource: 'scraperapi',
    originalTitle: 'Original Title',
    originalBullets: ['Bullet A', 'Bullet B', 'Bullet C'],
    originalDescription: 'Original description.',
    optimizedTitle: 'Optimized Title v2',
    itemHighlights: 'Feature one, feature two',
    optimizedBullets: ['Benefit 1', 'Benefit 2', 'Benefit 3'],
    optimizedDescription: 'Optimized description v2.',
    keywords: ['kw one', 'kw two', 'kw three'],
    warnings: ['Soft note'],
    modelName: 'openai/gpt-oss-120b',
    promptVersion: 'v1',
  });

  assert.equal(v2.version, 2);
  assert.equal(v2.previousRunId, v1.id);

  const fetched = await findRunById(v2.id);
  assert.equal(fetched.optimized.title, 'Optimized Title v2');
  assert.equal(fetched.previousRunId, v1.id);

  const history = await listRunsByAsin('B0TEST1234', 'amazon.com');
  assert.equal(history.length, 2);
  assert.equal(history[0].version, 2);
  assert.equal(history[1].version, 1);

  const products = await listProductsWithStats();
  assert.equal(products.length, 1);
  assert.equal(products[0].runCount, 2);
  assert.equal(products[0].latestVersion, 2);
});
