import { fetchAmazonProduct } from './amazon/fetcher.js';
import { generateOptimizedListing } from './ai/groq.client.js';
import {
  createVersionedRun,
  findRunById,
  listRunsByAsin,
} from '../repositories/run.repository.js';
import { listProductsWithStats } from '../repositories/product.repository.js';
import { AppError } from '../utils/AppError.js';

function buildManualProduct({ asin, marketplace, manualInput }) {
  const title = manualInput.title.trim();
  const bullets = Array.isArray(manualInput.bullets)
    ? manualInput.bullets.map((b) => b.trim()).filter(Boolean)
    : [];
  const description =
    manualInput.description && manualInput.description.trim()
      ? manualInput.description.trim()
      : null;

  const warnings = ['Listing data was entered manually as an emergency fallback.'];
  if (!description) {
    warnings.push('No product description was provided; optimization relied on title and bullets.');
  }
  if (bullets.length === 0) {
    warnings.push('No feature bullets were provided in manual input.');
  }

  return {
    fetchSource: 'manual',
    product: {
      asin,
      marketplace,
      brand: manualInput.brand?.trim() || null,
      category: manualInput.category?.trim() || null,
      title,
      bullets,
      description,
      details: null,
    },
    warnings,
  };
}

/**
 * Orchestrates fetching (or manual input), AI optimization, compliance checks, and versioned DB persistence.
 * @param {{ asin: string, marketplace: string, manualInput?: object }} params
 * @returns {Promise<object>}
 */
export async function runOptimization({ asin, marketplace, manualInput }) {
  const sourceResult = manualInput
    ? buildManualProduct({ asin, marketplace, manualInput })
    : await fetchAmazonProduct({ asin, marketplace });

  const aiResult = await generateOptimizedListing(sourceResult.product);

  const combinedWarnings = [...new Set([...sourceResult.warnings, ...aiResult.warnings])];

  return createVersionedRun({
    asin,
    marketplace,
    fetchSource: sourceResult.fetchSource,
    originalTitle: sourceResult.product.title,
    originalBullets: sourceResult.product.bullets,
    originalDescription: sourceResult.product.description,
    optimizedTitle: aiResult.optimized.title,
    itemHighlights: aiResult.optimized.item_highlights,
    optimizedBullets: aiResult.optimized.bullets,
    optimizedDescription: aiResult.optimized.description,
    keywords: aiResult.optimized.keywords,
    warnings: combinedWarnings,
    modelName: aiResult.modelName,
    promptVersion: aiResult.promptVersion,
  });
}

export async function getOptimizationById(id) {
  const run = await findRunById(id);
  if (!run) {
    throw new AppError('PRODUCT_NOT_FOUND', `Optimization run #${id} not found.`, 404, false);
  }
  return run;
}

export async function getAllProducts() {
  return listProductsWithStats();
}

export async function getProductRuns(asin, marketplace) {
  const runs = await listRunsByAsin(asin, marketplace);
  return runs;
}
