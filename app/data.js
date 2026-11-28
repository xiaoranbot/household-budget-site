/* Hearth & Ledger — data layer.
   Demo household: the Rivera family. All data lives in localStorage
   (key "hearth-ledger-v1"); first run seeds two months of realistic
   transactions, budgets and savings goals. No network, no tracking. */

const STORE_KEY = 'hearth-ledger-v1';

/* Expense categories: label, color (used by the donut + legend), icon. */
const EXPENSE_CATEGORIES = [
  { id: 'housing', label: 'Housing', color: '#1e4d3b' },
  { id: 'groceries', label: 'Groceries', color: '#3b6ea5' },
  { id: 'dining', label: 'Dining out', color: '#c96f4a' },
  { id: 'transport', label: 'Transport', color: '#d9a441' },
  { id: 'utilities', label: 'Utilities', color: '#6f7a72' },
  { id: 'health', label: 'Health', color: '#7a5ea3' },
  { id: 'entertainment', label: 'Entertainment', color: '#4a9e8f' },
  { id: 'shopping', label: 'Shopping', color: '#b3402e' },
  { id: 'kids', label: 'Kids', color: '#8a6d3b' },
  { id: 'pets', label: 'Pets', color: '#5b7d5a' },
];

const INCOME_CATEGORIES = [
  { id: 'salary', label: 'Salary' },
  { id: 'freelance', label: 'Freelance' },
  { id: 'refund', label: 'Refund' },
  { id: 'other-income', label: 'Other income' },
];

/* Monthly budget limits per expense category (November 2026). */
const DEFAULT_BUDGETS = {
  housing: 1850,
  groceries: 720,
  dining: 260,
  transport: 310,
  utilities: 240,
  health: 180,
  entertainment: 150,
  shopping: 200,
  kids: 220,
  pets: 90,
};

/* Savings goals. `saved` is the amount already put aside. */
const DEFAULT_GOALS = [
  { id: 'g1', name: 'Emergency fund', target: 12000, saved: 8450, monthly: 400, note: 'Six months of essentials, kept in a high-yield account.' },
  { id: 'g2', name: 'New sofa', target: 1400, saved: 920, monthly: 120, note: 'The old one has survived two kids and one dog.' },
  { id: 'g3', name: 'Summer trip to Maine', target: 2600, saved: 1150, monthly: 200, note: 'Cabin by the lake, first week of July.' },
];

/* Seed transactions: [date, description, category, type, amount].
   type: 'expense' | 'income' | 'saving' (a transfer into a goal). */
const SEED_ROWS = [
  // ---- October 2026 ----
  ['2026-10-01', 'Rivera rent — Maple St.', 'housing', 'expense', 1850.00],
  ['2026-10-01', 'Payroll — Ana Rivera', 'salary', 'income', 3850.00],
  ['2026-10-02', 'Whole Foods Market', 'groceries', 'expense', 132.48],
  ['2026-10-03', 'City electric bill', 'utilities', 'expense', 96.20],
  ['2026-10-03', 'Shell gas', 'transport', 'expense', 41.75],
  ['2026-10-04', 'Saturday brunch — The Corner Cafe', 'dining', 'expense', 38.60],
  ['2026-10-05', 'Trader Joe\u2019s', 'groceries', 'expense', 87.15],
  ['2026-10-06', 'Kids swimming lessons', 'kids', 'expense', 65.00],
  ['2026-10-07', 'Netflix', 'entertainment', 'expense', 15.49],
  ['2026-10-08', 'CVS pharmacy', 'health', 'expense', 24.90],
  ['2026-10-09', 'Payroll — Marco Rivera', 'salary', 'income', 3120.00],
  ['2026-10-10', 'Whole Foods Market', 'groceries', 'expense', 118.32],
  ['2026-10-11', 'Petco — dog food & treats', 'pets', 'expense', 54.20],
  ['2026-10-12', 'Water & sewer bill', 'utilities', 'expense', 58.40],
  ['2026-10-13', 'Freelance — logo refresh', 'freelance', 'income', 420.00],
  ['2026-10-14', 'Target — kids shoes', 'shopping', 'expense', 76.45],
  ['2026-10-15', 'Payroll — Ana Rivera', 'salary', 'income', 3850.00],
  ['2026-10-15', 'Emergency fund transfer', 'savings', 'saving', 400.00],
  ['2026-10-16', 'Trader Joe\u2019s', 'groceries', 'expense', 94.60],
  ['2026-10-17', 'Pizza night — Domino\u2019s', 'dining', 'expense', 27.80],
  ['2026-10-18', 'Uber — airport run', 'transport', 'expense', 32.15],
  ['2026-10-19', 'Internet bill', 'utilities', 'expense', 79.99],
  ['2026-10-20', 'Dentist copay — Leo', 'health', 'expense', 45.00],
  ['2026-10-21', 'Whole Foods Market', 'groceries', 'expense', 141.05],
  ['2026-10-22', 'AMC movie night', 'entertainment', 'expense', 34.00],
  ['2026-10-23', 'Shell gas', 'transport', 'expense', 38.90],
  ['2026-10-24', 'Amazon — kitchen towels', 'shopping', 'expense', 29.99],
  ['2026-10-25', 'School fundraiser', 'kids', 'expense', 40.00],
  ['2026-10-26', 'Trader Joe\u2019s', 'groceries', 'expense', 76.80],
  ['2026-10-27', 'Sofa fund transfer', 'savings', 'saving', 120.00],
  ['2026-10-28', 'Payroll — Marco Rivera', 'salary', 'income', 3120.00],
  ['2026-10-29', 'Whole Foods Market', 'groceries', 'expense', 109.55],
  ['2026-10-30', 'Halloween costumes', 'kids', 'expense', 58.30],
  ['2026-10-31', 'Maine trip fund transfer', 'savings', 'saving', 200.00],
  // ---- November 2026 ----
  ['2026-11-01', 'Rivera rent — Maple St.', 'housing', 'expense', 1850.00],
  ['2026-11-01', 'Payroll — Ana Rivera', 'salary', 'income', 3850.00],
  ['2026-11-02', 'Whole Foods Market', 'groceries', 'expense', 128.40],
  ['2026-11-03', 'City electric bill', 'utilities', 'expense', 88.75],
  ['2026-11-03', 'Shell gas', 'transport', 'expense', 44.10],
  ['2026-11-04', 'Vet checkup — Biscuit', 'pets', 'expense', 72.00],
  ['2026-11-05', 'Trader Joe\u2019s', 'groceries', 'expense', 91.25],
  ['2026-11-06', 'Kids swimming lessons', 'kids', 'expense', 65.00],
  ['2026-11-07', 'Netflix', 'entertainment', 'expense', 15.49],
  ['2026-11-08', 'Sunday dim sum', 'dining', 'expense', 46.20],
  ['2026-11-09', 'Payroll — Marco Rivera', 'salary', 'income', 3120.00],
  ['2026-11-10', 'Whole Foods Market', 'groceries', 'expense', 134.90],
  ['2026-11-11', 'Water & sewer bill', 'utilities', 'expense', 61.30],
  ['2026-11-12', 'Freelance — menu design', 'freelance', 'income', 380.00],
  ['2026-11-13', 'Target — winter jackets', 'shopping', 'expense', 118.60],
  ['2026-11-14', 'Payroll — Ana Rivera', 'salary', 'income', 3850.00],
  ['2026-11-15', 'Emergency fund transfer', 'savings', 'saving', 400.00],
  ['2026-11-16', 'Trader Joe\u2019s', 'groceries', 'expense', 88.45],
  ['2026-11-17', 'Taco Tuesday', 'dining', 'expense', 24.50],
  ['2026-11-18', 'Uber — downtown', 'transport', 'expense', 28.40],
  ['2026-11-19', 'Internet bill', 'utilities', 'expense', 79.99],
  ['2026-11-20', 'CVS pharmacy', 'health', 'expense', 31.75],
  ['2026-11-21', 'Whole Foods Market', 'groceries', 'expense', 122.15],
  ['2026-11-22', 'AMC movie night', 'entertainment', 'expense', 34.00],
  ['2026-11-23', 'Shell gas', 'transport', 'expense', 39.60],
  ['2026-11-24', 'Amazon — board games', 'shopping', 'expense', 42.99],
  ['2026-11-25', 'School book fair', 'kids', 'expense', 35.00],
  ['2026-11-26', 'Thanksgiving groceries', 'groceries', 'expense', 96.70],
  ['2026-11-27', 'Sofa fund transfer', 'savings', 'saving', 120.00],
  ['2026-11-28', 'Maine trip fund transfer', 'savings', 'saving', 200.00],
];

function seedState() {
  return {
    version: 1,
    budgets: { ...DEFAULT_BUDGETS },
    goals: DEFAULT_GOALS.map((g) => ({ ...g })),
    transactions: SEED_ROWS.map(([date, description, category, type, amount], i) => ({
      id: 't' + (i + 1),
      date, description, category, type, amount,
    })),
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.transactions)) return seedState();
    return parsed;
  } catch (e) {
    return seedState();
  }
}

function saveState(state) {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

function resetState() {
  localStorage.removeItem(STORE_KEY);
  return seedState();
}

/* ---------- helpers ---------- */

const fmtMoney = (n) => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
const monthOf = (iso) => iso.slice(0, 7);
const monthLabel = (key) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

function categoryLabel(id) {
  if (id === 'savings') return 'Savings';
  const all = EXPENSE_CATEGORIES.concat(INCOME_CATEGORIES);
  const found = all.find((c) => c.id === id);
  return found ? found.label : id;
}

function categoryColor(id) {
  const found = EXPENSE_CATEGORIES.find((c) => c.id === id);
  return found ? found.color : '#6f7a72';
}

function txnsForMonth(state, month) {
  return state.transactions.filter((t) => monthOf(t.date) === month);
}

function totalsForMonth(state, month) {
  const rows = txnsForMonth(state, month);
  let income = 0, spending = 0, saving = 0;
  for (const t of rows) {
    if (t.type === 'income') income += t.amount;
    else if (t.type === 'expense') spending += t.amount;
    else if (t.type === 'saving') saving += t.amount;
  }
  return { income, spending, saving, left: income - spending - saving };
}

function spendByCategory(state, month) {
  const out = {};
  for (const t of txnsForMonth(state, month)) {
    if (t.type !== 'expense') continue;
    out[t.category] = (out[t.category] || 0) + t.amount;
  }
  return EXPENSE_CATEGORIES
    .map((c) => ({ id: c.id, label: c.label, color: c.color, amount: out[c.id] || 0 }))
    .filter((c) => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);
}

function budgetStatus(state, month) {
  const spent = spendByCategory(state, month);
  const map = Object.fromEntries(spent.map((s) => [s.id, s.amount]));
  return EXPENSE_CATEGORIES.map((c) => {
    const limit = state.budgets[c.id] || 0;
    const used = map[c.id] || 0;
    const pct = limit > 0 ? used / limit : 0;
    return {
      id: c.id, label: c.label, color: c.color, limit, used, pct,
      left: limit - used,
      state: pct > 1 ? 'over' : pct >= 0.8 ? 'near' : 'ok',
    };
  }).sort((a, b) => b.pct - a.pct);
}

function goalProgress(goal) {
  return Math.min(1, goal.saved / goal.target);
}

function monthsAvailable(state) {
  const keys = [...new Set(state.transactions.map((t) => monthOf(t.date)))].sort().reverse();
  return keys;
}

function nextId(state) {
  const nums = state.transactions.map((t) => parseInt(String(t.id).slice(1), 10) || 0);
  return 't' + (Math.max(0, ...nums) + 1);
}
