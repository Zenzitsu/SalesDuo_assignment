import { optimizedListingZodSchema } from './schema.js';

const FORBIDDEN_TITLE_CHARS_REGEX = /[!$?_{}^¬¦]/g;
const PROMOTIONAL_TITLE_REGEX =
  /\b(best|best[\s-]?seller|bestselling|top[\s-]?rated|#1|number\s*1|cheapest|discount|sale|free\s*shipping|guaranteed|hot\s*item|limited\s*time|promo)\b/i;
const BANNED_DESCRIPTION_REGEX =
  /(\$\s?\d+|₹\s?\d+|free\s*shipping|fast\s*delivery|money[\s-]?back|guarantee|warranty\s*claim|best[\s-]?seller|#1|number\s*one|cures?|treats?\s+(disease|cancer|illness)|clinically\s+proven\s+to\s+cure|customer\s+reviews?|5[\s-]?star)/i;
const EMOJI_REGEX = /[\p{Extended_Pictographic}]/u;

function buildSourceText(product) {
  return [
    product.brand || '',
    product.category || '',
    product.title || '',
    ...(Array.isArray(product.bullets) ? product.bullets : []),
    product.description || '',
    product.details || '',
  ]
    .join(' ')
    .toLowerCase();
}

function extractNumbers(text) {
  const matches = String(text || '').match(/\b\d+(?:[.,]\d+)?\b/g);
  return matches ? matches.map((m) => m.replace(/,/g, '')) : [];
}

function countRepeatedWords(title) {
  const words = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);

  const counts = new Map();
  for (const word of words) {
    counts.set(word, (counts.get(word) || 0) + 1);
  }
  return [...counts.entries()].filter(([, count]) => count > 2);
}

function isAllCaps(text) {
  const letters = String(text || '').replace(/[^a-zA-Z]/g, '');
  return letters.length >= 4 && letters === letters.toUpperCase();
}

/**
 * Validates AI-generated listing output against structural rules and Amazon compliance policies.
 * Separates hardErrors (must be repaired or rejected) from softWarnings (repaired on first pass, saved as warnings if still present).
 * @param {unknown} rawOutput
 * @param {object} sourceProduct
 * @returns {{ validShape: boolean, data: object | null, hardErrors: string[], softWarnings: string[] }}
 */
export function validateAndCheckCompliance(rawOutput, sourceProduct) {
  const parsed = optimizedListingZodSchema.safeParse(rawOutput);
  if (!parsed.success) {
    const issueSummary = parsed.error.issues
      .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
      .join('; ');
    return {
      validShape: false,
      data: null,
      hardErrors: [`JSON does not match required schema: ${issueSummary}`],
      softWarnings: [],
    };
  }

  const data = {
    title: parsed.data.title.trim(),
    item_highlights: parsed.data.item_highlights.trim(),
    bullets: parsed.data.bullets.map((b) => b.trim()).filter(Boolean),
    description: parsed.data.description.trim(),
    keywords: parsed.data.keywords.map((k) => k.trim()).filter(Boolean),
  };

  const hardErrors = [];
  const softWarnings = [];

  // 1. Hard structural & length constraints
  if (data.title.length === 0 || data.title.length > 75) {
    hardErrors.push(`title must be 1–75 characters (got ${data.title.length}).`);
  }

  if (data.item_highlights.length === 0 || data.item_highlights.length > 125) {
    hardErrors.push(
      `item_highlights must be 1–125 characters (got ${data.item_highlights.length}).`
    );
  }

  if (data.bullets.length < 3 || data.bullets.length > 5) {
    hardErrors.push(`bullets must contain 3 to 5 items (got ${data.bullets.length}).`);
  }

  data.bullets.forEach((bullet, idx) => {
    if (bullet.length >= 255) {
      hardErrors.push(`bullet ${idx + 1} must be under 255 characters (got ${bullet.length}).`);
    }
  });

  if (data.description.length === 0 || data.description.length >= 2000) {
    hardErrors.push(
      `description must be 1–1999 characters (got ${data.description.length}).`
    );
  }

  if (data.keywords.length < 3 || data.keywords.length > 5) {
    hardErrors.push(`keywords must contain 3 to 5 phrases (got ${data.keywords.length}).`);
  }

  // 2. Soft compliance & quality checks
  const brandLower = (sourceProduct.brand || '').toLowerCase();
  const forbiddenMatches = data.title.match(FORBIDDEN_TITLE_CHARS_REGEX) || [];
  const disallowedChars = [...new Set(forbiddenMatches)].filter(
    (ch) => !brandLower.includes(ch.toLowerCase())
  );
  if (disallowedChars.length > 0) {
    softWarnings.push(
      `Title contains disallowed Amazon characters (${disallowedChars.join(' ')}) not found in the brand name.`
    );
  }

  const repeatedWords = countRepeatedWords(data.title);
  if (repeatedWords.length > 0) {
    softWarnings.push(
      `Title repeats word(s) more than twice: ${repeatedWords
        .map(([w, c]) => `"${w}" (${c}x)`)
        .join(', ')}.`
    );
  }

  if (PROMOTIONAL_TITLE_REGEX.test(data.title)) {
    softWarnings.push('Title contains promotional language discouraged by Amazon guidelines.');
  }

  data.bullets.forEach((bullet, idx) => {
    if (/[.!?]$/.test(bullet)) {
      softWarnings.push(`Bullet ${idx + 1} ends with punctuation.`);
    }
    if (EMOJI_REGEX.test(bullet)) {
      softWarnings.push(`Bullet ${idx + 1} contains emoji characters.`);
    }
    if (isAllCaps(bullet)) {
      softWarnings.push(`Bullet ${idx + 1} is written in ALL CAPS.`);
    }
  });

  const descClaimMatch = data.description.match(BANNED_DESCRIPTION_REGEX);
  if (descClaimMatch) {
    softWarnings.push(
      `Description includes restricted policy wording ("${descClaimMatch[0]}").`
    );
  }

  // 3. Keyword novelty check against original listing
  const originalListingText = [
    sourceProduct.title || '',
    ...(Array.isArray(sourceProduct.bullets) ? sourceProduct.bullets : []),
    sourceProduct.description || '',
  ]
    .join(' ')
    .toLowerCase();

  for (const kw of data.keywords) {
    if (originalListingText.includes(kw.toLowerCase())) {
      softWarnings.push(`Keyword "${kw}" already appears verbatim in the original listing.`);
    }
  }

  // 4. Number hallucination check (numbers in output absent from source)
  const sourceText = buildSourceText(sourceProduct);
  const sourceNumbers = new Set(extractNumbers(sourceText));
  const outputNumbers = new Set(
    extractNumbers([data.title, data.item_highlights, ...data.bullets, data.description].join(' '))
  );
  const unfamiliarNumbers = [...outputNumbers].filter((num) => !sourceNumbers.has(num));

  if (unfamiliarNumbers.length > 0) {
    softWarnings.push(
      `Verify numeric claims not found verbatim in source data: ${unfamiliarNumbers.join(', ')}.`
    );
  }

  return {
    validShape: true,
    data,
    hardErrors,
    softWarnings,
  };
}
