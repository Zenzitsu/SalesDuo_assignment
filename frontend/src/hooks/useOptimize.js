import { useCallback, useState } from 'react';
import { createOptimization } from '../api/client.js';

export function useOptimize() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const run = useCallback(async ({ asin, marketplace, manualInput }) => {
    setLoading(true);
    setError(null);
    try {
      const data = await createOptimization({ asin, marketplace, manualInput });
      setResult(data);
      return data;
    } catch (err) {
      setError({
        code: err.code || 'REQUEST_FAILED',
        message: err.message || 'Optimization failed.',
        retryable: Boolean(err.retryable),
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    loading,
    error,
    result,
    run,
    clearError,
  };
}
