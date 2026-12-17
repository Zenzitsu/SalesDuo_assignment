import * as cheerio from 'cheerio';
import { AMAZON_SELECTORS } from './selectors.js';
import { AppError } from '../../utils/AppError.js';

const MAX_DESCRIPTION_CHARS = 8000;
const MAX_DETAILS_CHARS = 4000;

function collapseWhitespace(text) {
  return String(text || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanElementText($, el) {
  const clone = $(el).clone();
  clone.find('script, style, noscript, svg, template').remove();
  return collapseWhitespace(clone.text());
}

function extractTitle($) {
  for (const selector of AMAZON_SELECTORS.title) {
    const el = $(selector).first();
    if (!el.length) continue;

    if (selector.startsWith('meta[')) {
      const content = collapseWhitespace(el.attr('content'));
      if (content) {
        return content.replace(/^Amazon\.(com|in)\s*:\s*/i, '').trim();
      }
    } else {
      const text = collapseWhitespace(el.text());
      if (text) return text;
    }
  }
  return '';
}

function extractBullets($) {
  for (const selector of AMAZON_SELECTORS.bullets) {
    const items = [];
    $(selector).each((_, el) => {
      const text = cleanElementText($, el);
      // Filter out Amazon's UI placeholder or empty bullets
      if (text && !/^make sure this fits/i.test(text) && text.length > 2) {
        items.push(text);
      }
    });

    if (items.length > 0) {
      return [...new Set(items)].slice(0, 10);
    }
  }
  return [];
}

function extractDescription($) {
  for (const selector of AMAZON_SELECTORS.description) {
    const el = $(selector).first();
    if (!el.length) continue;
    const text = cleanElementText($, el);
    if (text && text.length > 10) {
      return text.length > MAX_DESCRIPTION_CHARS
        ? `${text.slice(0, MAX_DESCRIPTION_CHARS)}...`
        : text;
    }
  }
  return null;
}

function extractBrand($) {
  for (const selector of AMAZON_SELECTORS.brand) {
    const text = collapseWhitespace($(selector).first().text());
    if (text) {
      return text
        .replace(/^Visit the\s+/i, '')
        .replace(/\s+Store$/i, '')
        .replace(/^Brand:\s*/i, '')
        .trim();
    }
  }
  return null;
}

function extractCategory($) {
  const crumbs = [];
  for (const selector of AMAZON_SELECTORS.breadcrumbs) {
    $(selector).each((_, el) => {
      const text = collapseWhitespace($(el).text());
      if (text) crumbs.push(text);
    });
  }
  return crumbs.length > 0 ? crumbs.join(' > ') : null;
}

function extractDetails($) {
  const pairs = [];
  for (const selector of AMAZON_SELECTORS.detailRows) {
    $(selector).each((_, el) => {
      const row = $(el);
      if (row.is('tr')) {
        const key = collapseWhitespace(row.find('th').first().text());
        const val = collapseWhitespace(row.find('td').first().text());
        if (key && val && !/customer reviews|best sellers rank/i.test(key)) {
          pairs.push(`${key}: ${val}`);
        }
      } else {
        const text = cleanElementText($, el);
        if (text && !/customer reviews|best sellers rank/i.test(text)) {
          pairs.push(text);
        }
      }
    });
  }

  const combined = [...new Set(pairs)].join('; ');
  if (!combined) return null;
  return combined.length > MAX_DETAILS_CHARS
    ? `${combined.slice(0, MAX_DETAILS_CHARS)}...`
    : combined;
}

/**
 * Parses raw Amazon product HTML into structured product fields and initial warnings.
 * Throws FETCH_BLOCKED if no product title can be extracted (200 soft-block or unparseable page).
 * @param {string} html
 * @param {{ asin: string, marketplace: string }} context
 * @returns {{ product: object, warnings: string[] }}
 */
export function parseAmazonHtml(html, { asin, marketplace }) {
  const $ = cheerio.load(html || '');
  const title = extractTitle($);

  if (!title) {
    throw new AppError(
      'FETCH_BLOCKED',
      'Amazon returned a page without a product title (likely blocked or unrecognized markup). You can retry or paste the listing manually.',
      502,
      true
    );
  }

  const bullets = extractBullets($);
  const description = extractDescription($);
  const brand = extractBrand($);
  const category = extractCategory($);
  const details = extractDetails($);
  const warnings = [];

  if (description === null) {
    warnings.push(
      'No product description was found on the source page; optimization relied on title, bullets, and product details.'
    );
  }

  if (bullets.length === 0) {
    warnings.push('No feature bullets were found on the source page.');
  }

  if (bullets.length === 0 && !description && !details) {
    warnings.push('Only the product title was available; output detail may be limited.');
  }

  return {
    product: {
      asin,
      marketplace,
      brand,
      category,
      title,
      bullets,
      description,
      details,
    },
    warnings,
  };
}
