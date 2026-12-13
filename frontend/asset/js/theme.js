/**
 * Softwood Theme Management (Light / Dark)
 */
(function () {
  const STORAGE_KEY = (window.SOFTWOOD_CONFIG && window.SOFTWOOD_CONFIG.THEME_STORAGE_KEY) || 'softwood_theme';

  function getPreferredTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch (_) {
      // Ignore storage access errors
    }

    return 'light';
  }

  function applyTheme(theme) {
    const normalized = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', normalized);

    const isDark = normalized === 'dark';
    const actionLabel = isDark ? 'Switch to light mode' : 'Switch to dark mode';

    const toggleButtons = document.querySelectorAll('[data-theme-toggle]');
    toggleButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', actionLabel);
      btn.setAttribute('title', actionLabel);

      const labelEl = btn.querySelector('[data-theme-label]');
      if (labelEl) {
        labelEl.textContent = isDark ? 'Light mode' : 'Dark mode';
      }
    });
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (_) {
      // Ignore storage access errors
    }
    applyTheme(next);
  }

  // Apply immediately on script load to minimize flash
  applyTheme(getPreferredTheme());

  window.SoftwoodTheme = {
    init() {
      applyTheme(getPreferredTheme());
      document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
        if (btn.dataset.themeBound === 'true') return;
        btn.dataset.themeBound = 'true';
        btn.addEventListener('click', toggleTheme);
      });
    },
    applyTheme,
    toggleTheme,
  };
})();
