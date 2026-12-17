const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000').replace(
  /\/+$/,
  ''
);

export class ApiError extends Error {
  constructor(code, message, status, retryable = false) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new ApiError(
      'NETWORK_ERROR',
      'Unable to reach the API server. Check that the backend is running.',
      0,
      true
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // Non-JSON response
  }

  if (!response.ok) {
    const errObj = payload?.error;
    throw new ApiError(
      errObj?.code || 'REQUEST_FAILED',
      errObj?.message || `Request failed with status ${response.status}.`,
      response.status,
      Boolean(errObj?.retryable)
    );
  }

  return payload?.data;
}

export function createOptimization({ asin, marketplace, manualInput }) {
  return request('/api/optimizations', {
    method: 'POST',
    body: JSON.stringify({
      asin,
      marketplace,
      ...(manualInput ? { manualInput } : {}),
    }),
  });
}

export function getOptimizationRun(id) {
  return request(`/api/optimizations/${id}`);
}

export function getProducts() {
  return request('/api/products');
}

export function getProductRuns(asin, marketplace) {
  const query = marketplace ? `?marketplace=${encodeURIComponent(marketplace)}` : '';
  return request(`/api/products/${encodeURIComponent(asin)}/runs${query}`);
}
