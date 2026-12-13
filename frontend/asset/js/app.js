/**
 * Softwood Application Bootstrap
 */
document.addEventListener('DOMContentLoaded', async () => {
  const Theme = window.SoftwoodTheme;
  const UI = window.SoftwoodUI;
  const Auth = window.SoftwoodAuth;
  const Employees = window.SoftwoodEmployees;

  if (Theme) Theme.init();
  if (UI) {
    UI.initMobileMenu();
    UI.initModalHandlers();
    UI.initPasswordToggles();
  }

  const page = document.body.dataset.page || '';
  if (Auth) {
    Auth.bindLogout();
  }

  const sessionResult = Auth ? await Auth.initSession() : { ok: false, user: null };

  if (page === 'home') {
    const guestView = document.getElementById('guest-view');
    const dashboardView = document.getElementById('dashboard-view');
    const backendBanner = document.getElementById('backend-status-banner');
    const backendRetryBtn = document.getElementById('backend-retry-btn');

    if (!sessionResult.ok && backendBanner) {
      const msgEl = backendBanner.querySelector('span');
      if (msgEl && sessionResult.message) {
        msgEl.textContent = sessionResult.message;
      }
      backendBanner.hidden = false;
      if (backendRetryBtn) {
        backendRetryBtn.addEventListener('click', () => window.location.reload());
      }
    }

    if (sessionResult.user) {
      if (guestView) guestView.hidden = true;
      if (dashboardView) dashboardView.hidden = false;
      if (Employees) Employees.initDashboard();
    } else {
      if (guestView) guestView.hidden = false;
      if (dashboardView) dashboardView.hidden = true;
    }
  } else if (page === 'login') {
    if (sessionResult.user) {
      window.location.href = 'index.html';
      return;
    }
    if (Auth) Auth.initLoginPage();
  } else if (page === 'register') {
    if (sessionResult.user) {
      window.location.href = 'index.html';
      return;
    }
    if (Auth) Auth.initRegisterPage();
  }
});
