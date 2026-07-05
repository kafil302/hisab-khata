/* ==========================================================================
   হিসাবখাতা — মূল অ্যাপ্লিকেশন লজিক
   সম্পূর্ণ vanilla JS, localStorage-ভিত্তিক অফলাইন-ফার্স্ট স্টোরেজ
   ========================================================================== */

const STORAGE_KEY = "hisabKhataData_v1";
const SETTINGS_KEY = "hisabKhataSettings_v1";

const DEFAULT_DATA = {
  incomes: [],
  expenses: [],
  loans: [],
  categories: {
    income: ["বেতন", "ব্যবসা", "টিউশন", "ফ্রিল্যান্স", "উপহার", "অন্যান্য"],
    expense: ["খাদ্য", "বাসাভাড়া", "যাতায়াত", "চিকিৎসা", "শিক্ষা", "বিল/ইউটিলিটি", "কেনাকাটা", "বিনোদন", "অন্যান্য"]
  }
};

const DEFAULT_SETTINGS = {
  github: { owner: "", repo: "", path: "data/backup.json", token: "" },
  pinHash: null,
  googleClientId: "",
  googleProfile: null
};

let DATA = loadData();
let SETTINGS = loadSettings();
let UI = {
  reportMonth: currentMonthKey(),
  activeView: "home"
};

/* ---------------------------------------------------------------------- */
/* স্টোরেজ হেল্পার                                                        */
/* ---------------------------------------------------------------------- */
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw);
    return {
      incomes: parsed.incomes || [],
      expenses: parsed.expenses || [],
      loans: parsed.loans || [],
      categories: {
        income: parsed.categories?.income?.length ? parsed.categories.income : DEFAULT_DATA.categories.income,
        expense: parsed.categories?.expense?.length ? parsed.categories.expense : DEFAULT_DATA.categories.expense
      }
    };
  } catch (e) {
    console.error("ডাটা লোড করতে সমস্যা:", e);
    return structuredClone(DEFAULT_DATA);
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DATA));
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return structuredClone(DEFAULT_SETTINGS);
    return { ...structuredClone(DEFAULT_SETTINGS), ...JSON.parse(raw) };
  } catch (e) {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(SETTINGS));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ---------------------------------------------------------------------- */
/* ফরম্যাটিং হেল্পার                                                       */
/* ---------------------------------------------------------------------- */
function formatBDT(amount) {
  const n = Number(amount) || 0;
  try {
    return "৳ " + n.toLocaleString("bn-BD", { maximumFractionDigits: 2 });
  } catch (e) {
    return "৳ " + n.toFixed(2);
  }
}

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBnDigits(str) {
  return String(str).replace(/[0-9]/g, (d) => BN_DIGITS[+d]);
}

const BN_MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function monthKeyOf(dateStr) {
  return dateStr.slice(0, 7);
}

function monthLabel(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  return `${BN_MONTHS[m - 1]} ${toBnDigits(y)}`;
}

function dayLabel(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return { d: toBnDigits(d.getDate()), m: BN_MONTHS[d.getMonth()].slice(0, 3) };
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/* ---------------------------------------------------------------------- */
/* টোস্ট নোটিফিকেশন                                                        */
/* ---------------------------------------------------------------------- */
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.remove("show"), 2200);
}

/* ---------------------------------------------------------------------- */
/* ন্যাভিগেশন                                                              */
/* ---------------------------------------------------------------------- */
function switchView(view) {
  UI.activeView = view;
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById(`view-${view}`).classList.add("active");
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === view));

  const fab = document.getElementById("fabBtn");
  fab.style.display = (view === "settings") ? "none" : "flex";

  renderAll();
}

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

/* ---------------------------------------------------------------------- */
/* রেন্ডারিং — হোম / ড্যাশবোর্ড                                             */
/* ---------------------------------------------------------------------- */
function sumBy(arr) {
  return arr.reduce((s, x) => s + (Number(x.amount) || 0), 0);
}

function renderHome() {
  const totalIncome = sumBy(DATA.incomes);
  const totalExpense = sumBy(DATA.expenses);
  const net = totalIncome - totalExpense;

  document.getElementById("totalIncomeAll").textContent = formatBDT(totalIncome);
  document.getElementById("totalExpenseAll").textContent = formatBDT(totalExpense);
  const balEl = document.getElementById("netBalance");
  balEl.textContent = formatBDT(net);
  balEl.classList.toggle("negative", net < 0);

  const loanTaken = sumBy(DATA.loans.filter((l) => l.type === "নেওয়া"));
  const loanRepaid = sumBy(DATA.loans.filter((l) => l.type === "পরিশোধ"));
  document.getElementById("loanTakenTotal").textContent = formatBDT(loanTaken);
  document.getElementById("loanRepaidTotal").textContent = formatBDT(loanRepaid);

  renderMonthSelect();

  const mIncomes = DATA.incomes.filter((x) => monthKeyOf(x.date) === UI.reportMonth);
  const mExpenses = DATA.expenses.filter((x) => monthKeyOf(x.date) === UI.reportMonth);
  const mIncomeTotal = sumBy(mIncomes);
  const mExpenseTotal = sumBy(mExpenses);
  const maxVal = Math.max(mIncomeTotal, mExpenseTotal, 1);

  document.getElementById("monthIncomeVal").textContent = formatBDT(mIncomeTotal);
  document.getElementById("monthExpenseVal").textContent = formatBDT(mExpenseTotal);
  document.getElementById("monthIncomeBar").style.width = `${(mIncomeTotal / maxVal) * 100}%`;
  document.getElementById("monthExpenseBar").style.width = `${(mExpenseTotal / maxVal) * 100}%`;

  document.getElementById("expenseCatEyebrow").textContent = monthLabel(UI.reportMonth);
  renderCategoryBarReport("expenseCategoryReport", mExpenses, "expense");
  renderCategoryBarReport("incomeCategoryReport", mIncomes, "income");
}

function renderCategoryBarReport(containerId, items, kind) {
  const el = document.getElementById(containerId);
  if (!items.length) {
    el.innerHTML = `<div class="empty-note">এই মাসে কোনো তথ্য নেই।</div>`;
    return;
  }
  const byCategory = {};
  items.forEach((it) => {
    byCategory[it.category] = (byCategory[it.category] || 0) + Number(it.amount);
  });
  const sorted = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const max = sorted[0][1] || 1;
  el.innerHTML = sorted.map(([cat, val]) => `
    <div class="bar-row">
      <div class="bar-row__label">${escapeHtml(cat)}</div>
      <div class="bar-row__track"><div class="bar-row__fill ${kind === "expense" ? "expense" : ""}" style="width:${(val / max) * 100}%"></div></div>
      <div class="bar-row__value">${formatBDT(val)}</div>
    </div>
  `).join("");
}

function renderMonthSelect() {
  const sel = document.getElementById("reportMonthSelect");
  const allMonths = new Set([
    ...DATA.incomes.map((x) => monthKeyOf(x.date)),
    ...DATA.expenses.map((x) => monthKeyOf(x.date)),
    UI.reportMonth
  ]);
  const sortedMonths = [...allMonths].sort().reverse();
  sel.innerHTML = sortedMonths.map((m) => `<option value="${m}" ${m === UI.reportMonth ? "selected" : ""}>${monthLabel(m)}</option>`).join("");
}

document.getElementById("reportMonthSelect").addEventListener("change", (e) => {
  UI.reportMonth = e.target.value;
  renderHome();
});
document.getElementById("prevMonthBtn").addEventListener("click", () => {
  UI.reportMonth = shiftMonth(UI.reportMonth, -1);
  renderHome();
});
document.getElementById("nextMonthBtn").addEventListener("click", () => {
  UI.reportMonth = shiftMonth(UI.reportMonth, 1);
  renderHome();
});
function shiftMonth(monthKey, delta) {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/* ---------------------------------------------------------------------- */
/* রেন্ডারিং — আয় / ব্যয় লিস্ট (মাস অনুযায়ী গ্রুপড)                          */
/* ---------------------------------------------------------------------- */
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}

function renderLedgerList(containerId, items, kind) {
  const el = document.getElementById(containerId);
  if (!items.length) {
    el.innerHTML = `<div class="empty-note">এখনও কোনো এন্ট্রি নেই। নিচের + বাটনে চাপ দিয়ে যোগ করুন।</div>`;
    return;
  }
  const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date));
  const groups = {};
  sorted.forEach((it) => {
    const mk = monthKeyOf(it.date);
    (groups[mk] = groups[mk] || []).push(it);
  });

  el.innerHTML = Object.entries(groups).map(([mk, list]) => {
    const total = sumBy(list);
    const rows = list.map((it) => {
      const { d, m } = dayLabel(it.date);
      const amountClass = kind === "income" ? "income" : "expense";
      return `
        <div class="ledger-item" data-id="${it.id}" data-kind="${kind}">
          <div class="ledger-item__date"><div class="d">${d}</div><div class="m">${m}</div></div>
          <div class="ledger-item__body">
            <div class="ledger-item__cat">${escapeHtml(it.category)}</div>
            ${it.note ? `<div class="ledger-item__note">${escapeHtml(it.note)}</div>` : ""}
          </div>
          <div class="ledger-item__amount ${amountClass}">${kind === "income" ? "+" : "−"} ${formatBDT(it.amount)}</div>
          <div class="ledger-item__actions">
            <button class="icon-btn edit-btn" title="সম্পাদনা">✎</button>
          </div>
        </div>`;
    }).join("");
    return `
      <div class="month-group">
        <div class="month-group__title"><span>${monthLabel(mk)}</span><span>${formatBDT(total)}</span></div>
        ${rows}
      </div>`;
  }).join("");

  el.querySelectorAll(".ledger-item").forEach((row) => {
    row.addEventListener("click", () => {
      const id = row.dataset.id;
      const k = row.dataset.kind;
      if (k === "income") openTxnModal("income", DATA.incomes.find((x) => x.id === id));
      else openTxnModal("expense", DATA.expenses.find((x) => x.id === id));
    });
  });
}

function renderIncomeExpenseViews() {
  renderLedgerList("incomeList", DATA.incomes, "income");
  renderLedgerList("expenseList", DATA.expenses, "expense");
  document.getElementById("incomeTotalEyebrow").textContent = `সর্বমোট ${formatBDT(sumBy(DATA.incomes))}`;
  document.getElementById("expenseTotalEyebrow").textContent = `সর্বমোট ${formatBDT(sumBy(DATA.expenses))}`;
}

/* ---------------------------------------------------------------------- */
/* রেন্ডারিং — ঋণ                                                          */
/* ---------------------------------------------------------------------- */
function renderLoanList() {
  const el = document.getElementById("loanList");
  const taken = sumBy(DATA.loans.filter((l) => l.type === "নেওয়া"));
  const repaid = sumBy(DATA.loans.filter((l) => l.type === "পরিশোধ"));
  const net = taken - repaid;
  document.getElementById("loanNetEyebrow").textContent = `নিট বকেয়া ${formatBDT(net)}`;

  if (!DATA.loans.length) {
    el.innerHTML = `<div class="empty-note">এখনও কোনো ঋণের হিসাব নেই।</div>`;
    return;
  }
  const sorted = [...DATA.loans].sort((a, b) => b.date.localeCompare(a.date));
  const groups = {};
  sorted.forEach((it) => {
    const mk = monthKeyOf(it.date);
    (groups[mk] = groups[mk] || []).push(it);
  });

  el.innerHTML = Object.entries(groups).map(([mk, list]) => {
    const rows = list.map((it) => {
      const { d, m } = dayLabel(it.date);
      const cls = it.type === "নেওয়া" ? "loan-taken" : "loan-repaid";
      const sign = it.type === "নেওয়া" ? "+" : "−";
      return `
        <div class="ledger-item" data-id="${it.id}">
          <div class="ledger-item__date"><div class="d">${d}</div><div class="m">${m}</div></div>
          <div class="ledger-item__body">
            <div class="ledger-item__cat">${escapeHtml(it.person)} <span style="color:var(--ink-soft); font-weight:400; font-size:0.78rem;">(${it.type})</span></div>
            ${it.note ? `<div class="ledger-item__note">${escapeHtml(it.note)}</div>` : ""}
          </div>
          <div class="ledger-item__amount ${cls}">${sign} ${formatBDT(it.amount)}</div>
        </div>`;
    }).join("");
    return `<div class="month-group"><div class="month-group__title"><span>${monthLabel(mk)}</span></div>${rows}</div>`;
  }).join("");

  el.querySelectorAll(".ledger-item").forEach((row) => {
    row.addEventListener("click", () => {
      const loan = DATA.loans.find((x) => x.id === row.dataset.id);
      openLoanModal(loan);
    });
  });
}

/* ---------------------------------------------------------------------- */
/* মোডাল — আয়/ব্যয় ফর্ম                                                    */
/* ---------------------------------------------------------------------- */
const txnModal = document.getElementById("txnModal");
let currentTxnKind = "income";

function populateCategorySelect(selectEl, kind, selectedValue) {
  const cats = DATA.categories[kind];
  selectEl.innerHTML = cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  if (selectedValue) selectEl.value = selectedValue;
}

function openTxnModal(kind, existing) {
  currentTxnKind = kind;
  document.getElementById("txnModalTitle").textContent = existing
    ? `${kind === "income" ? "আয়" : "ব্যয়"} সম্পাদনা করুন`
    : `নতুন ${kind === "income" ? "আয়" : "ব্যয়"} যোগ করুন`;
  document.getElementById("txnId").value = existing ? existing.id : "";
  document.getElementById("txnKind").value = kind;
  document.getElementById("txnDate").value = existing ? existing.date : todayStr();
  populateCategorySelect(document.getElementById("txnCategory"), kind, existing?.category);
  document.getElementById("txnAmount").value = existing ? existing.amount : "";
  document.getElementById("txnNote").value = existing ? (existing.note || "") : "";
  document.getElementById("txnDeleteBtn").style.display = existing ? "block" : "none";
  document.getElementById("txnSaveBtn").className = `btn ${kind === "income" ? "btn-primary" : "btn-danger"}`;
  txnModal.classList.add("open");
}

function closeTxnModal() {
  txnModal.classList.remove("open");
}

txnModal.addEventListener("click", (e) => { if (e.target === txnModal) closeTxnModal(); });

document.getElementById("txnForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = document.getElementById("txnId").value;
  const kind = document.getElementById("txnKind").value;
  const record = {
    id: id || uid(),
    date: document.getElementById("txnDate").value,
    category: document.getElementById("txnCategory").value,
    amount: parseFloat(document.getElementById("txnAmount").value) || 0,
    note: document.getElementById("txnNote").value.trim()
  };
  const list = kind === "income" ? DATA.incomes : DATA.expenses;
  const idx = list.findIndex((x) => x.id === record.id);
  if (idx >= 0) list[idx] = record; else list.push(record);
  saveData();
  closeTxnModal();
  renderAll();
  showToast(id ? "হালনাগাদ করা হয়েছে" : "যোগ করা হয়েছে");
});

document.getElementById("txnDeleteBtn").addEventListener("click", () => {
  const id = document.getElementById("txnId").value;
  const kind = document.getElementById("txnKind").value;
  if (!id) return;
  if (!confirm("এই এন্ট্রিটি মুছে ফেলতে চান?")) return;
  const key = kind === "income" ? "incomes" : "expenses";
  DATA[key] = DATA[key].filter((x) => x.id !== id);
  saveData();
  closeTxnModal();
  renderAll();
  showToast("মুছে ফেলা হয়েছে");
});

/* ---------------------------------------------------------------------- */
/* মোডাল — ঋণ ফর্ম                                                          */
/* ---------------------------------------------------------------------- */
const loanModal = document.getElementById("loanModal");
let currentLoanType = "নেওয়া";

function openLoanModal(existing) {
  document.getElementById("loanModalTitle").textContent = existing ? "ঋণের নোট সম্পাদনা" : "ঋণের নতুন নোট";
  document.getElementById("loanId").value = existing ? existing.id : "";
  document.getElementById("loanDate").value = existing ? existing.date : todayStr();
  document.getElementById("loanPerson").value = existing ? existing.person : "";
  document.getElementById("loanAmount").value = existing ? existing.amount : "";
  document.getElementById("loanNote").value = existing ? (existing.note || "") : "";
  currentLoanType = existing ? existing.type : "নেওয়া";
  document.querySelectorAll("#loanForm .type-toggle button").forEach((b) => {
    b.classList.toggle("active", b.dataset.loan === currentLoanType);
  });
  document.getElementById("loanDeleteBtn").style.display = existing ? "block" : "none";
  loanModal.classList.add("open");
}
function closeLoanModal() { loanModal.classList.remove("open"); }
loanModal.addEventListener("click", (e) => { if (e.target === loanModal) closeLoanModal(); });

document.querySelectorAll("#loanForm .type-toggle button").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentLoanType = btn.dataset.loan;
    document.querySelectorAll("#loanForm .type-toggle button").forEach((b) => b.classList.toggle("active", b === btn));
  });
});

document.getElementById("loanForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = document.getElementById("loanId").value;
  const record = {
    id: id || uid(),
    type: currentLoanType,
    date: document.getElementById("loanDate").value,
    person: document.getElementById("loanPerson").value.trim(),
    amount: parseFloat(document.getElementById("loanAmount").value) || 0,
    note: document.getElementById("loanNote").value.trim()
  };
  const idx = DATA.loans.findIndex((x) => x.id === record.id);
  if (idx >= 0) DATA.loans[idx] = record; else DATA.loans.push(record);
  saveData();
  closeLoanModal();
  renderAll();
  showToast(id ? "হালনাগাদ করা হয়েছে" : "যোগ করা হয়েছে");
});

document.getElementById("loanDeleteBtn").addEventListener("click", () => {
  const id = document.getElementById("loanId").value;
  if (!id) return;
  if (!confirm("এই ঋণের নোটটি মুছে ফেলতে চান?")) return;
  DATA.loans = DATA.loans.filter((x) => x.id !== id);
  saveData();
  closeLoanModal();
  renderAll();
  showToast("মুছে ফেলা হয়েছে");
});

/* ---------------------------------------------------------------------- */
/* ফ্লোটিং বাটন — চুজার                                                     */
/* ---------------------------------------------------------------------- */
const fabChooserModal = document.getElementById("fabChooserModal");
document.getElementById("fabBtn").addEventListener("click", () => {
  if (UI.activeView === "income") return openTxnModal("income");
  if (UI.activeView === "expense") return openTxnModal("expense");
  if (UI.activeView === "loan") return openLoanModal();
  fabChooserModal.classList.add("open");
});
fabChooserModal.addEventListener("click", (e) => { if (e.target === fabChooserModal) fabChooserModal.classList.remove("open"); });
document.getElementById("chooseIncomeBtn").addEventListener("click", () => { fabChooserModal.classList.remove("open"); openTxnModal("income"); });
document.getElementById("chooseExpenseBtn").addEventListener("click", () => { fabChooserModal.classList.remove("open"); openTxnModal("expense"); });
document.getElementById("chooseLoanBtn").addEventListener("click", () => { fabChooserModal.classList.remove("open"); openLoanModal(); });

/* ---------------------------------------------------------------------- */
/* খাত ব্যবস্থাপনা                                                          */
/* ---------------------------------------------------------------------- */
function renderCategoryChips() {
  renderChipList("incomeCatChips", "income");
  renderChipList("expenseCatChips", "expense");
}

function renderChipList(containerId, kind) {
  const el = document.getElementById(containerId);
  el.innerHTML = DATA.categories[kind].map((c) => `
    <span class="category-chip" data-cat="${escapeHtml(c)}" data-kind="${kind}">${escapeHtml(c)} ✕</span>
  `).join("");
  el.querySelectorAll(".category-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const cat = chip.dataset.cat;
      const inUse = DATA[kind === "income" ? "incomes" : "expenses"].some((x) => x.category === cat);
      if (inUse) {
        showToast("এই খাতে এন্ট্রি আছে, তাই মুছা যাবে না");
        return;
      }
      if (!confirm(`"${cat}" খাতটি মুছে ফেলতে চান?`)) return;
      DATA.categories[kind] = DATA.categories[kind].filter((c) => c !== cat);
      saveData();
      renderCategoryChips();
    });
  });
}

document.getElementById("addIncomeCatBtn").addEventListener("click", () => addCategory("income", "newIncomeCatInput"));
document.getElementById("addExpenseCatBtn").addEventListener("click", () => addCategory("expense", "newExpenseCatInput"));
function addCategory(kind, inputId) {
  const input = document.getElementById(inputId);
  const val = input.value.trim();
  if (!val) return;
  if (DATA.categories[kind].includes(val)) {
    showToast("এই খাতটি আগে থেকেই আছে");
    return;
  }
  DATA.categories[kind].push(val);
  saveData();
  input.value = "";
  renderCategoryChips();
  showToast("খাত যোগ করা হয়েছে");
}

/* ---------------------------------------------------------------------- */
/* পিন লক                                                                  */
/* ---------------------------------------------------------------------- */
function simpleHash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) { h = (h * 31 + str.charCodeAt(i)) >>> 0; }
  return h.toString(36);
}

let pinBuffer = "";
let pinMode = "unlock"; // 'unlock' | 'setup'
let pinFirstEntry = "";

function updatePinDots() {
  const dots = document.querySelectorAll("#pinDots span");
  dots.forEach((d, i) => d.classList.toggle("filled", i < pinBuffer.length));
}

document.getElementById("pinKeypad").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const k = btn.dataset.k;
  if (k === "clear") { pinBuffer = ""; updatePinDots(); return; }
  if (k === "back") { pinBuffer = pinBuffer.slice(0, -1); updatePinDots(); return; }
  if (pinBuffer.length >= 4) return;
  pinBuffer += k;
  updatePinDots();
  if (pinBuffer.length === 4) handlePinComplete();
});

function handlePinComplete() {
  if (pinMode === "unlock") {
    if (simpleHash(pinBuffer) === SETTINGS.pinHash) {
      document.getElementById("pinScreen").style.display = "none";
      pinBuffer = "";
    } else {
      document.getElementById("pinPrompt").textContent = "ভুল পিন, আবার চেষ্টা করুন";
      pinBuffer = "";
      updatePinDots();
    }
  } else if (pinMode === "setup") {
    if (!pinFirstEntry) {
      pinFirstEntry = pinBuffer;
      pinBuffer = "";
      document.getElementById("pinPrompt").textContent = "পিনটি আবার দিন (নিশ্চিত করতে)";
      updatePinDots();
    } else {
      if (pinFirstEntry === pinBuffer) {
        SETTINGS.pinHash = simpleHash(pinBuffer);
        saveSettings();
        document.getElementById("pinScreen").style.display = "none";
        document.getElementById("removePinBtn").style.display = "block";
        showToast("পিন সেট করা হয়েছে");
      } else {
        showToast("পিন মিলেনি, আবার চেষ্টা করুন");
      }
      pinMode = "unlock";
      pinFirstEntry = "";
      pinBuffer = "";
    }
  }
}

document.getElementById("setPinBtn").addEventListener("click", () => {
  pinMode = "setup";
  pinFirstEntry = "";
  pinBuffer = "";
  document.getElementById("pinPrompt").textContent = "নতুন ৪-ডিজিট পিন দিন";
  updatePinDots();
  document.getElementById("pinScreen").style.display = "flex";
});

document.getElementById("removePinBtn").addEventListener("click", () => {
  if (!confirm("পিন লক বন্ধ করতে চান?")) return;
  SETTINGS.pinHash = null;
  saveSettings();
  document.getElementById("removePinBtn").style.display = "none";
  showToast("পিন লক বন্ধ করা হয়েছে");
});

document.getElementById("lockNowBtn").addEventListener("click", () => {
  if (!SETTINGS.pinHash) {
    showToast("প্রথমে সেটিংস থেকে পিন সেট করুন");
    return;
  }
  pinMode = "unlock";
  pinBuffer = "";
  document.getElementById("pinPrompt").textContent = "পিন দিন";
  updatePinDots();
  document.getElementById("pinScreen").style.display = "flex";
});

function checkPinOnLoad() {
  if (SETTINGS.pinHash) {
    pinMode = "unlock";
    document.getElementById("pinPrompt").textContent = "পিন দিন";
    document.getElementById("pinScreen").style.display = "flex";
  }
  document.getElementById("removePinBtn").style.display = SETTINGS.pinHash ? "block" : "none";
}

/* ---------------------------------------------------------------------- */
/* গুগল সাইন-ইন (শুধু পরিচয় প্রদর্শনের জন্য)                                 */
/* ---------------------------------------------------------------------- */
document.getElementById("googleClientIdInput").value = SETTINGS.googleClientId || "";

document.getElementById("saveGoogleClientIdBtn").addEventListener("click", () => {
  const val = document.getElementById("googleClientIdInput").value.trim();
  if (!val) { showToast("Client ID লিখুন"); return; }
  SETTINGS.googleClientId = val;
  saveSettings();
  renderGoogleButton();
  showToast("সংরক্ষণ করা হয়েছে");
});

function renderGoogleButton() {
  const container = document.getElementById("googleBtnContainer");
  container.innerHTML = "";
  if (!SETTINGS.googleClientId) return;
  if (!window.google || !window.google.accounts || !window.google.accounts.id) {
    container.innerHTML = `<p class="hint" style="color:var(--red);">গুগল স্ক্রিপ্ট লোড হয়নি — ইন্টারনেট সংযোগ পরীক্ষা করুন।</p>`;
    return;
  }
  try {
    window.google.accounts.id.initialize({
      client_id: SETTINGS.googleClientId,
      callback: handleGoogleCredential
    });
    window.google.accounts.id.renderButton(container, { theme: "outline", size: "large", locale: "bn", width: 260 });
  } catch (err) {
    container.innerHTML = `<p class="hint" style="color:var(--red);">সাইন-ইন বাটন তৈরিতে সমস্যা: ${escapeHtml(err.message)}</p>`;
  }
}

function parseJwt(token) {
  const base64Url = token.split(".")[1];
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const json = decodeURIComponent(escape(atob(base64)));
  return JSON.parse(json);
}

function handleGoogleCredential(response) {
  try {
    const payload = parseJwt(response.credential);
    SETTINGS.googleProfile = { name: payload.name, email: payload.email, picture: payload.picture };
    saveSettings();
    renderProfileUI();
    showToast("সাইন-ইন সফল হয়েছে");
  } catch (e) {
    showToast("সাইন-ইন প্রক্রিয়ায় সমস্যা হয়েছে");
  }
}

function renderProfileUI() {
  const loggedIn = !!SETTINGS.googleProfile;
  document.getElementById("profileLoggedOut").style.display = loggedIn ? "none" : "block";
  document.getElementById("profileLoggedIn").style.display = loggedIn ? "block" : "none";
  if (loggedIn) {
    document.getElementById("profileImg").src = SETTINGS.googleProfile.picture || "";
    document.getElementById("profileName").textContent = SETTINGS.googleProfile.name || "";
    document.getElementById("profileEmail").textContent = SETTINGS.googleProfile.email || "";
  } else {
    renderGoogleButton();
  }
}

document.getElementById("signOutBtn").addEventListener("click", () => {
  SETTINGS.googleProfile = null;
  saveSettings();
  renderProfileUI();
  showToast("সাইন-আউট করা হয়েছে");
});

/* ---------------------------------------------------------------------- */
/* গিটহাব ব্যাকআপ UI                                                        */
/* ---------------------------------------------------------------------- */
document.getElementById("ghOwner").value = SETTINGS.github.owner;
document.getElementById("ghRepo").value = SETTINGS.github.repo;
document.getElementById("ghPath").value = SETTINGS.github.path;
document.getElementById("ghToken").value = SETTINGS.github.token;

function ghStatus(msg, ok) {
  const el = document.getElementById("ghStatus");
  el.textContent = msg;
  el.className = `status-line show ${ok ? "ok" : "err"}`;
}

document.getElementById("ghSaveSettingsBtn").addEventListener("click", () => {
  SETTINGS.github = {
    owner: document.getElementById("ghOwner").value.trim(),
    repo: document.getElementById("ghRepo").value.trim(),
    path: document.getElementById("ghPath").value.trim() || "data/backup.json",
    token: document.getElementById("ghToken").value.trim()
  };
  saveSettings();
  showToast("গিটহাব সেটিংস সংরক্ষণ করা হয়েছে");
});

document.getElementById("ghBackupBtn").addEventListener("click", async () => {
  const btn = document.getElementById("ghBackupBtn");
  btn.disabled = true; btn.textContent = "আপলোড হচ্ছে...";
  try {
    await GitHubBackup.backup({ ...SETTINGS.github, data: DATA });
    ghStatus("✓ ব্যাকআপ সফল হয়েছে", true);
  } catch (err) {
    ghStatus("✗ " + err.message, false);
  } finally {
    btn.disabled = false; btn.textContent = "⬆ ব্যাকআপ আপলোড";
  }
});

document.getElementById("ghRestoreBtn").addEventListener("click", async () => {
  if (!confirm("এটি বর্তমান ডাটার উপর ব্যাকআপের ডাটা বসিয়ে দেবে। এগোতে চান?")) return;
  const btn = document.getElementById("ghRestoreBtn");
  btn.disabled = true; btn.textContent = "পুনরুদ্ধার হচ্ছে...";
  try {
    const restored = await GitHubBackup.restore({ ...SETTINGS.github });
    DATA = {
      incomes: restored.incomes || [],
      expenses: restored.expenses || [],
      loans: restored.loans || [],
      categories: restored.categories || DEFAULT_DATA.categories
    };
    saveData();
    renderAll();
    ghStatus("✓ পুনরুদ্ধার সফল হয়েছে", true);
  } catch (err) {
    ghStatus("✗ " + err.message, false);
  } finally {
    btn.disabled = false; btn.textContent = "⬇ পুনরুদ্ধার করুন";
  }
});

/* ---------------------------------------------------------------------- */
/* ফাইল এক্সপোর্ট / ইমপোর্ট (অফলাইন ব্যাকআপ)                                  */
/* ---------------------------------------------------------------------- */
document.getElementById("exportFileBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(DATA, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `hisab-khata-backup-${todayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("ফাইল ডাউনলোড করা হয়েছে");
});

document.getElementById("importFileBtn").addEventListener("click", () => {
  document.getElementById("importFileInput").click();
});
document.getElementById("importFileInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!confirm("বর্তমান ডাটা প্রতিস্থাপিত হবে। নিশ্চিত?")) return;
      DATA = {
        incomes: parsed.incomes || [],
        expenses: parsed.expenses || [],
        loans: parsed.loans || [],
        categories: parsed.categories || DEFAULT_DATA.categories
      };
      saveData();
      renderAll();
      showToast("ইমপোর্ট সফল হয়েছে");
    } catch (err) {
      showToast("ফাইলটি সঠিক নয়");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

/* ---------------------------------------------------------------------- */
/* রিসেট                                                                   */
/* ---------------------------------------------------------------------- */
document.getElementById("resetAllBtn").addEventListener("click", () => {
  if (!confirm("সত্যিই সব আয়, ব্যয় ও ঋণের তথ্য মুছে ফেলতে চান? এই কাজ পূর্বাবস্থায় ফেরানো যাবে না।")) return;
  if (!confirm("আরেকবার নিশ্চিত করুন — সব ডাটা স্থায়ীভাবে মুছে যাবে।")) return;
  DATA = structuredClone(DEFAULT_DATA);
  saveData();
  renderAll();
  showToast("সব ডাটা মুছে ফেলা হয়েছে");
});

/* ---------------------------------------------------------------------- */
/* PWA ইনস্টল                                                              */
/* ---------------------------------------------------------------------- */
let deferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.getElementById("installBanner").classList.add("show");
});
document.getElementById("installBtn").addEventListener("click", async () => {
  if (!deferredInstallPrompt) {
    showToast("ব্রাউজার মেনু থেকে 'হোম স্ক্রিনে যোগ করুন' নির্বাচন করুন");
    return;
  }
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  document.getElementById("installBanner").classList.remove("show");
});
window.addEventListener("appinstalled", () => {
  document.getElementById("installBanner").classList.remove("show");
  showToast("অ্যাপ ইনস্টল সম্পন্ন হয়েছে");
});

/* ---------------------------------------------------------------------- */
/* সার্ভিস ওয়ার্কার রেজিস্ট্রেশন                                              */
/* ---------------------------------------------------------------------- */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("সার্ভিস ওয়ার্কার রেজিস্ট্রেশন ব্যর্থ:", err);
    });
  });
}

/* ---------------------------------------------------------------------- */
/* সব রেন্ডার করা                                                           */
/* ---------------------------------------------------------------------- */
function renderAll() {
  renderHome();
  renderIncomeExpenseViews();
  renderLoanList();
  renderCategoryChips();
  renderProfileUI();
}

/* ---------------------------------------------------------------------- */
/* শুরু                                                                    */
/* ---------------------------------------------------------------------- */
checkPinOnLoad();
renderAll();
