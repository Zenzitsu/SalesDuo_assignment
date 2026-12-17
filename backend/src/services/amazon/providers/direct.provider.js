import axios from 'axios';

const DIRECT_TIMEOUT_MS = 10000;

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
];

function buildHeaders(marketplace, attempt) {
  const acceptLanguage =
    marketplace === 'amazon.in' ? 'en-IN,en-GB;q=0.9,en-US;q=0.8,en;q=0.7' : 'en-US,en;q=0.9';

  return {
    'User-Agent': USER_AGENTS[attempt % USER_AGENTS.length],
    Accept:
      'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    'Accept-Language': acceptLanguage,
    'Accept-Encoding': 'gzip, deflate, br',
    'Cache-Control': 'no-cache',
    Pragma: 'no-cache',
    'Upgrade-Insecure-Requests': '1',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'none',
  };
}

/**
 * Directly fetches an Amazon product page with browser-like headers and one retry.
 * @param {string} url
 * @param {string} marketplace
 * @returns {Promise<{ status: number, html: string }>}
 */
export async function fetchDirect(url, marketplace) {
  let lastError;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await axios.get(url, {
        headers: buildHeaders(marketplace, attempt),
        timeout: DIRECT_TIMEOUT_MS,
        maxRedirects: 5,
        validateStatus: () => true,
      });

      const html = typeof response.data === 'string' ? response.data : String(response.data || '');

      if (response.status >= 200 && response.status < 400) {
        return { status: response.status, html };
      }

      if (response.status === 404) {
        return { status: 404, html };
      }

      // Retry once on 429/503/5xx
      if (attempt === 0) {
        continue;
      }

      return { status: response.status, html };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Direct fetch failed');
}
