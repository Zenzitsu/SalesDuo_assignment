import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AsinForm } from '../components/AsinForm.jsx';
import { ProgressState } from '../components/ProgressState.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { ComparisonView } from '../components/ComparisonView.jsx';
import { useOptimize } from '../hooks/useOptimize.js';
import layout from '../styles/layout.module.css';

export function OptimizePage() {
  const [searchParams] = useSearchParams();
  const initialAsin = searchParams.get('asin') || '';
  const initialMarketplace = searchParams.get('marketplace') || 'amazon.com';

  const { loading, error, result, run, clearError } = useOptimize();
  const [lastRequest, setLastRequest] = useState(null);
  const [showManualFallback, setShowManualFallback] = useState(false);

  async function handleSubmit(payload) {
    setLastRequest(payload);
    const saved = await run(payload);
    if (saved) {
      setShowManualFallback(false);
    }
  }

  function handleRetry() {
    if (lastRequest) {
      handleSubmit(lastRequest);
    }
  }

  function handleOpenManual() {
    clearError();
    setShowManualFallback(true);
  }

  return (
    <div>
      <div className={layout.pageHeader}>
        <h1 className={layout.pageTitle}>Optimize an Amazon Product Listing</h1>
        <p className={layout.pageSubtitle}>
          Fetch live product copy by ASIN, generate compliant listing improvements, and store
          every run as a new version.
        </p>
      </div>

      <AsinForm
        onSubmit={handleSubmit}
        loading={loading}
        showManualFallback={showManualFallback}
        onToggleManualFallback={setShowManualFallback}
        initialAsin={initialAsin}
        initialMarketplace={initialMarketplace}
      />

      {loading && <ProgressState />}

      {!loading && error && (
        <ErrorBanner
          error={error}
          onRetry={lastRequest ? handleRetry : null}
          onOpenManual={handleOpenManual}
        />
      )}

      {!loading && result && <ComparisonView run={result} />}
    </div>
  );
}
