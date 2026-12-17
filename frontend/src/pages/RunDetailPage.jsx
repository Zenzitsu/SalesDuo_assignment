import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getOptimizationRun } from '../api/client.js';
import { ComparisonView } from '../components/ComparisonView.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import layout from '../styles/layout.module.css';
import compStyles from '../components/Components.module.css';

export function RunDetailPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const compareMode = Boolean(searchParams.get('compare'));

  const [run, setRun] = useState(null);
  const [previousRun, setPreviousRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadRun = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const current = await getOptimizationRun(id);
      setRun(current);

      if (compareMode && current.previousRunId) {
        const prev = await getOptimizationRun(current.previousRunId);
        setPreviousRun(prev);
      } else {
        setPreviousRun(null);
      }
    } catch (err) {
      setError({
        code: err.code || 'FETCH_ERROR',
        message: err.message || 'Unable to load optimization run.',
        retryable: Boolean(err.retryable),
      });
    } finally {
      setLoading(false);
    }
  }, [id, compareMode]);

  useEffect(() => {
    loadRun();
  }, [loadRun]);

  function handleToggleCompare() {
    if (!run?.previousRunId) return;
    if (compareMode) {
      searchParams.delete('compare');
      setSearchParams(searchParams);
    } else {
      setSearchParams({ compare: String(run.previousRunId) });
    }
  }

  return (
    <div>
      <div
        className={layout.pageHeader}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 className={layout.pageTitle}>
            {run ? `${run.asin} — Version v${run.version}` : `Optimization Run #${id}`}
          </h1>
          <p className={layout.pageSubtitle}>
            {previousRun
              ? `Comparing optimized copy: v${previousRun.version} (left) vs v${run.version} (right).`
              : 'Original Amazon listing vs AI-optimized listing.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {run?.previousRunId && (
            <button
              type="button"
              className={compStyles.secondaryBtn}
              onClick={handleToggleCompare}
            >
              {compareMode
                ? 'Show Original vs Optimized'
                : `Compare with v${run.version - 1}`}
            </button>
          )}
          <Link className={compStyles.secondaryBtn} to="/history">
            All ASINs
          </Link>
        </div>
      </div>

      {loading && <div className="card">Loading optimization run...</div>}
      {!loading && error && <ErrorBanner error={error} onRetry={loadRun} />}
      {!loading && !error && run && (
        <ComparisonView run={run} compareWithRun={previousRun} />
      )}
    </div>
  );
}
