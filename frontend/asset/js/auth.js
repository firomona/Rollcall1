/**
 * Softwood Authentication & Session Management
 */
window.SoftwoodAuth = (function () {
  const API = window.SoftwoodAPI;
  const UI = window.SoftwoodUI;
  const Validation = window.SoftwoodValidation;

  let currentUser = null;

  function getUser() {
    return currentUser;
  }

  function updateNavigation(user) {
    const isLoggedIn = Boolean(user && user.username);

    document.querySelectorAll('[data-auth="guest"]').forEach((el) => {
      el.hidden = isLoggedIn;
    });

    document.querySelectorAll('[data-auth="user"]').forEach((el) => {
      el.hidden = !isLoggedIn;
    });

    document.querySelectorAll('[data-user-name]').forEach((el) => {
      el.textContent = isLoggedIn ? user.username : '';
    });
  }

  async function initSession() {
    const res = await API.get('/session.php');
    if (res.ok && res.data) {
      currentUser = res.data.authenticated ? res.data.user : null;
      if (res.data.expired) {
        UI.showToast('Your previous session expired. Please sign in again.', 'warning');
      }
      updateNavigation(currentUser);
      return { ok: true, user: currentUser, expired: Boolean(res.data.expired) };
    }

    currentUser = null;
    updateNavigation(null);
    return { ok: false, user: null, message: res.message };
  }

  function bindLogout() {
    document.querySelectorAll('[data-logout-btn]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (btn.disabled) return;
        UI.setButtonLoading(btn, true, 'Signing out...');

        if (!API.getCsrfToken()) {
          await API.get('/session.php');
        }

        const res = await API.post('/logout.php', {});
        UI.setButtonLoading(btn, false);

        if (res.ok) {
          currentUser = null;
          updateNavigation(null);
          UI.showToast('Signed out successfully.', 'success');
          window.location.href = 'index.html';
        } else {
          UI.showToast(res.message || 'Unable to sign out. Please try again.', 'error');
        }
      });
    });
  }

  function initLoginPage() {
    const form = document.getElementById('login-form');
    if (!form) return;

    const alertBox = document.getElementById('login-alert');
    const submitBtn = document.getElementById('login-submit');
    let submitting = false;

    const params = new URLSearchParams(window.location.search);
    if (params.get('registered') === '1') {
      UI.showAlert(alertBox, 'Account created successfully. Please sign in with your new credentials.', 'success');
    } else if (params.get('expired') === '1') {
      UI.showAlert(alertBox, 'Your session expired. Please sign in again.', 'warning');
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submitting) return;

      Validation.clearFormErrors(form);
      UI.clearAlert(alertBox);

      const username = form.username.value;
      const password = form.password.value;

      const clientErrors = Validation.validateLogin(username, password);
      if (Object.keys(clientErrors).length > 0) {
        Validation.applyFieldErrors(form, clientErrors);
        return;
      }

      submitting = true;
      UI.setButtonLoading(submitBtn, true, 'Signing in...');

      if (!API.getCsrfToken()) {
        await API.get('/session.php');
      }

      const res = await API.post('/login.php', {
        username: username.trim(),
        password,
      });

      submitting = false;
      UI.setButtonLoading(submitBtn, false);

      if (res.ok && res.data && res.data.user) {
        currentUser = res.data.user;
        window.location.href = 'index.html';
        return;
      }

      if (res.errors && Object.keys(res.errors).length > 0) {
        Validation.applyFieldErrors(form, res.errors);
      }
      UI.showAlert(alertBox, res.message || 'Invalid username or password.', 'error');
    });
  }

  function initRegisterPage() {
    const form = document.getElementById('register-form');
    if (!form) return;

    const alertBox = document.getElementById('register-alert');
    const submitBtn = document.getElementById('register-submit');
    let submitting = false;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submitting) return;

      Validation.clearFormErrors(form);
      UI.clearAlert(alertBox);

      const username = form.username.value;
      const password = form.password.value;
      const confirmPassword = form.confirm_password.value;

      const clientErrors = Validation.validateRegister(username, password, confirmPassword);
      if (Object.keys(clientErrors).length > 0) {
        Validation.applyFieldErrors(form, clientErrors);
        return;
      }

      submitting = true;
      UI.setButtonLoading(submitBtn, true, 'Creating account...');

      if (!API.getCsrfToken()) {
        await API.get('/session.php');
      }

      const res = await API.post('/register.php', {
        username: username.trim(),
        password,
        confirm_password: confirmPassword,
      });

      submitting = false;
      UI.setButtonLoading(submitBtn, false);

      if (res.ok) {
        window.location.href = 'login.html?registered=1';
        return;
      }

      if (res.errors && Object.keys(res.errors).length > 0) {
        Validation.applyFieldErrors(form, res.errors);
      }
      UI.showAlert(alertBox, res.message || 'Registration failed. Please check your input.', 'error');
    });
  }

  return {
    getUser,
    updateNavigation,
    initSession,
    bindLogout,
    initLoginPage,
    initRegisterPage,
  };
})();
