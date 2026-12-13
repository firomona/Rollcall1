/**
 * Softwood Employee Dashboard & CRUD Operations
 */
window.SoftwoodEmployees = (function () {
  const API = window.SoftwoodAPI;
  const UI = window.SoftwoodUI;
  const Validation = window.SoftwoodValidation;
  const CONFIG = window.SOFTWOOD_CONFIG || { PAGE_SIZE: 25 };

  const state = {
    search: '',
    department: '',
    page: 1,
    totalPages: 1,
    totalCount: 0,
    employees: [],
    loading: false,
    saving: false,
    deleting: false,
    editingId: null,
    deletingEmployee: null,
  };

  let searchTimer = null;

  function els() {
    return {
      statTotal: document.getElementById('stat-total-employees'),
      statDepartments: document.getElementById('stat-total-departments'),
      statRecent: document.getElementById('stat-recently-added'),
      searchInput: document.getElementById('employee-search'),
      departmentFilter: document.getElementById('department-filter'),
      clearFiltersBtn: document.getElementById('clear-filters-btn'),
      addBtn: document.getElementById('add-employee-btn'),
      loadingPanel: document.getElementById('employees-loading'),
      errorPanel: document.getElementById('employees-error'),
      errorMsg: document.getElementById('employees-error-msg'),
      retryBtn: document.getElementById('employees-retry-btn'),
      emptyPanel: document.getElementById('employees-empty'),
      emptyTitle: document.getElementById('employees-empty-title'),
      emptyDesc: document.getElementById('employees-empty-desc'),
      emptyResetBtn: document.getElementById('employees-empty-reset'),
      tableWrapper: document.getElementById('employees-table-wrapper'),
      tableBody: document.getElementById('employees-tbody'),
      paginationBar: document.getElementById('employees-pagination'),
      paginationInfo: document.getElementById('pagination-info'),
      prevPageBtn: document.getElementById('prev-page-btn'),
      nextPageBtn: document.getElementById('next-page-btn'),
      // Add/Edit Modal
      employeeModal: document.getElementById('employee-modal'),
      employeeModalTitle: document.getElementById('employee-modal-title'),
      employeeForm: document.getElementById('employee-form'),
      employeeFormAlert: document.getElementById('employee-form-alert'),
      employeeSubmitBtn: document.getElementById('employee-save-btn'),
      // Delete Modal
      deleteModal: document.getElementById('delete-modal'),
      deleteNameEl: document.getElementById('delete-employee-name'),
      deleteConfirmBtn: document.getElementById('delete-confirm-btn'),
    };
  }

  function showViewState(view) {
    const dom = els();
    if (!dom.loadingPanel) return;
    dom.loadingPanel.hidden = view !== 'loading';
    dom.errorPanel.hidden = view !== 'error';
    dom.emptyPanel.hidden = view !== 'empty';
    dom.tableWrapper.hidden = view !== 'table';
    if (dom.paginationBar) {
      dom.paginationBar.hidden = view !== 'table' || state.totalPages <= 1;
    }
  }

  function animateStatValue(el, targetValue) {
    if (!el) return;
    const target = Math.max(0, Number(targetValue) || 0);
    const reducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const current = parseInt(el.textContent || '0', 10) || 0;

    if (reducedMotion || current === target) {
      el.textContent = String(target);
      return;
    }

    const duration = 360;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(current + (target - current) * eased));
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = String(target);
      }
    }

    requestAnimationFrame(step);
  }

  function renderStats(stats) {
    const dom = els();
    if (!stats) return;
    animateStatValue(dom.statTotal, stats.total_employees ?? 0);
    animateStatValue(dom.statDepartments, stats.total_departments ?? 0);
    animateStatValue(dom.statRecent, stats.recently_added ?? 0);
    const countBadge = document.getElementById('directory-count-badge');
    if (countBadge) {
      const total = Number(stats.total_employees ?? 0);
      countBadge.textContent = total === 1 ? '1 record' : `${total} records`;
    }
  }

  function renderDepartmentOptions(departments) {
    const dom = els();
    if (!dom.departmentFilter) return;
    const current = state.department;

    dom.departmentFilter.innerHTML = '';
    const allOpt = document.createElement('option');
    allOpt.value = '';
    allOpt.textContent = 'All departments';
    dom.departmentFilter.appendChild(allOpt);

    (departments || []).forEach((dept) => {
      const opt = document.createElement('option');
      opt.value = dept;
      opt.textContent = dept;
      dom.departmentFilter.appendChild(opt);
    });

    dom.departmentFilter.value = current;
  }

  function createActionButton(label, iconSvg, className, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.setAttribute('aria-label', label);
    btn.title = label;
    btn.innerHTML = iconSvg;
    btn.addEventListener('click', (e) => onClick(e.currentTarget));
    return btn;
  }

  const EDIT_ICON =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const DELETE_ICON =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>';

  function getInitials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderTable(employees) {
    const dom = els();
    if (!dom.tableBody) return;
    dom.tableBody.innerHTML = '';

    employees.forEach((emp) => {
      const tr = document.createElement('tr');

      const tdName = document.createElement('td');
      tdName.dataset.label = 'Employee';
      const identity = document.createElement('div');
      identity.className = 'employee-identity';
      const avatar = document.createElement('span');
      avatar.className = 'employee-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = getInitials(emp.employee_name);
      const nameSpan = document.createElement('span');
      nameSpan.className = 'cell-primary';
      nameSpan.textContent = emp.employee_name || '';
      identity.append(avatar, nameSpan);
      tdName.appendChild(identity);

      const tdPos = document.createElement('td');
      tdPos.dataset.label = 'Position';
      tdPos.textContent = emp.position || '';

      const tdDept = document.createElement('td');
      tdDept.dataset.label = 'Department';
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = emp.department || '';
      tdDept.appendChild(badge);

      const tdEmail = document.createElement('td');
      tdEmail.dataset.label = 'Email';
      tdEmail.className = 'cell-muted cell-truncate';
      tdEmail.textContent = emp.email || '—';
      if (emp.email) tdEmail.title = emp.email;

      const tdPhone = document.createElement('td');
      tdPhone.dataset.label = 'Phone';
      tdPhone.className = 'cell-muted';
      tdPhone.textContent = emp.phone ? Validation.formatPhilippineMobile(emp.phone) : '—';

      const tdActions = document.createElement('td');
      tdActions.className = 'td-actions';
      const actionsGroup = document.createElement('div');
      actionsGroup.className = 'table-actions';

      actionsGroup.appendChild(
        createActionButton(
          `Edit ${emp.employee_name}`,
          EDIT_ICON,
          'btn btn-secondary btn-icon btn-sm',
          (trigger) => openEditModal(emp, trigger)
        )
      );
      actionsGroup.appendChild(
        createActionButton(
          `Delete ${emp.employee_name}`,
          DELETE_ICON,
          'btn btn-ghost btn-icon btn-sm',
          (trigger) => openDeleteModal(emp, trigger)
        )
      );

      tdActions.appendChild(actionsGroup);

      tr.append(tdName, tdPos, tdDept, tdEmail, tdPhone, tdActions);
      dom.tableBody.appendChild(tr);
    });
  }

  function updatePagination(pagination) {
    const dom = els();
    if (!pagination) return;
    state.page = pagination.page || 1;
    state.totalPages = pagination.total_pages || 1;
    state.totalCount = pagination.total || 0;

    if (dom.paginationInfo) {
      dom.paginationInfo.textContent = `Page ${state.page} of ${state.totalPages} (${state.totalCount} total)`;
    }
    if (dom.prevPageBtn) {
      dom.prevPageBtn.disabled = state.page <= 1;
    }
    if (dom.nextPageBtn) {
      dom.nextPageBtn.disabled = state.page >= state.totalPages;
    }
  }

  function updateFilterControls() {
    const dom = els();
    const hasFilters = Boolean(state.search || state.department);
    if (dom.clearFiltersBtn) {
      dom.clearFiltersBtn.hidden = !hasFilters;
    }
  }

  async function loadEmployees() {
    if (state.loading) return;
    state.loading = true;
    showViewState('loading');
    updateFilterControls();

    const params = new URLSearchParams();
    if (state.search) params.set('search', state.search);
    if (state.department) params.set('department', state.department);
    params.set('page', String(state.page));
    params.set('limit', String(CONFIG.PAGE_SIZE || 25));

    const res = await API.get(`/employees.php?${params.toString()}`);
    state.loading = false;

    if (!res.ok) {
      if (res.status === 401) {
        window.location.href = 'login.html?expired=1';
        return;
      }
      const dom = els();
      if (dom.errorMsg) {
        dom.errorMsg.textContent = res.message || 'Unable to load employee records.';
      }
      showViewState('error');
      return;
    }

    const data = res.data || {};
    state.employees = Array.isArray(data.employees) ? data.employees : [];

    renderStats(data.stats);
    renderDepartmentOptions(data.departments);
    updatePositionSuggestions(state.employees);
    updatePagination(data.pagination);

    if (state.employees.length === 0) {
      const dom = els();
      const hasFilters = Boolean(state.search || state.department);
      if (dom.emptyTitle) {
        dom.emptyTitle.textContent = hasFilters ? 'No matching employees' : 'No employee records yet';
      }
      if (dom.emptyDesc) {
        dom.emptyDesc.textContent = hasFilters
          ? 'Try adjusting your search query or clearing the department filter.'
          : 'Add your first employee to start managing records in Rollcall.';
      }
      if (dom.emptyResetBtn) {
        dom.emptyResetBtn.hidden = !hasFilters;
      }
      showViewState('empty');
      return;
    }

    renderTable(state.employees);
    showViewState('table');
  }

  let positionSuggestions = [
    'Software Developer',
    'Senior Software Developer',
    'System Analyst',
    'Network Administrator',
    'HR Manager',
    'Accountant',
    'Marketing Specialist',
    'Sales Executive',
    'Administrative Assistant',
    'Project Manager',
    'UI/UX Designer',
    'Customer Support Representative',
  ];
  let activePositionIndex = -1;

  function updatePositionSuggestions(employees) {
    const defaults = [
      'Software Developer',
      'Senior Software Developer',
      'System Analyst',
      'Network Administrator',
      'HR Manager',
      'Accountant',
      'Marketing Specialist',
      'Sales Executive',
      'Administrative Assistant',
      'Project Manager',
      'UI/UX Designer',
      'Customer Support Representative',
    ];
    const seen = new Set(defaults.map((p) => p.toLowerCase()));
    const combined = [...defaults];

    (employees || []).forEach((emp) => {
      const pos = String(emp.position || '').trim();
      if (pos && !seen.has(pos.toLowerCase())) {
        seen.add(pos.toLowerCase());
        combined.push(pos);
      }
    });

    positionSuggestions = combined;
  }

  function closePositionDropdown() {
    const input = document.getElementById('emp-position');
    const toggle = document.getElementById('position-toggle-btn');
    const list = document.getElementById('position-dropdown');
    if (list) list.hidden = true;
    if (input) input.setAttribute('aria-expanded', 'false');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
    activePositionIndex = -1;
  }

  function renderPositionDropdown(filterText = '') {
    const input = document.getElementById('emp-position');
    const toggle = document.getElementById('position-toggle-btn');
    const list = document.getElementById('position-dropdown');
    if (!input || !list) return;

    const query = filterText.trim().toLowerCase();
    const matches = query
      ? positionSuggestions.filter((item) => item.toLowerCase().includes(query))
      : positionSuggestions;

    list.innerHTML = '';
    activePositionIndex = -1;

    if (matches.length === 0) {
      closePositionDropdown();
      return;
    }

    matches.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = 'autocomplete-option';
      li.setAttribute('role', 'option');
      li.textContent = item;
      li.addEventListener('mousedown', (e) => {
        e.preventDefault();
        input.value = item;
        closePositionDropdown();
        input.focus();
      });
      li.addEventListener('mouseenter', () => {
        activePositionIndex = idx;
      });
      list.appendChild(li);
    });

    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
  }

  function initPositionAutocomplete() {
    const input = document.getElementById('emp-position');
    const toggle = document.getElementById('position-toggle-btn');
    const list = document.getElementById('position-dropdown');
    if (!input || !toggle || !list) return;

    toggle.addEventListener('click', (e) => {
      e.preventDefault();
      if (list.hidden) {
        renderPositionDropdown('');
        input.focus();
      } else {
        closePositionDropdown();
      }
    });

    input.addEventListener('input', () => {
      renderPositionDropdown(input.value);
    });

    input.addEventListener('keydown', (e) => {
      const options = Array.from(list.querySelectorAll('.autocomplete-option'));
      if (e.key === 'ArrowDown') {
        if (list.hidden) {
          renderPositionDropdown(input.value);
          return;
        }
        if (options.length > 0) {
          e.preventDefault();
          activePositionIndex = (activePositionIndex + 1) % options.length;
          options.forEach((opt, i) => opt.classList.toggle('is-active', i === activePositionIndex));
          options[activePositionIndex].scrollIntoView({ block: 'nearest' });
        }
      } else if (e.key === 'ArrowUp') {
        if (!list.hidden && options.length > 0) {
          e.preventDefault();
          activePositionIndex = activePositionIndex <= 0 ? options.length - 1 : activePositionIndex - 1;
          options.forEach((opt, i) => opt.classList.toggle('is-active', i === activePositionIndex));
          options[activePositionIndex].scrollIntoView({ block: 'nearest' });
        }
      } else if (e.key === 'Enter' && !list.hidden && activePositionIndex >= 0 && options[activePositionIndex]) {
        e.preventDefault();
        input.value = options[activePositionIndex].textContent || '';
        closePositionDropdown();
      } else if (e.key === 'Escape' && !list.hidden) {
        e.stopPropagation();
        closePositionDropdown();
      } else if (e.key === 'Tab') {
        closePositionDropdown();
      }
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.autocomplete-wrapper')) {
        closePositionDropdown();
      }
    });
  }

  function initPhoneInput() {
    const input = document.getElementById('emp-phone');
    const group = document.getElementById('emp-phone-group');
    if (!input) return;

    const showPhoneError = (msg) => {
      const form = input.closest('form');
      const errEl = form ? form.querySelector('[data-error-for="phone"]') : null;
      input.classList.add('is-invalid');
      if (group) group.classList.add('is-invalid');
      if (errEl) errEl.textContent = msg;
    };

    const clearPhoneError = () => {
      const form = input.closest('form');
      const errEl = form ? form.querySelector('[data-error-for="phone"]') : null;
      input.classList.remove('is-invalid');
      if (group) group.classList.remove('is-invalid');
      if (errEl) errEl.textContent = '';
    };

    input.addEventListener('input', () => {
      const digitsOnly = input.value.replace(/\D/g, '').slice(0, 10);
      if (input.value !== digitsOnly) {
        input.value = digitsOnly;
      }
      if (!digitsOnly || /^9\d{9}$/.test(digitsOnly)) {
        clearPhoneError();
      }
    });

    input.addEventListener('paste', (e) => {
      const pasted = (e.clipboardData || window.clipboardData)?.getData('text') || '';
      if (!pasted) return;
      e.preventDefault();

      const normalized = Validation.normalizePhilippineMobile(pasted);
      if (typeof normalized === 'string' && normalized.startsWith('+63')) {
        input.value = normalized.slice(3);
        clearPhoneError();
      } else {
        showPhoneError('Please enter a valid Philippine mobile number.');
      }
    });
  }

  function openAddModal(triggerEl) {
    const dom = els();
    state.editingId = null;
    dom.employeeModalTitle.textContent = 'Add Employee';
    dom.employeeSubmitBtn.textContent = 'Save Employee';
    closePositionDropdown();
    dom.employeeForm.reset();
    Validation.clearFormErrors(dom.employeeForm);
    UI.clearAlert(dom.employeeFormAlert);
    UI.openModal(dom.employeeModal, triggerEl);
  }

  function openEditModal(emp, triggerEl) {
    const dom = els();
    state.editingId = emp.id;
    dom.employeeModalTitle.textContent = 'Edit Employee';
    dom.employeeSubmitBtn.textContent = 'Save Changes';
    closePositionDropdown();

    dom.employeeForm.employee_name.value = emp.employee_name || '';
    dom.employeeForm.position.value = emp.position || '';
    dom.employeeForm.department.value = emp.department || '';
    dom.employeeForm.email.value = emp.email || '';
    dom.employeeForm.phone.value = emp.phone ? Validation.extractPhilippineDigits(emp.phone) : '';
    Validation.clearFormErrors(dom.employeeForm);
    UI.clearAlert(dom.employeeFormAlert);
    UI.openModal(dom.employeeModal, triggerEl);
  }

  function openDeleteModal(emp, triggerEl) {
    const dom = els();
    state.deletingEmployee = emp;
    if (dom.deleteNameEl) {
      dom.deleteNameEl.textContent = emp.employee_name || 'this employee';
    }
    UI.openModal(dom.deleteModal, triggerEl);
  }

  async function handleEmployeeSubmit(event) {
    event.preventDefault();
    if (state.saving) return;

    const dom = els();
    const form = dom.employeeForm;
    Validation.clearFormErrors(form);
    UI.clearAlert(dom.employeeFormAlert);

    const payload = {
      employee_name: form.employee_name.value.trim(),
      position: form.position.value.trim(),
      department: form.department.value.trim(),
      email: form.email.value.trim(),
      phone: form.phone.value.trim(),
    };

    const clientErrors = Validation.validateEmployee(payload);
    if (Object.keys(clientErrors).length > 0) {
      Validation.applyFieldErrors(form, clientErrors);
      return;
    }

    state.saving = true;
    UI.setButtonLoading(dom.employeeSubmitBtn, true, 'Saving...');

    const isEdit = state.editingId !== null;
    const res = isEdit
      ? await API.patch('/employee_update.php', { id: state.editingId, ...payload })
      : await API.post('/employees.php', payload);

    state.saving = false;
    UI.setButtonLoading(dom.employeeSubmitBtn, false);

    if (!res.ok) {
      if (res.status === 401) {
        UI.closeModal(dom.employeeModal);
        window.location.href = 'login.html?expired=1';
        return;
      }
      if (res.errors && Object.keys(res.errors).length > 0) {
        Validation.applyFieldErrors(form, res.errors);
      }
      UI.showAlert(dom.employeeFormAlert, res.message || 'Unable to save employee.', 'error');
      return;
    }

    UI.closeModal(dom.employeeModal);
    UI.showToast(
      isEdit ? 'Employee details updated successfully.' : 'Employee added successfully.',
      'success'
    );
    await loadEmployees();
  }

  async function handleDeleteConfirm() {
    if (state.deleting || !state.deletingEmployee) return;

    const dom = els();
    const emp = state.deletingEmployee;
    state.deleting = true;
    UI.setButtonLoading(dom.deleteConfirmBtn, true, 'Deleting...');

    const res = await API.del('/employee_delete.php', { id: emp.id });

    state.deleting = false;
    UI.setButtonLoading(dom.deleteConfirmBtn, false);

    if (!res.ok) {
      if (res.status === 401) {
        UI.closeModal(dom.deleteModal);
        window.location.href = 'login.html?expired=1';
        return;
      }
      UI.closeModal(dom.deleteModal);
      UI.showToast(res.message || 'Unable to delete employee.', 'error');
      return;
    }

    state.deletingEmployee = null;
    UI.closeModal(dom.deleteModal);
    UI.showToast('Employee deleted successfully.', 'success');
    await loadEmployees();
  }

  function resetFilters() {
    const dom = els();
    state.search = '';
    state.department = '';
    state.page = 1;
    if (dom.searchInput) dom.searchInput.value = '';
    if (dom.departmentFilter) dom.departmentFilter.value = '';
    loadEmployees();
  }

  function initDashboard() {
    const dom = els();
    if (!dom.tableBody) return;

    initPositionAutocomplete();
    initPhoneInput();

    if (dom.addBtn) {
      dom.addBtn.addEventListener('click', (e) => openAddModal(e.currentTarget));
    }
    if (dom.employeeForm) {
      dom.employeeForm.addEventListener('submit', handleEmployeeSubmit);
    }
    if (dom.deleteConfirmBtn) {
      dom.deleteConfirmBtn.addEventListener('click', handleDeleteConfirm);
    }
    if (dom.retryBtn) {
      dom.retryBtn.addEventListener('click', () => loadEmployees());
    }
    if (dom.clearFiltersBtn) {
      dom.clearFiltersBtn.addEventListener('click', resetFilters);
    }
    if (dom.emptyResetBtn) {
      dom.emptyResetBtn.addEventListener('click', resetFilters);
    }
    if (dom.searchInput) {
      dom.searchInput.addEventListener('input', (e) => {
        const value = e.target.value.trim();
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          state.search = value;
          state.page = 1;
          loadEmployees();
        }, 280);
      });
    }
    if (dom.departmentFilter) {
      dom.departmentFilter.addEventListener('change', (e) => {
        state.department = e.target.value;
        state.page = 1;
        loadEmployees();
      });
    }
    if (dom.prevPageBtn) {
      dom.prevPageBtn.addEventListener('click', () => {
        if (state.page > 1) {
          state.page -= 1;
          loadEmployees();
        }
      });
    }
    if (dom.nextPageBtn) {
      dom.nextPageBtn.addEventListener('click', () => {
        if (state.page < state.totalPages) {
          state.page += 1;
          loadEmployees();
        }
      });
    }

    loadEmployees();
  }

  return {
    initDashboard,
    loadEmployees,
  };
})();
