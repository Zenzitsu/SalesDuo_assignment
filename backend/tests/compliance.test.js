import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAndCheckCompliance } from '../src/services/ai/compliance.js';

const sourceProduct = {
  asin: 'B0TEST1234',
  marketplace: 'amazon.com',
  brand: 'AeroBrew',
  category: 'Home & Kitchen',
  title: 'AeroBrew 1L Stainless Steel Kettle',
  bullets: [
    '304 stainless steel body holds 1 liter.',
    'Built-in lid thermometer tracks water temperature.',
    'Works on gas, electric, and induction stovetops.',
  ],
  description: 'Brew pour-over coffee with precision temperature control.',
  details: 'Capacity: 1 Liter; Material: 304 Stainless Steel',
};

test('passes compliant AI output with zero hard errors and zero soft warnings', () => {
  const output = {
    title: 'AeroBrew Pour Over Kettle 1L 304 Stainless Steel',
    item_highlights: 'Built-in lid thermometer, induction compatible, gooseneck spout',
    bullets: [
      'Precise pouring control with a balanced gooseneck spout for clean saturation',
      'Accurate brew temperature tracking using the built-in lid thermometer',
      'Durable rust resistance thanks to 304 stainless steel construction',
    ],
    description:
      'AeroBrew brings repeatable pour-over brewing to your kitchen with a 1 liter 304 stainless steel kettle.\n\nCompatible with gas, electric, and induction stovetops for everyday convenience.',
    keywords: ['gooseneck coffee kettle', 'induction pour over pot', 'stovetop tea kettle'],
  };

  const result = validateAndCheckCompliance(output, sourceProduct);
  assert.equal(result.validShape, true);
  assert.deepEqual(result.hardErrors, []);
  assert.deepEqual(result.softWarnings, []);
});

test('flags hard errors when title exceeds 75 chars or bullet count is under 3', () => {
  const output = {
    title: 'AeroBrew '.repeat(12),
    item_highlights: 'Stainless steel kettle',
    bullets: ['Only two bullets here', 'Second bullet only'],
    description: 'Short description.',
    keywords: ['coffee kettle', 'tea pot', 'pour over'],
  };

  const result = validateAndCheckCompliance(output, sourceProduct);
  assert.equal(result.validShape, true);
  assert.ok(result.hardErrors.some((e) => /title must be 1–75/i.test(e)));
  assert.ok(result.hardErrors.some((e) => /bullets must contain 3 to 5/i.test(e)));
});

test('detects soft warnings for invented numbers, repeated words, and existing keywords', () => {
  const output = {
    title: 'AeroBrew Kettle Kettle Kettle 2L!',
    item_highlights: 'Stainless steel, 5-year warranty',
    bullets: [
      'Holds 2 liters of water for large batches.',
      'COMPATIBLE WITH ALL STOVETOPS',
      'Built-in thermometer tracks temperature',
    ],
    description: 'Best #1 kettle with free shipping and 30 day money back guarantee.',
    keywords: ['stainless steel kettle', 'pour over brewer', 'barista gooseneck'],
  };

  const result = validateAndCheckCompliance(output, sourceProduct);
  assert.equal(result.validShape, true);
  assert.deepEqual(result.hardErrors, []);
  assert.ok(result.softWarnings.some((w) => /repeats word/i.test(w)));
  assert.ok(result.softWarnings.some((w) => /disallowed amazon characters/i.test(w)));
  assert.ok(result.softWarnings.some((w) => /ends with punctuation/i.test(w)));
  assert.ok(result.softWarnings.some((w) => /ALL CAPS/i.test(w)));
  assert.ok(result.softWarnings.some((w) => /restricted policy wording/i.test(w)));
  assert.ok(result.softWarnings.some((w) => /already appears verbatim/i.test(w)));
  assert.ok(result.softWarnings.some((w) => /numeric claims/i.test(w)));
});
