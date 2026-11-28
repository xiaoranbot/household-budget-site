/* Hearth & Ledger — app wiring: hash router, month picker, actions.
   Routes: #/ (dashboard), #/transactions, #/budgets, #/goals, #/insights.
   Every change goes through `update()` (mutate state, save, re-render),
   so the UI, the store and the URL never drift apart. */

let state = loadState();
let currentMonth = '2026-11';
window.__hlFilter = { q: '', category: 'all', type: 'all' };

function route() {
  const hash = location.hash.replace(/^#\/?/, '') || '';
  const name = hash.split('/')[0] || 'dashboard';
  return ['dashboard', 'transactions', 'budgets', 'goals', 'insights'].includes(name) ? name : 'dashboard';
}

function render() {
  const app = document.getElementById('app');
  const name = route();
  let view;
  if (name === 'transactions') view = viewTransactions(state, currentMonth, window.__hlFilter);
  else if (name === 'budgets') view = viewBudgets(state, currentMonth);
  else if (name === 'goals') view = viewGoals(state);
  else if (name === 'insights') view = viewInsights(state, currentMonth);
  else view = viewDashboard(state, currentMonth);
  app.innerHTML = view.html;
  view.mount();
  document.querySelectorAll('.nav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === name);
  });
  const select = document.getElementById('monthSelect');
  if (select && !select.querySelector('option[value="' + currentMonth + '"]')) {
    const opt = document.createElement('option');
    opt.value = currentMonth;
    opt.textContent = monthLabel(currentMonth);
    select.appendChild(opt);
  }
  if (select) select.value = currentMonth;
}

function update(fn) {
  fn(state);
  saveState(state);
  render();
}

function validAmount(raw) {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 && n < 10000000 ? Math.round(n * 100) / 100 : null;
}

function validDate(raw) {
  return /^\d{4}-\d{2}-\d{2}$/.test(raw || '') ? raw : null;
}

function openTxModal(existing) {
  openModal(existing ? 'Edit transaction' : 'Add transaction', txFormFields(existing), existing ? 'Save changes' : 'Add transaction', (d) => {
    const amount = validAmount(d.amount);
    if (amount === null) return 'Enter an amount above $0.';
    const date = validDate(d.date);
    if (!date) return 'Pick a valid date.';
    if (!d.description.trim()) return 'Give the transaction a short description.';
    const cat = EXPENSE_CATEGORIES.concat(INCOME_CATEGORIES).some((c) => c.id === d.category)
      ? d.category : 'other-income';
    update((s) => {
      if (existing) {
        const t = s.transactions.find((x) => x.id === existing.id);
        if (t) Object.assign(t, { description: d.description.trim(), amount, date, type: d.type, category: cat });
      } else {
        s.transactions.push({ id: nextId(s), description: d.description.trim(), amount, date, type: d.type, category: cat });
      }
    });
    currentMonth = monthOf(date);
    closeModal();
    return null;
  });
}

function openBudgetModal(categoryId) {
  const label = categoryLabel(categoryId);
  const current = state.budgets[categoryId] || 0;
  openModal('Edit budget — ' + label,
    '<div class="form-row"><label>Monthly limit ($)</label><input name="limit" type="number" min="0" step="1" required value="' + current + '"></div>'
    + '<p class="form-error" style="display:none"></p>',
    'Save limit', (d) => {
      const n = Number(d.limit);
      if (!Number.isFinite(n) || n < 0 || n > 100000) return 'Enter a limit between $0 and $100,000.';
      update((s) => { s.budgets[categoryId] = Math.round(n); });
      closeModal();
      return null;
    });
}

function openFundsModal(goal) {
  openModal('Add funds — ' + goal.name,
    '<div class="form-row"><label>Amount ($)</label><input name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00"></div>'
    + '<p style="font-size:13px;color:#6f7a72;margin:0">Adds to the goal and records a saving transaction dated today.</p>',
    'Add funds', (d) => {
      const amount = validAmount(d.amount);
      if (amount === null) return 'Enter an amount above $0.';
      const today = new Date().toISOString().slice(0, 10);
      update((s) => {
        const g = s.goals.find((x) => x.id === goal.id);
        if (g) g.saved = Math.round((g.saved + amount) * 100) / 100;
        s.transactions.push({ id: nextId(s), description: 'Transfer to ' + goal.name, category: 'savings', type: 'saving', amount, date: today });
      });
      closeModal();
      return null;
    });
}

function openGoalModal() {
  openModal('New savings goal',
    '<div class="form-row"><label>Goal name</label><input name="name" required maxlength="60" placeholder="e.g. New bikes"></div>'
    + '<div class="form-row two"><div><label>Target ($)</label><input name="target" type="number" min="1" step="1" required placeholder="1000"></div>'
    + '<div><label>Monthly ($)</label><input name="monthly" type="number" min="0" step="1" value="50"></div></div>'
    + '<div class="form-row"><label>Note</label><input name="note" maxlength="120" placeholder="What is this for?"></div>',
    'Create goal', (d) => {
      const target = validAmount(d.target);
      if (target === null) return 'Enter a target above $0.';
      if (!d.name.trim()) return 'Give the goal a name.';
      const monthly = Number(d.monthly);
      update((s) => {
        s.goals.push({
          id: 'g' + Date.now().toString(36),
          name: d.name.trim(), target,
          saved: 0,
          monthly: Number.isFinite(monthly) && monthly >= 0 ? Math.round(monthly) : 0,
          note: d.note.trim(),
        });
      });
      closeModal();
      return null;
    });
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  if (action === 'close-modal') { closeModal(); return; }
  if (action === 'add-tx') { openTxModal(null); return; }
  if (action === 'edit-tx') {
    const t = state.transactions.find((x) => x.id === id);
    if (t) openTxModal(t);
    return;
  }
  if (action === 'delete-tx') {
    if (window.confirm('Delete this transaction?')) {
      update((s) => { s.transactions = s.transactions.filter((x) => x.id !== id); });
    }
    return;
  }
  if (action === 'edit-budget') { openBudgetModal(id); return; }
  if (action === 'add-funds') {
    const g = state.goals.find((x) => x.id === id);
    if (g) openFundsModal(g);
    return;
  }
  if (action === 'add-goal') { openGoalModal(); return; }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

window.addEventListener('hashchange', render);

document.getElementById('monthSelect').addEventListener('change', (e) => {
  currentMonth = e.target.value;
  render();
});

document.getElementById('resetData').addEventListener('click', () => {
  if (window.confirm('Reset to the demo data? Your changes will be lost.')) {
    state = resetState();
    currentMonth = '2026-11';
    window.__hlFilter = { q: '', category: 'all', type: 'all' };
    render();
  }
});

render();
