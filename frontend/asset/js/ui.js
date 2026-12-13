/**
 * Softwood UI Utilities: Toasts, Alerts, Modals, Menus, Password Toggles
 */
window.SoftwoodUI = (function () {
  let activeModal = null;
  let lastTrigger = null;

  function showToast(message, type = 'info', durationMs = 4500) {
    const container = document.getElementById('toast-container');
    if (!container || !message) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'status');

    const text = document.createElement('span');
    text.textContent = message;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast-close';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.innerHTML = '&times;';

    const dismiss = () => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    };

    closeBtn.addEventListener('click', dismiss);
    toast.appendChild(text);
    toast.appendChild(closeBtn);
    container.appendChild(toast);

    if (durationMs > 0) {
      setTimeout(dismiss, durationMs);
    }
  }

  function showAlert(containerEl, message, type = 'error') {
    if (!containerEl) return;
    containerEl.className = `alert alert-${type}`;
    containerEl.textContent = message;
    containerEl.hidden = false;
  }

  function clearAlert(containerEl) {
    if (!containerEl) return;
    containerEl.textContent = '';
    containerEl.hidden = true;
  }

  function setButtonLoading(buttonEl, isLoading, loadingText = 'Please wait...') {
    if (!buttonEl) return;
    if (isLoading) {
      if (!buttonEl.dataset.originalHtml) {
        buttonEl.dataset.originalHtml = buttonEl.innerHTML;
      }
      buttonEl.disabled = true;
      buttonEl.innerHTML = '';
      const spinner = document.createElement('span');
      spinner.className = 'btn-spinner';
      spinner.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = loadingText;
      buttonEl.appendChild(spinner);
      buttonEl.appendChild(label);
    } else {
      buttonEl.disabled = false;
      if (buttonEl.dataset.originalHtml) {
        buttonEl.innerHTML = buttonEl.dataset.originalHtml;
      }
    }
  }

  function getFocusableElements(container) {
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function openModal(modalEl, triggerEl = null) {
    if (!modalEl) return;
    lastTrigger = triggerEl || document.activeElement;
    activeModal = modalEl;
    modalEl.hidden = false;
    document.body.style.overflow = 'hidden';

    const focusable = getFocusableElements(modalEl);
    if (focusable.length > 0) {
      focusable[0].focus();
    }
  }

  function closeModal(modalEl = activeModal) {
    if (!modalEl) return;
    modalEl.hidden = true;
    document.body.style.overflow = '';
    if (activeModal === modalEl) {
      activeModal = null;
    }
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
      lastTrigger = null;
    }
  }

  function initModalHandlers() {
    document.addEventListener('keydown', (event) => {
      if (!activeModal) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal(activeModal);
        return;
      }

      if (event.key === 'Tab') {
        const focusable = getFocusableElements(activeModal);
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    document.querySelectorAll('[data-modal-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = btn.closest('.modal-backdrop');
        closeModal(modal);
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop) {
          closeModal(backdrop);
        }
      });
    });
  }

  function initMobileMenu() {
    const toggleBtn = document.getElementById('nav-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    if (!toggleBtn || !mobileMenu) return;

    toggleBtn.addEventListener('click', () => {
      const isOpen = !mobileMenu.hidden;
      mobileMenu.hidden = isOpen;
      toggleBtn.setAttribute('aria-expanded', String(!isOpen));
      toggleBtn.setAttribute('aria-label', isOpen ? 'Open navigation menu' : 'Close navigation menu');
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 768 && !mobileMenu.hidden) {
        mobileMenu.hidden = true;
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function initPasswordToggles() {
    document.querySelectorAll('[data-password-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-password-toggle');
        const input = targetId ? document.getElementById(targetId) : null;
        if (!input) return;

        const showing = input.type === 'text';
        input.type = showing ? 'password' : 'text';
        btn.setAttribute('aria-pressed', String(!showing));
        btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');

        const eyeOpen = btn.querySelector('[data-eye="open"]');
        const eyeClosed = btn.querySelector('[data-eye="closed"]');
        if (eyeOpen && eyeClosed) {
          eyeOpen.hidden = !showing;
          eyeClosed.hidden = showing;
        }
      });
    });
  }

  return {
    showToast,
    showAlert,
    clearAlert,
    setButtonLoading,
    openModal,
    closeModal,
    initModalHandlers,
    initMobileMenu,
    initPasswordToggles,
  };
})();
