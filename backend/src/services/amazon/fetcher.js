import { fetchDirect } from './providers/direct.provider.js';
import { fetchViaScraperApi } from './providers/scraperapi.provider.js';
import { detectBlock } from './blockDetector.js';
import { parseAmazonHtml } from './parser.js';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { logger } from '../../utils/logger.js';

const ALLOWED_MARKETPLACES = new Set(['amazon.com', 'amazon.in']);

/**
 * Builds an Amazon product URL exclusively from a validated ASIN and marketplace allow-list.
 * @param {string} asin
 * @param {string} marketplace
 * @returns {string}
 */
export function buildAmazonUrl(asin, marketplace) {
  if (!/^[A-Z0-9]{10}$/.test(asin)) {
    throw new AppError('INVALID_ASIN', 'ASIN must be 10 alphanumeric characters.', 400, false);
  }
  if (!ALLOWED_MARKETPLACES.has(marketplace)) {
    throw new AppError(
      'INVALID_ASIN',
      'Marketplace must be amazon.com or amazon.in.',
      400,
      false
    );
  }
  return `https://www.${marketplace}/dp/${asin}`;
}

/**
 * Fetches and parses an Amazon product page using direct fetch then ScraperAPI fallback.
 * @param {{ asin: string, marketplace: string }} params
 * @returns {Promise<{ fetchSource: 'direct'|'scraperapi', product: object, warnings: string[] }>}
 */
export async function fetchAmazonProduct({ asin, marketplace }) {
  const url = buildAmazonUrl(asin, marketplace);

  // 1. Direct provider
  try {
    const directRes = await fetchDirect(url, marketplace);
    const detection = detectBlock(directRes.status, directRes.html);

    if (detection.notFound) {
      throw new AppError(
        'PRODUCT_NOT_FOUND',
        `No Amazon product found for ASIN ${asin} on ${marketplace}.`,
        404,
        false
      );
    }

    if (!detection.blocked) {
      const parsed = parseAmazonHtml(directRes.html, { asin, marketplace });
      return { fetchSource: 'direct', ...parsed };
    }

    logger.warn('Direct Amazon fetch blocked, attempting fallback', {
      asin,
      marketplace,
      reason: detection.reason,
    });
  } catch (err) {
    if (err instanceof AppError && err.code === 'PRODUCT_NOT_FOUND') {
      throw err;
    }
    logger.warn('Direct Amazon fetch failed, attempting fallback', {
      asin,
      marketplace,
      error: err.message,
    });
  }

  // 2. ScraperAPI fallback
  if (!env.SCRAPER_API_KEY) {
    throw new AppError(
      'FETCH_BLOCKED',
      'Amazon blocked the direct request and SCRAPER_API_KEY is not configured. Retry or paste the listing details manually.',
      502,
      true
    );
  }

  try {
    const fallbackRes = await fetchViaScraperApi(url, marketplace);
    const detection = detectBlock(fallbackRes.status, fallbackRes.html);

    if (detection.notFound) {
      throw new AppError(
        'PRODUCT_NOT_FOUND',
        `No Amazon product found for ASIN ${asin} on ${marketplace}.`,
        404,
        false
      );
    }

    if (detection.blocked) {
      throw new AppError(
        'FETCH_BLOCKED',
        'Amazon blocked both direct and ScraperAPI requests. Please paste the listing manually to continue.',
        502,
        true
      );
    }

    const parsed = parseAmazonHtml(fallbackRes.html, { asin, marketplace });
    return { fetchSource: 'scraperapi', ...parsed };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    logger.error('ScraperAPI fallback failed', { asin, marketplace, error: err.message });
    throw new AppError(
      'FETCH_BLOCKED',
      'Unable to fetch the Amazon product page right now. You can retry or paste the listing manually.',
      502,
      true
    );
  }
}
