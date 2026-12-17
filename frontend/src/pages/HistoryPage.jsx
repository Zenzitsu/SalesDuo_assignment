import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getProductRuns, getProducts } from '../api/client.js';
import { HistoryList } from '../components/HistoryList.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import layout from '../styles/layout.module.css';
import compStyles from '../components/Components.module.css';

export function HistoryPage() {
  const { asin } = useParams();
  const [searchParams] = useSearchParams();
  const marketplace = searchParams.get('marketplace') || undefined;
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = asin ? await getProductRuns(asin, marketplace) : await getProducts();
      setItems(data || []);
    } catch (err) {
      setError({
        code: err.code || 'FETCH_ERROR',
        message: err.message || 'Failed to load history.',
        retryable: true,
      });
    } finally {
      setLoading(false);
    }
  }, [asin, marketplace]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleCompareVersion(run) {
    if (run.previousRunId) {
      navigate(`/runs/${run.id}?compare=${run.previousRunId}`);
    }
  }

  return (
    <div>
      <div
        className={layout.pageHeader}
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}
      >
        <div>
          <h1 className={layout.pageTitle}>
            {asin ? `Version History: ${asin.toUpperCase()}` : 'Optimization History'}
          </h1>
          <p className={layout.pageSubtitle}>
            {asin
              ? `All saved optimization runs${marketplace ? ` on ${marketplace}` : ''}, newest first.`
              : 'Every tracked ASIN and its latest saved optimization run.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {asin && (
            <>
              <Link className={compStyles.secondaryBtn} to="/history">
                All ASINs
              </Link>
              <Link
                className={compStyles.primaryBtn}
                to={`/?asin=${encodeURIComponent(asin.toUpperCase())}${
                  marketplace ? `&marketplace=${encodeURIComponent(marketplace)}` : ''
                }`}
              >
                Optimize New Version
              </Link>
            </>
          )}
        </div>
      </div>

      {loading && <div className="card">Loading history...</div>}
      {!loading && error && <ErrorBanner error={error} onRetry={loadData} />}
      {!loading && !error && (
        <HistoryList
          mode={asin ? 'runs' : 'products'}
          items={items}
          onCompareVersion={handleCompareVersion}
        />
      )}
    </div>
  );
}
