/**
 * Softwood Client-Side Validation Helpers
 */
window.SoftwoodValidation = (function () {
  function clearFormErrors(form) {
    if (!form) return;
    form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
    form.querySelectorAll('[data-error-for]').forEach((el) => {
      el.textContent = '';
    });
  }

  function applyFieldErrors(form, errors) {
    if (!form || !errors) return;
    let firstInvalid = null;

    Object.entries(errors).forEach(([field, message]) => {
      const input = form.querySelector(`[name="${field}"]`);
      const errorEl = form.querySelector(`[data-error-for="${field}"]`);

      if (input) {
        input.classList.add('is-invalid');
        const phoneGroup = input.closest('.phone-input-group');
        if (phoneGroup) phoneGroup.classList.add('is-invalid');
        if (!firstInvalid) firstInvalid = input;
      }
      if (errorEl) {
        errorEl.textContent = message;
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
    }
  }

  function validateLogin(username, password) {
    const errors = {};
    if (!username.trim()) {
      errors.username = 'Username is required.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    }
    return errors;
  }

  function validateRegister(username, password, confirmPassword) {
    const errors = {};
    const trimmedUser = username.trim();

    if (!trimmedUser) {
      errors.username = 'Username is required.';
    } else if (trimmedUser.length < 3 || trimmedUser.length > 50) {
      errors.username = 'Username must be between 3 and 50 characters.';
    } else if (!/^[a-zA-Z0-9_.-]+$/.test(trimmedUser)) {
      errors.username = 'Username may only contain letters, numbers, underscores, dots, and hyphens.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    } else if (password.length > 128) {
      errors.password = 'Password must be 128 characters or fewer.';
    }

    if (!confirmPassword) {
      errors.confirm_password = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      errors.confirm_password = 'Passwords do not match.';
    }

    return errors;
  }

  function containsDigits(value) {
    return /\p{N}/u.test(String(value || ''));
  }

  function normalizePhilippineMobile(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return null;
    if (!/^[0-9+\-\s().]+$/.test(trimmed)) return false;

    const compact = trimmed.replace(/[\s\-().]+/g, '');
    let match = compact.match(/^(9\d{9})$/);
    if (match) return `+63${match[1]}`;

    match = compact.match(/^0(9\d{9})$/);
    if (match) return `+63${match[1]}`;

    match = compact.match(/^\+63(9\d{9})$/);
    if (match) return `+63${match[1]}`;

    match = compact.match(/^63(9\d{9})$/);
    if (match) return `+63${match[1]}`;

    return false;
  }

  function extractPhilippineDigits(raw) {
    const normalized = normalizePhilippineMobile(raw);
    if (typeof normalized === 'string' && normalized.startsWith('+63')) {
      return normalized.slice(3);
    }
    return raw ? String(raw) : '';
  }

  function formatPhilippineMobile(raw) {
    const normalized = normalizePhilippineMobile(raw);
    if (!normalized) {
      return raw ? String(raw) : '';
    }
    // +639171234567 -> +63 9171234567
    return `+63 ${normalized.slice(3)}`;
  }

  function validateEmployee(data) {
    const errors = {};
    const name = (data.employee_name || '').trim();
    const position = (data.position || '').trim();
    const department = (data.department || '').trim();
    const email = (data.email || '').trim();
    const phone = (data.phone || '').trim();

    if (!name) {
      errors.employee_name = 'Employee name is required.';
    } else if (name.length > 100) {
      errors.employee_name = 'Employee name must be 100 characters or fewer.';
    } else if (containsDigits(name)) {
      errors.employee_name = 'Employee name must not contain numbers.';
    }

    if (!position) {
      errors.position = 'Please enter an employee position.';
    } else if (position.length > 100) {
      errors.position = 'Position must be 100 characters or fewer.';
    } else if (containsDigits(position)) {
      errors.position = 'Position must not contain numbers.';
    }

    if (!department) {
      errors.department = 'Department is required.';
    } else if (department.length > 100) {
      errors.department = 'Department must be 100 characters or fewer.';
    } else if (containsDigits(department)) {
      errors.department = 'Department must not contain numbers.';
    }

    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (email.length > 150 || !emailRegex.test(email)) {
        errors.email = 'Please enter a valid email address.';
      }
    }

    if (phone) {
      const normalizedPhone = normalizePhilippineMobile(phone);
      if (normalizedPhone === false) {
        errors.phone = 'Please enter a valid Philippine mobile number.';
      }
    }

    return errors;
  }

  return {
    clearFormErrors,
    applyFieldErrors,
    validateLogin,
    validateRegister,
    validateEmployee,
    containsDigits,
    normalizePhilippineMobile,
    extractPhilippineDigits,
    formatPhilippineMobile,
  };
})();
