import { useEffect, useState } from 'react';
import styles from './Components.module.css';

const ASIN_REGEX = /^[A-Z0-9]{10}$/;

export function AsinForm({
  onSubmit,
  loading,
  showManualFallback,
  onToggleManualFallback,
  initialAsin = '',
  initialMarketplace = 'amazon.com',
}) {
  const [asin, setAsin] = useState(initialAsin);
  const [marketplace, setMarketplace] = useState(initialMarketplace);
  const [validationError, setValidationError] = useState('');

  const [manualTitle, setManualTitle] = useState('');
  const [manualBrand, setManualBrand] = useState('');
  const [manualBullets, setManualBullets] = useState('');
  const [manualDescription, setManualDescription] = useState('');

  useEffect(() => {
    if (initialAsin) setAsin(initialAsin);
  }, [initialAsin]);

  useEffect(() => {
    if (initialMarketplace) setMarketplace(initialMarketplace);
  }, [initialMarketplace]);

  function handleAsinChange(e) {
    const next = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    setAsin(next);
    if (validationError) setValidationError('');
  }

  function handleSubmit(e) {
    e.preventDefault();
    const cleaned = asin.trim().toUpperCase();
    if (!ASIN_REGEX.test(cleaned)) {
      setValidationError('Enter a valid 10-character ASIN (letters A–Z and digits 0–9).');
      return;
    }

    if (showManualFallback) {
      if (manualTitle.trim().length < 3) {
        setValidationError('Manual product title must be at least 3 characters.');
        return;
      }

      const bulletsArray = manualBullets
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      onSubmit({
        asin: cleaned,
        marketplace,
        manualInput: {
          title: manualTitle.trim(),
          brand: manualBrand.trim() || null,
          bullets: bulletsArray,
          description: manualDescription.trim() || null,
        },
      });
      return;
    }

    onSubmit({ asin: cleaned, marketplace });
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <div className={styles.formRow}>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="asin-input">
            Amazon ASIN
          </label>
          <input
            id="asin-input"
            type="text"
            className={`${styles.input} ${styles.inputMono}`}
            value={asin}
            onChange={handleAsinChange}
            placeholder="e.g. B08N5WRWNW"
            maxLength={10}
            disabled={loading}
            autoComplete="off"
          />
          {validationError ? (
            <span className={styles.fieldError}>{validationError}</span>
          ) : (
            <span className={styles.fieldHint}>10 alphanumeric characters (A–Z, 0–9)</span>
          )}
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="marketplace-select">
            Marketplace
          </label>
          <select
            id="marketplace-select"
            className={styles.select}
            value={marketplace}
            onChange={(e) => setMarketplace(e.target.value)}
            disabled={loading}
          >
            <option value="amazon.com">amazon.com (US)</option>
            <option value="amazon.in">amazon.in (IN)</option>
          </select>
          <span className={styles.fieldHint}>Target Amazon domain</span>
        </div>

        <button type="submit" className={styles.primaryBtn} disabled={loading}>
          {loading
            ? 'Optimizing...'
            : showManualFallback
              ? 'Optimize Manual Listing'
              : 'Fetch & Optimize'}
        </button>
      </div>

      {showManualFallback && (
        <div className={styles.manualBox}>
          <div className={styles.manualActions} style={{ justifyContent: 'space-between' }}>
            <h3 className={styles.manualTitle}>Manual Listing Fallback (saved as source: manual)</h3>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => onToggleManualFallback(false)}
              disabled={loading}
            >
              Cancel Manual Entry
            </button>
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label} htmlFor="manual-title">
              Product Title *
            </label>
            <input
              id="manual-title"
              type="text"
              className={styles.input}
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="Paste the existing Amazon product title"
              disabled={loading}
            />
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label} htmlFor="manual-brand">
              Brand (optional)
            </label>
            <input
              id="manual-brand"
              type="text"
              className={styles.input}
              value={manualBrand}
              onChange={(e) => setManualBrand(e.target.value)}
              placeholder="e.g. AeroBrew"
              disabled={loading}
            />
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label} htmlFor="manual-bullets">
              Feature Bullets (one per line)
            </label>
            <textarea
              id="manual-bullets"
              className={styles.textarea}
              rows={4}
              value={manualBullets}
              onChange={(e) => setManualBullets(e.target.value)}
              placeholder="Paste existing bullet points, one per line"
              disabled={loading}
            />
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label} htmlFor="manual-description">
              Product Description (optional)
            </label>
            <textarea
              id="manual-description"
              className={styles.textarea}
              rows={4}
              value={manualDescription}
              onChange={(e) => setManualDescription(e.target.value)}
              placeholder="Paste existing product description or A+ text"
              disabled={loading}
            />
          </div>
        </div>
      )}
    </form>
  );
}
