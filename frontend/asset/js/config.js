/**
 * Softwood Frontend Configuration
 */
(function () {
  const host = window.location.hostname;
  const path = window.location.pathname;
  const isLocalHost = host === 'localhost' || host === '127.0.0.1';
  const isXamppFrontend = /^\/softwood\/frontend(\/|$)/i.test(path);

  window.SOFTWOOD_CONFIG = Object.freeze({
    API_BASE: isLocalHost && isXamppFrontend ? '/Softwood/backend/api' : '/api',
    REQUEST_TIMEOUT_MS: 18000,
    THEME_STORAGE_KEY: 'softwood_theme',
    PAGE_SIZE: 25,
  });
})();
