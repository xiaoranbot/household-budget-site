/* Hearth & Ledger — views. Each view renders into #app from the shared
   state; all clicks are handled by delegation on #app, so a re-render
   never loses its handlers. Money is always shown with fmtMoney. */

function esc(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function budgetBarRow(b) {
  const pct = Math.min(100, Math.round(b.pct * 100));
  const tag = b.state === 'over' ? '<span class="tag over">Over</span>'
    : b.state === 'near' ? '<span class="tag soon">Near limit</span>'
    : '<span class="tag ok">On track</span>';
  const fillClass = b.state === 'over' ? 'bar-fill over' : b.state === 'near' ? 'bar-fill near' : 'bar-fill';
  const sub = b.state === 'over'
    ? fmtMoney(-b.left) + ' over budget'
    : b.left === 0
      ? 'right at the limit'
      : fmtMoney(b.left) + ' left of ' + fmtMoney(b.limit);
  return '<div class="bar-row">'
    + '<div class="bar-top"><span><b>' + esc(b.label) + '</b> ' + tag + '</span>'
    + '<span>' + fmtMoney(b.used) + ' / ' + fmtMoney(b.limit) + '</span></div>'
    + '<div class="bar-track"><div class="' + fillClass + '" style="width:' + pct + '%"></div></div>'
    + '<div class="bar-sub">' + sub + ' <button class="linklike" type="button" data-action="edit-budget" data-id="' + b.id + '">Edit limit</button></div>'
    + '</div>';
}

function txRow(t) {
  const amtClass = t.type === 'income' ? 'amt inc' : t.type === 'saving' ? 'amt' : 'amt exp';
  const sign = t.type === 'income' ? '+' : '−';
  const pill = t.type === 'income' ? 'pill inc' : t.type === 'saving' ? 'pill sav' : 'pill';
  const kind = t.type === 'income' ? 'Income' : t.type === 'saving' ? 'Saving' : 'Expense';
  return '<tr>'
    + '<td>' + esc(fmtDate(t.date)) + '</td>'
    + '<td>' + esc(t.description) + '</td>'
    + '<td class="hide-m"><span class="' + pill + '">' + esc(categoryLabel(t.category)) + '</span></td>'
    + '<td class="hide-m">' + kind + '</td>'
    + '<td class="' + amtClass + '">' + sign + fmtMoney(t.amount) + '</td>'
    + '<td class="row-actions">'
    + '<button class="icon-btn" type="button" title="Edit" data-action="edit-tx" data-id="' + t.id + '">✎</button>'
    + '<button class="icon-btn danger" type="button" title="Delete" data-action="delete-tx" data-id="' + t.id + '">✕</button>'
    + '</td></tr>';
}

/* ---------------- Dashboard ---------------- */

function viewDashboard(state, month) {
  const totals = totalsForMonth(state, month);
  const byCat = spendByCategory(state, month);
  const budgets = budgetStatus(state, month).slice(0, 4);
  const recent = txnsForMonth(state, month)
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, 6);
  const top = byCat[0];
  const html = '<div class="page-head"><div><h1>Good evening, Rivera family</h1>'
    + '<p class="sub">' + esc(monthLabel(month)) + ' · ' + (top ? 'biggest slice is ' + esc(top.label) + ' at ' + fmtMoney(top.amount) : 'no spending yet this month') + '</p></div>'
    + '<div class="actions"><button class="btn btn-primary" type="button" data-action="add-tx">+ Add transaction</button></div></div>'
    + '<div class="stats">'
    + '<div class="stat"><div class="stat-label">Income</div><div class="stat-value green">' + fmtMoney(totals.income) + '</div><div class="stat-note">paychecks &amp; freelance</div></div>'
    + '<div class="stat"><div class="stat-label">Spending</div><div class="stat-value terra">' + fmtMoney(totals.spending) + '</div><div class="stat-note">of ' + fmtMoney(Object.values(state.budgets).reduce((a, b) => a + b, 0)) + ' budgeted</div></div>'
    + '<div class="stat"><div class="stat-label">Saved</div><div class="stat-value">' + fmtMoney(totals.saving) + '</div><div class="stat-note">moved to goals</div></div>'
    + '<div class="stat"><div class="stat-label">Left to spend</div><div class="stat-value ' + (totals.left < 0 ? 'terra' : 'gold') + '">' + fmtMoney(totals.left) + '</div><div class="stat-note">' + (totals.left < 0 ? 'over plan — take a look' : 'still in the green') + '</div></div>'
    + '</div>'
    + '<div class="grid-2">'
    + '<section class="card"><div class="card-head"><h2>Where the money went</h2><a class="more" href="#/transactions">All transactions →</a></div>'
    + '<div class="donut-wrap"><canvas id="donut" width="190" height="190"></canvas>'
    + '<ul class="legend">' + byCat.slice(0, 6).map((c) => {
      const pct = totals.spending > 0 ? Math.round((c.amount / totals.spending) * 100) : 0;
      return '<li><span class="swatch" style="background:' + c.color + '"></span>' + esc(c.label)
        + '<span class="lg-amt">' + fmtMoney(c.amount) + '</span><span class="lg-pct">' + pct + '%</span></li>';
    }).join('') + '</ul></div></section>'
    + '<section class="card"><div class="card-head"><h2>Budgets to watch</h2><a class="more" href="#/budgets">All budgets →</a></div>'
    + budgets.map(budgetBarRow).join('') + '</section>'
    + '</div>'
    + '<section class="card"><div class="card-head"><h2>Recent transactions</h2><a class="more" href="#/transactions">See all →</a></div>'
    + (recent.length
      ? '<table class="tx-table"><thead><tr><th>Date</th><th>Description</th><th class="hide-m">Category</th><th class="hide-m">Kind</th><th style="text-align:right">Amount</th><th></th></tr></thead><tbody>'
        + recent.map(txRow).join('') + '</tbody></table>'
      : '<p class="empty">No transactions this month yet.</p>')
    + '</section>';
  return {
    html,
    mount() {
      const canvas = document.getElementById('donut');
      if (canvas) drawDonut(canvas, byCat, { centerLabel: fmtMoney(totals.spending), centerSub: 'spent' });
    },
  };
}

/* ---------------- Transactions ---------------- */

function viewTransactions(state, month, filter) {
  const f = Object.assign({ q: '', category: 'all', type: 'all' }, filter || {});
  let rows = txnsForMonth(state, month).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  if (f.q) {
    const q = f.q.toLowerCase();
    rows = rows.filter((t) => t.description.toLowerCase().includes(q) || categoryLabel(t.category).toLowerCase().includes(q));
  }
  if (f.category !== 'all') rows = rows.filter((t) => t.category === f.category);
  if (f.type !== 'all') rows = rows.filter((t) => t.type === f.type);
  const totals = rows.reduce((acc, t) => {
    if (t.type === 'income') acc.income += t.amount;
    else if (t.type === 'expense') acc.spending += t.amount;
    else acc.saving += t.amount;
    return acc;
  }, { income: 0, spending: 0, saving: 0 });
  const catOptions = '<option value="all">All categories</option>'
    + EXPENSE_CATEGORIES.concat(INCOME_CATEGORIES).map((c) => '<option value="' + c.id + '"' + (f.category === c.id ? ' selected' : '') + '>' + esc(c.label) + '</option>').join('');
  const html = '<div class="page-head"><div><h1>Transactions</h1>'
    + '<p class="sub">' + esc(monthLabel(month)) + ' · ' + rows.length + ' shown</p></div>'
    + '<div class="actions"><button class="btn btn-primary" type="button" data-action="add-tx">+ Add transaction</button></div></div>'
    + '<div class="filters"><input type="search" id="txSearch" placeholder="Search description or category…" value="' + esc(f.q) + '">'
    + '<select id="txCategory">' + catOptions + '</select>'
    + '<select id="txType"><option value="all"' + (f.type === 'all' ? ' selected' : '') + '>All kinds</option>'
    + '<option value="expense"' + (f.type === 'expense' ? ' selected' : '') + '>Expenses</option>'
    + '<option value="income"' + (f.type === 'income' ? ' selected' : '') + '>Income</option>'
    + '<option value="saving"' + (f.type === 'saving' ? ' selected' : '') + '>Savings</option></select></div>'
    + '<section class="card">'
    + (rows.length
      ? '<table class="tx-table"><thead><tr><th>Date</th><th>Description</th><th class="hide-m">Category</th><th class="hide-m">Kind</th><th style="text-align:right">Amount</th><th></th></tr></thead><tbody>'
        + rows.map(txRow).join('') + '</tbody></table>'
        + '<div class="totals"><span>Income <b class="good">' + fmtMoney(totals.income) + '</b></span>'
        + '<span>Spending <b class="bad">' + fmtMoney(totals.spending) + '</b></span>'
        + '<span>Saved <b>' + fmtMoney(totals.saving) + '</b></span></div>'
      : '<p class="empty">Nothing matches those filters. Try clearing the search.</p>')
    + '</section>';
  return {
    html,
    mount() {
      const search = document.getElementById('txSearch');
      const cat = document.getElementById('txCategory');
      const type = document.getElementById('txType');
      const apply = () => {
        window.__hlFilter = { q: search.value, category: cat.value, type: type.value };
        render();
      };
      search.addEventListener('input', apply);
      cat.addEventListener('change', apply);
      type.addEventListener('change', apply);
    },
  };
}

/* ---------------- Budgets ---------------- */

function viewBudgets(state, month) {
  const rows = budgetStatus(state, month);
  const totalLimit = rows.reduce((s, r) => s + r.limit, 0);
  const totalUsed = rows.reduce((s, r) => s + r.used, 0);
  const over = rows.filter((r) => r.state === 'over');
  const html = '<div class="page-head"><div><h1>Budgets</h1>'
    + '<p class="sub">' + esc(monthLabel(month)) + ' · ' + fmtMoney(totalUsed) + ' of ' + fmtMoney(totalLimit) + ' spent'
    + (over.length ? ' · <span class="bad">' + over.length + ' over budget</span>' : ' · all within budget') + '</p></div></div>'
    + '<section class="card"><div class="card-head"><h2>Monthly limits</h2><span class="more">tap “Edit limit” to adjust</span></div>'
    + rows.map(budgetBarRow).join('') + '</section>';
  return { html, mount() {} };
}

/* ---------------- Goals ---------------- */

function viewGoals(state) {
  const cards = state.goals.map((g) => {
    const pct = Math.round(goalProgress(g) * 100);
    const remaining = Math.max(0, g.target - g.saved);
    return '<section class="card goal-card"><div class="goal-top"><span class="goal-name">' + esc(g.name) + '</span>'
      + '<span class="goal-amt"><b>' + fmtMoney(g.saved) + '</b> of ' + fmtMoney(g.target) + '</span></div>'
      + '<div class="bar-track"><div class="bar-fill' + (pct >= 100 ? ' over' : '') + '" style="width:' + pct + '%"></div></div>'
      + '<div class="bar-sub">' + pct + '% there · ' + fmtMoney(remaining) + ' to go · ' + fmtMoney(g.monthly) + '/month</div>'
      + '<p class="goal-note">' + esc(g.note) + '</p>'
      + '<div class="goal-actions"><button class="btn" type="button" data-action="add-funds" data-id="' + g.id + '">Add funds</button></div>'
      + '</section>';
  }).join('');
  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);
  const html = '<div class="page-head"><div><h1>Savings goals</h1>'
    + '<p class="sub">' + fmtMoney(totalSaved) + ' saved toward ' + fmtMoney(totalTarget) + ' of goals</p></div>'
    + '<div class="actions"><button class="btn btn-primary" type="button" data-action="add-goal">+ New goal</button></div></div>'
    + '<div class="grid-3">' + cards + '</div>';
  return { html, mount() {} };
}

/* ---------------- Insights ---------------- */

function viewInsights(state, month) {
  const months = monthsAvailable(state);
  const prev = months.find((m) => m < month);
  const cur = totalsForMonth(state, month);
  const old = prev ? totalsForMonth(state, prev) : null;
  const byCat = spendByCategory(state, month);
  const oldByCat = prev ? spendByCategory(state, prev) : [];
  const oldMap = Object.fromEntries(oldByCat.map((c) => [c.id, c.amount]));
  const daily = cur.spending / 28;
  const biggest = txnsForMonth(state, month)
    .filter((t) => t.type === 'expense')
    .sort((a, b) => b.amount - a.amount)[0];
  const savingRate = cur.income > 0 ? Math.round(((cur.saving) / cur.income) * 100) : 0;
  const notes = [];
  if (old) {
    const diff = cur.spending - old.spending;
    notes.push(diff > 0
      ? 'Spending is up ' + fmtMoney(diff) + ' (' + Math.round((diff / Math.max(1, old.spending)) * 100) + '%) vs ' + monthLabel(prev) + ' — mostly ' + (byCat[0] ? byCat[0].label.toLowerCase() : 'everyday costs') + '.'
      : 'Spending is down ' + fmtMoney(-diff) + ' vs ' + monthLabel(prev) + '. Nice work.');
    const up = byCat.filter((c) => (oldMap[c.id] || 0) > 0 && c.amount > oldMap[c.id] * 1.2).slice(0, 2);
    if (up.length) notes.push(up.map((c) => c.label + ' jumped from ' + fmtMoney(oldMap[c.id]) + ' to ' + fmtMoney(c.amount)).join('; ') + '.');
  }
  if (biggest) notes.push('Biggest single expense: ' + biggest.description + ' at ' + fmtMoney(biggest.amount) + ' on ' + fmtDate(biggest.date) + '.');
  notes.push(savingRate >= 10
    ? 'You moved ' + savingRate + '% of income into goals — above the 10% rule of thumb.'
    : 'You moved ' + savingRate + '% of income into goals. A little more each month adds up fast.');
  const cmpBars = old ? [
    { label: monthLabel(prev).split(' ')[0].slice(0, 3), value: Math.round(old.spending), color: '#d9a441' },
    { label: monthLabel(month).split(' ')[0].slice(0, 3), value: Math.round(cur.spending), color: '#1e4d3b' },
  ] : [];
  const html = '<div class="page-head"><div><h1>Insights</h1>'
    + '<p class="sub">' + esc(monthLabel(month)) + (prev ? ' vs ' + esc(monthLabel(prev)) : '') + '</p></div></div>'
    + '<div class="grid-3">'
    + '<div class="card"><div class="insight-label">Savings rate</div><div class="insight-num">' + savingRate + '%</div><div class="insight-note">of income moved to goals</div></div>'
    + '<div class="card"><div class="insight-label">Average day</div><div class="insight-num">' + fmtMoney(daily) + '</div><div class="insight-note">spent per day this month</div></div>'
    + '<div class="card"><div class="insight-label">Top category</div><div class="insight-num" style="font-size:22px">' + (byCat[0] ? esc(byCat[0].label) : '—') + '</div><div class="insight-note">' + (byCat[0] ? fmtMoney(byCat[0].amount) + ' this month' : 'no spending yet') + '</div></div>'
    + '</div>'
    + '<div class="grid-2">'
    + (old
      ? '<section class="card"><div class="card-head"><h2>Spending, month to month</h2></div><canvas id="cmpChart" width="520" height="220"></canvas></section>'
      : '<section class="card"><div class="card-head"><h2>Spending, month to month</h2></div><p class="empty">Add another month of data to compare.</p></section>')
    + '<section class="card"><div class="card-head"><h2>What stands out</h2></div>'
    + notes.map((n) => '<p style="margin:0 0 10px">• ' + esc(n) + '</p>').join('')
    + '</section></div>';
  return {
    html,
    mount() {
      const canvas = document.getElementById('cmpChart');
      if (canvas && cmpBars.length) drawBars(canvas, cmpBars, { format: (v) => '$' + v.toLocaleString('en-US') });
    },
  };
}

/* ---------------- Modal ---------------- */

function openModal(title, bodyHtml, submitLabel, onSubmit) {
  const root = document.getElementById('modalRoot');
  root.innerHTML = '<div class="modal-backdrop" data-close="1"><div class="modal" role="dialog" aria-label="' + esc(title) + '">'
    + '<h2>' + esc(title) + '</h2>'
    + '<form id="modalForm">' + bodyHtml
    + '<p class="form-error" id="formError"></p>'
    + '<div class="modal-actions"><button class="btn" type="button" data-action="close-modal">Cancel</button>'
    + '<button class="btn btn-primary" type="submit">' + esc(submitLabel) + '</button></div>'
    + '</form></div></div>';
  root.querySelector('.modal-backdrop').addEventListener('click', (e) => {
    if (e.target.dataset.close) closeModal();
  });
  root.querySelector('#modalForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const err = document.getElementById('formError');
    const data = Object.fromEntries(new FormData(e.target).entries());
    const problem = onSubmit(data);
    if (problem) err.textContent = problem;
  });
  const first = root.querySelector('input, select, textarea');
  if (first) first.focus();
}

function closeModal() {
  document.getElementById('modalRoot').innerHTML = '';
}

function txFormFields(t) {
  const typeOptions = ['expense', 'income', 'saving'].map((k) => '<option value="' + k + '"' + (t && t.type === k ? ' selected' : '') + '>' + (k === 'expense' ? 'Expense' : k === 'income' ? 'Income' : 'Saving') + '</option>').join('');
  const catOptions = EXPENSE_CATEGORIES.concat(INCOME_CATEGORIES).map((c) => '<option value="' + c.id + '"' + (t && t.category === c.id ? ' selected' : '') + '>' + esc(c.label) + '</option>').join('');
  return '<div class="form-row"><label>Description</label><input name="description" required maxlength="80" value="' + esc(t ? t.description : '') + '" placeholder="e.g. Whole Foods Market"></div>'
    + '<div class="form-row two"><div><label>Amount ($)</label><input name="amount" type="number" min="0.01" step="0.01" required value="' + (t ? t.amount : '') + '" placeholder="0.00"></div>'
    + '<div><label>Date</label><input name="date" type="date" required value="' + (t ? t.date : new Date().toISOString().slice(0, 10)) + '"></div></div>'
    + '<div class="form-row two"><div><label>Kind</label><select name="type">' + typeOptions + '</select></div>'
    + '<div><label>Category</label><select name="category">' + catOptions + '</select></div></div>';
}
