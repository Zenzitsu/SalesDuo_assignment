import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAmazonHtml } from '../src/services/amazon/parser.js';
import { detectBlock } from '../src/services/amazon/blockDetector.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixturesDir = path.join(__dirname, 'fixtures');

async function loadFixture(name) {
  return fs.readFile(path.join(fixturesDir, name), 'utf8');
}

test('parses simple product HTML with title, bullets, description, brand, and details', async () => {
  const html = await loadFixture('simple-product.html');
  const { product, warnings } = parseAmazonHtml(html, {
    asin: 'B0TEST1234',
    marketplace: 'amazon.com',
  });

  assert.equal(
    product.title,
    'AeroBrew Stainless Steel Pour Over Kettle with Thermometer, 1.0 Liter Matte Black'
  );
  assert.equal(product.brand, 'AeroBrew');
  assert.equal(product.category, 'Home & Kitchen > Coffee & Tea');
  assert.equal(product.bullets.length, 3);
  assert.match(product.description, /compatible with gas, electric, and induction stovetops/i);
  assert.match(product.details, /Material: 304 Stainless Steel/);
  assert.deepEqual(warnings, []);
});

test('strips scripts and styles from A+ content and falls back to productFactsDesktopExpander', async () => {
  const html = await loadFixture('aplus-product.html');
  const { product, warnings } = parseAmazonHtml(html, {
    asin: 'B0APLUS123',
    marketplace: 'amazon.com',
  });

  assert.equal(product.brand, 'LuminaDesk');
  assert.equal(product.bullets.length, 3);
  assert.ok(!product.description.includes('console.log'));
  assert.ok(!product.description.includes('.aplus-banner'));
  assert.match(product.description, /CRI 95\+ LEDs/);
  assert.deepEqual(warnings, []);
});

test('handles missing description with null and emits a warning', async () => {
  const html = await loadFixture('no-description.html');
  const { product, warnings } = parseAmazonHtml(html, {
    asin: 'B0NODESCR1',
    marketplace: 'amazon.in',
  });

  assert.equal(product.description, null);
  assert.equal(product.bullets.length, 3);
  assert.ok(warnings.some((w) => /no product description/i.test(w)));
});

test('detects CAPTCHA block and rejects empty title pages', async () => {
  const html = await loadFixture('captcha-page.html');
  const detection = detectBlock(200, html);

  assert.equal(detection.blocked, true);
  assert.equal(detection.notFound, false);

  assert.throws(
    () => parseAmazonHtml(html, { asin: 'B0BLOCKED1', marketplace: 'amazon.com' }),
    (err) => err.code === 'FETCH_BLOCKED'
  );
});
