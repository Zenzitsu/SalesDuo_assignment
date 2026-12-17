import axios from 'axios';
import { env } from '../../../config/env.js';

const SCRAPER_API_TIMEOUT_MS = 30000;

/**
 * Fetches an Amazon product page via ScraperAPI as a fallback when direct requests are blocked.
 * @param {string} url
 * @param {string} marketplace
 * @returns {Promise<{ status: number, html: string }>}
 */
export async function fetchViaScraperApi(url, marketplace) {
  if (!env.SCRAPER_API_KEY) {
    throw new Error('SCRAPER_API_KEY is not configured');
  }

  const countryCode = marketplace === 'amazon.in' ? 'in' : 'us';

  const response = await axios.get('https://api.scraperapi.com', {
    params: {
      api_key: env.SCRAPER_API_KEY,
      url,
      country_code: countryCode,
    },
    timeout: SCRAPER_API_TIMEOUT_MS,
    validateStatus: () => true,
  });

  const html = typeof response.data === 'string' ? response.data : String(response.data || '');
  return { status: response.status, html };
}
