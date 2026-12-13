/**
 * Softwood Shared API Client
 * Uses same-origin /api/ requests so Vercel proxies securely to Render.
 */
window.SoftwoodAPI = (function () {
  const CONFIG = window.SOFTWOOD_CONFIG || {
    API_BASE: '/api',
    REQUEST_TIMEOUT_MS: 18000,
  };

  let csrfToken = '';

  function setCsrfToken(token) {
    if (typeof token === 'string' && token.length > 0) {
      csrfToken = token;
    }
  }

  function getCsrfToken() {
    return csrfToken;
  }

  async function request(endpoint, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const timeoutMs = options.timeoutMs || CONFIG.REQUEST_TIMEOUT_MS;
    const retries = typeof options.retries === 'number' ? options.retries : (method === 'GET' ? 1 : 0);

    const headers = {
      Accept: 'application/json',
    };

    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    if (method !== 'GET' && csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${CONFIG.API_BASE}${endpoint}`, {
        method,
        credentials: 'same-origin',
        cache: 'no-store',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      let payload = null;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        try {
          payload = await response.json();
        } catch (_) {
          payload = null;
        }
      }

      if (payload && payload.data && typeof payload.data.csrf_token === 'string') {
        setCsrfToken(payload.data.csrf_token);
      }

      if (!response.ok || !payload || payload.success === false) {
        const isGatewayTimeout = response.status >= 502 && response.status <= 504;
        let errorMessage = payload && payload.message ? payload.message : '';

        if (!errorMessage) {
          if (response.status === 401) {
            errorMessage = 'Your session has expired. Please sign in again.';
          } else if (isGatewayTimeout) {
            errorMessage = 'The backend service is temporarily unavailable. If it is waking up, please retry in a moment.';
          } else {
            const statusLabel = response.statusText ? `${response.status} ${response.statusText}` : String(response.status);
            errorMessage = `HTTP ${statusLabel} while requesting ${endpoint}.`;
          }
        }

        return {
          ok: false,
          status: response.status,
          message: errorMessage,
          data: payload ? payload.data || null : null,
          errors: (payload && payload.errors) || {},
          isNetworkError: false,
          isTimeout: false,
          isTransientUnavailable: isGatewayTimeout,
        };
      }

      return {
        ok: true,
        status: response.status,
        message: payload.message || 'OK',
        data: payload.data || null,
        errors: {},
        isNetworkError: false,
        isTimeout: false,
        isTransientUnavailable: false,
      };
    } catch (error) {
      clearTimeout(timeoutId);
      const isTimeout = error && error.name === 'AbortError';

      if (retries > 0) {
        return request(endpoint, {
          ...options,
          retries: retries - 1,
        });
      }

      return {
        ok: false,
        status: 0,
        message: isTimeout
          ? 'The server is taking longer than expected to respond. It may be waking up. Please retry.'
          : 'Unable to connect to the server. Please check your connection and try again.',
        data: null,
        errors: {},
        isNetworkError: !isTimeout,
        isTimeout,
        isTransientUnavailable: true,
      };
    }
  }

  return {
    request,
    getCsrfToken,
    setCsrfToken,
    get(endpoint, options = {}) {
      return request(endpoint, { ...options, method: 'GET' });
    },
    post(endpoint, body = {}, options = {}) {
      return request(endpoint, { ...options, method: 'POST', body });
    },
    patch(endpoint, body = {}, options = {}) {
      return request(endpoint, { ...options, method: 'PATCH', body });
    },
    del(endpoint, body = {}, options = {}) {
      return request(endpoint, { ...options, method: 'DELETE', body });
    },
  };
})();
