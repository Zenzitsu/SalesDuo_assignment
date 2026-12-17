const BLOCK_PATTERNS = [
  /robot\s*check/i,
  /type the characters you see in this image/i,
  /enter the characters you see below/i,
  /\/errors\/validatecaptcha/i,
  /opfcaptcha/i,
  /sorry,\s*we just need to make sure you're not a robot/i,
  /automated access to amazon data/i,
];

const NOT_FOUND_PATTERNS = [
  /looking for something\?/i,
  /we couldn't find that page/i,
  /the web address you entered is not a functioning page on our site/i,
];

/**
 * Inspects HTTP status and HTML body to determine if Amazon blocked or failed the request.
 * @param {number} status
 * @param {string} html
 * @returns {{ blocked: boolean, notFound: boolean, reason: string | null }}
 */
export function detectBlock(status, html = '') {
  if (status === 429 || status === 503 || status === 403) {
    return { blocked: true, notFound: false, reason: `HTTP ${status} from Amazon` };
  }

  for (const pattern of BLOCK_PATTERNS) {
    if (pattern.test(html)) {
      return { blocked: true, notFound: false, reason: 'CAPTCHA or Robot Check detected' };
    }
  }

  if (status === 404 || NOT_FOUND_PATTERNS.some((pattern) => pattern.test(html))) {
    return { blocked: false, notFound: true, reason: 'Amazon product page not found (404)' };
  }

  return { blocked: false, notFound: false, reason: null };
}
