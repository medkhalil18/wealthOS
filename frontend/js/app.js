import { AppState, ALLOCATION_STRATEGIES, SECTION_TITLES } from './state.js';
import { AuthAPI, ProfileAPI, TransactionAPI, GoalAPI } from './api.js';
import { initAuth, logout, getUser } from './auth.js';
import { formatCurrency, formatDate, escapeHtml, capitalize, getCurrentMonth, getPreviousMonth, getLast6Months, isThisMonth, getMonthlyTotal, getAvgMonthlyExpenses, getAllocation, calculateHealthScore, calculateNetWorth } from './utils.js';
import { getDashboardHTML, getBalanceHTML, getGoalsHTML, getInvestHTML, getSimulateHTML, getDebtHTML, getExpensesHTML } from './sections.js';
import { updateDashboardCharts, updateNetWorthChart, runSimulation, calculateDebt, destroyChart } from './charts.js';

// ==================== TOAST ====================
let toastTimeout;
export function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const icon = document.getElementById('toastIcon');
    const msg = document.getElementById('toastMessage');
    msg.textContent = message;
    toast.className = 'toast';
    icon.className = 'fas';
    if (type === 'success') icon.classList.add('fa-check-circle', 'text-success');
    else if (type === 'error') icon.classList.add('fa-exclamation-circle', 'text-danger');
    else if (type === 'warning') icon.classList.add('fa-exclamation-triangle', 'text-warning');
    toast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('show'), 4000);
}

// ==================== MODALS ====================
const Modals = {
    open(id) {
        const modal = document.getElementById(id);
        if (modal) {
            modal.classList.add('active');
            const firstInput = modal.querySelector('input, select, textarea');
            if (firstInput) firstInput.focus();
        }
    },
    close(id) {
        const modal = document.getElementById(id);
        if (modal) modal.classList.remove('active');
    }
};

// ==================== NAVIGATION ====================
function showSection(id) {
    AppState.currentSection = id;
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    const target = document.getElementById(id);
    if (target) target.classList.add('active');

    document.querySelectorAll('.sidebar .nav-item').forEach(n => n.classList.remove('active'));
    const sidebarNav = document.querySelector(`.sidebar .nav-item[data-section="${id}"]`);
    if (sidebarNav) sidebarNav.classList.add('active');

    document.querySelectorAll('.mobile-nav-item').forEach(n => n.classList.remove('active'));
    const mobileNav = document.querySelector(`.mobile-nav-item[data-section="${id}"]`);
    if (mobileNav) mobileNav.classList.add('active');

    const titles = SECTION_TITLES[id];
    if (titles) {
        document.getElementById('pageTitle').textContent = titles[0];
        document.getElementById('pageSubtitle').textContent = titles[1];
    }

    requestAnimationFrame(() => refreshSection(id));
}

function refreshSection(id) {
    switch(id) {
        case 'dashboard': updateDashboardCharts(); break;
        case 'balance': updateNetWorthChart(); break;
        case 'invest': renderInvestmentCards(); break;
        case 'simulate': runSimulation(); break;
        case 'debt': calculateDebt(); break;
        case 'goals': renderGoals(); break;
        case 'expenses': renderTransactions(); break;
    }
}

// ==================== SECTION RENDERING ====================
function initSections() {
    document.getElementById('dashboard').innerHTML = getDashboardHTML();
    document.getElementById('balance').innerHTML = getBalanceHTML();
    document.getElementById('goals').innerHTML = getGoalsHTML();
    document.getElementById('invest').innerHTML = getInvestHTML();
    document.getElementById('simulate').innerHTML = getSimulateHTML();
    document.getElementById('debt').innerHTML = getDebtHTML();
    document.getElementById('expenses').innerHTML = getExpensesHTML();
}

// ==================== DASHBOARD ====================
function updateDashboard() {
    const { profile, transactions } = AppState;
    const totalInvested = transactions.filter(t => t.type === 'investment').reduce((sum, t) => sum + t.amount, 0);
    const totalDebtPaid = transactions.filter(t => t.type === 'debt_payment').reduce((sum, t) => sum + t.amount, 0);
    const totalAssets = profile.savings + totalInvested;
    const totalLiabilities = Math.max(0, profile.debt - totalDebtPaid);
    const netWorth = totalAssets - totalLiabilities;

    document.getElementById('dashNetWorth').textContent = formatCurrency(netWorth);
    document.getElementById('dashAssets').textContent = formatCurrency(totalAssets);
    document.getElementById('dashLiabilities').textContent = formatCurrency(totalLiabilities);

    const lastMonthNetWorth = calculateNetWorthForMonth(getPreviousMonth());
    const currentMonthNetWorth = calculateNetWorthForMonth(getCurrentMonth());
    const delta = lastMonthNetWorth !== 0 ? ((currentMonthNetWorth - lastMonthNetWorth) / Math.abs(lastMonthNetWorth)) * 100 : 0;
    const deltaEl = document.getElementById('dashNetWorthDelta');
    if (delta >= 0) {
        deltaEl.className = 'card-delta delta-positive';
        deltaEl.innerHTML = `<i class="fas fa-arrow-up" aria-hidden="true"></i> <span id="dashNetWorthPct">${Math.abs(delta).toFixed(1)}%</span> vs last month`;
    } else {
        deltaEl.className = 'card-delta delta-negative';
        deltaEl.innerHTML = `<i class="fas fa-arrow-down" aria-hidden="true"></i> <span id="dashNetWorthPct">${Math.abs(delta).toFixed(1)}%</span> vs last month`;
    }

    const monthlyIncome = profile.income;
    const additionalIncome = transactions.filter(t => t.type === 'income' && isThisMonth(t.date)).reduce((s, t) => s + t.amount, 0);
    const totalMonthlyIncome = monthlyIncome + additionalIncome;
    const monthlySavings = transactions.filter(t => (t.type === 'investment' || t.category === 'savings') && isThisMonth(t.date)).reduce((s, t) => s + t.amount, 0);
    const savingsRate = totalMonthlyIncome > 0 ? (monthlySavings / totalMonthlyIncome * 100) : 0;

    document.getElementById('dashSavingsRate').textContent = savingsRate.toFixed(1) + '%';
    document.getElementById('savingsRateText').textContent = savingsRate.toFixed(1) + '%';
    document.getElementById('savingsRateBar').style.width = Math.min(savingsRate, 100) + '%';

    const score = calculateHealthScore(profile, transactions);
    document.getElementById('healthScore').textContent = Math.round(score);

    const avgExpenses = getAvgMonthlyExpenses(transactions, profile.income);
    const emergencyMonths = avgExpenses > 0 ? profile.savings / avgExpenses : 0;
    renderInsights(savingsRate, emergencyMonths, netWorth);
    updateTxBadge();
}

function calculateNetWorthForMonth(monthStr) {
    const { profile, transactions } = AppState;
    const invested = transactions.filter(t => t.type === 'investment' && t.date.startsWith(monthStr)).reduce((s, t) => s + t.amount, 0);
    const debtPaid = transactions.filter(t => t.type === 'debt_payment' && t.date.startsWith(monthStr)).reduce((s, t) => s + t.amount, 0);
    return (profile.savings + invested) - Math.max(0, profile.debt - debtPaid);
}

function renderInsights(savingsRate, emergencyMonths, netWorth) {
    const container = document.getElementById('insightsContainer');
    const { profile } = AppState;
    const insights = [];

    if (savingsRate < 10) {
        insights.push({ icon: 'fa-exclamation-triangle', color: 'var(--warning)', title: 'Low Savings Rate', text: `You're saving only ${savingsRate.toFixed(1)}% of income. Aim for at least 20% to build long-term wealth.` });
    } else if (savingsRate >= 20) {
        insights.push({ icon: 'fa-trophy', color: 'var(--success)', title: 'Excellent Savings Rate', text: `You're saving ${savingsRate.toFixed(1)}% of your income. Top 20% of savers!` });
    }
    if (emergencyMonths < 3) {
        insights.push({ icon: 'fa-shield-alt', color: 'var(--danger)', title: 'Emergency Fund at Risk', text: `Only ${emergencyMonths.toFixed(1)} months saved. Build 3-6 month emergency fund first.` });
    } else if (emergencyMonths >= 6) {
        insights.push({ icon: 'fa-shield-alt', color: 'var(--success)', title: 'Emergency Fund Secure', text: `${emergencyMonths.toFixed(1)} months covered. Well-funded!` });
    }
    const debtToIncome = profile.income > 0 ? profile.debt / profile.income : 0;
    if (debtToIncome > 6) {
        insights.push({ icon: 'fa-credit-card', color: 'var(--danger)', title: 'High Debt Burden', text: 'Debt exceeds 6 months of income. Use debt avalanche method.' });
    } else if (profile.debt > 0 && debtToIncome < 3) {
        insights.push({ icon: 'fa-check-circle', color: 'var(--success)', title: 'Debt Under Control', text: 'Healthy debt-to-income ratio. Continue regular payments.' });
    }
    if (netWorth > 0 && netWorth > profile.income * 12) {
        insights.push({ icon: 'fa-chart-line', color: 'var(--accent)', title: 'Investment Ready', text: 'Net worth exceeds 1 year income. Consider diversifying into index funds, REITs, or dividend stocks.' });
    }
    if (insights.length === 0) {
        insights.push({ icon: 'fa-check-circle', color: 'var(--success)', title: 'On Track', text: 'Your finances look healthy. Continue monitoring spending.' });
    }

    container.innerHTML = insights.map(i => `
        <div class="insight-card">
            <div class="insight-icon" style="background: ${escapeHtml(i.color)};">
                <i class="fas ${escapeHtml(i.icon)}" aria-hidden="true"></i>
            </div>
            <div class="insight-content">
                <h4>${escapeHtml(i.title)}</h4>
                <p>${escapeHtml(i.text)}</p>
            </div>
        </div>
    `).join('');
}

// ==================== BALANCE SHEET ====================
function updateBalanceSheet() {
    const { profile } = AppState;
    const income = profile.income;
    const strat = ALLOCATION_STRATEGIES[profile.allocation_strategy] || ALLOCATION_STRATEGIES['502020'];
    const needs = income * strat.needs;
    const wants = income * strat.wants;
    const savings = income * strat.savings;

    document.getElementById('needsAmount').textContent = formatCurrency(needs);
    document.getElementById('wantsAmount').textContent = formatCurrency(wants);
    document.getElementById('savingsAmount').textContent = formatCurrency(savings);

    const bar = document.getElementById('allocationBar');
    if (bar && bar.children.length >= 3) {
        bar.children[0].style.width = (strat.needs * 100) + '%';
        bar.children[1].style.width = (strat.wants * 100) + '%';
        bar.children[2].style.width = (strat.savings * 100) + '%';
    }

    const avgExpenses = getAvgMonthlyExpenses(AppState.transactions, profile.income);
    const months = avgExpenses > 0 ? profile.savings / avgExpenses : 0;
    document.getElementById('emergencyMonths').textContent = months.toFixed(1);
    const emergencyPct = Math.min((months / 6) * 100, 100);
    document.getElementById('emergencyPct').textContent = emergencyPct.toFixed(0) + '%';
    const emergencyBar = document.getElementById('emergencyBar');
    emergencyBar.style.width = emergencyPct + '%';
    if (months >= 6) emergencyBar.className = 'progress-fill progress-fill-success';
    else if (months >= 3) emergencyBar.className = 'progress-fill';
    else emergencyBar.className = 'progress-fill progress-fill-warning';
    document.getElementById('avgMonthlyExpense').textContent = formatCurrency(avgExpenses);
}

// ==================== GOALS ====================
async function addGoal() {
    const name = document.getElementById('goalName').value.trim();
    const target = parseFloat(document.getElementById('goalTarget').value);
    const current = parseFloat(document.getElementById('goalCurrent').value) || 0;
    const monthly = parseFloat(document.getElementById('goalMonthly').value) || 0;
    if (!name || !target || target <= 0) { showToast('Please enter goal name and valid target', 'error'); return; }
    if (current < 0 || current >= target) { showToast('Current amount must be between 0 and target', 'error'); return; }
    try {
        await GoalAPI.create({ name, target, current, monthly });
        await loadGoals();
        showToast('Goal added successfully');
        document.getElementById('goalName').value = '';
        document.getElementById('goalTarget').value = '';
        document.getElementById('goalCurrent').value = '';
        document.getElementById('goalMonthly').value = '';
    } catch (err) { showToast(err.message, 'error'); }
}

function renderGoals() {
    const container = document.getElementById('goalsList');
    if (AppState.goals.length === 0) {
        container.innerHTML = `<div class="empty-state"><i class="fas fa-bullseye" aria-hidden="true"></i><p>No goals yet. Create your first savings goal!</p></div>`;
        return;
    }
    container.innerHTML = AppState.goals.map(g => {
        const pct = Math.min((g.current / g.target) * 100, 100);
        const remaining = g.target - g.current;
        const isComplete = pct >= 100;
        return `
        <div class="goal-card">
            <div class="goal-header">
                <div class="goal-title">${escapeHtml(g.name)} ${isComplete ? '<span class="badge" style="background: rgba(16, 185, 129, 0.15); color: var(--success); margin-left: 0.5rem;">Complete</span>' : ''}</div>
                <button class="delete-btn" onclick="App.deleteGoal(${g.id})" aria-label="Delete goal ${escapeHtml(g.name)}">
                    <i class="fas fa-trash-alt" aria-hidden="true"></i>
                </button>
            </div>
            <div class="flex-between" style="margin-bottom: 0.5rem;">
                <span class="text-muted">${formatCurrency(g.current)} of ${formatCurrency(g.target)}</span>
                <span class="text-accent" style="font-weight: 700;">${pct.toFixed(1)}%</span>
            </div>
            <div class="progress-bar">
                <div class="progress-fill ${isComplete ? 'progress-fill-success' : ''}" style="width: ${pct}%"></div>
            </div>
            <div style="margin-top: 0.75rem; font-size: 0.875rem; color: var(--text-muted);">
                ${g.monthly > 0 && !isComplete ? `${formatCurrency(g.monthly)}/month · ${g.months} months to go · ${formatCurrency(remaining)} remaining` : isComplete ? 'Goal achieved! 🎉' : 'Add monthly contribution to see timeline'}
            </div>
        </div>`;
    }).join('');
}

async function deleteGoal(id) {
    if (!confirm('Delete this goal?')) return;
    try { await GoalAPI.delete(id); await loadGoals(); showToast('Goal removed'); }
    catch (err) { showToast(err.message, 'error'); }
}

// ==================== INVESTMENTS ====================
function renderInvestmentCards() {
    const { profile } = AppState;
    const recommendations = getInvestmentRecommendations(profile.risk_tolerance, profile.age);
    document.getElementById('riskBadge').textContent = capitalize(profile.risk_tolerance);
    document.getElementById('riskDescription').textContent = getRiskDescription(profile.risk_tolerance, profile.age);
    const alloc = recommendations.allocation;
    document.getElementById('pctStocks').textContent = alloc.stocks + '%';
    document.getElementById('pctBonds').textContent = alloc.bonds + '%';
    document.getElementById('pctEtfs').textContent = alloc.etfs + '%';
    document.getElementById('pctCrypto').textContent = alloc.crypto + '%';
    document.getElementById('allocStocks').style.width = alloc.stocks + '%';
    document.getElementById('allocBonds').style.width = alloc.bonds + '%';
    document.getElementById('allocEtfs').style.width = alloc.etfs + '%';
    document.getElementById('allocCrypto').style.width = alloc.crypto + '%';

    const container = document.getElementById('investmentCards');
    container.innerHTML = recommendations.products.map(p => `
        <div class="investment-card">
            <div class="investment-header">
                <div>
                    <div class="investment-type type-${escapeHtml(p.type)}">${escapeHtml(p.type)}</div>
                    <div style="font-weight: 700; margin-top: 0.5rem; font-size: 1.1rem; word-break: break-word;">${escapeHtml(p.name)}</div>
                </div>
                <div class="investment-return">${escapeHtml(p.return)}</div>
            </div>
            <p style="color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 1rem; line-height: 1.5;">${escapeHtml(p.description)}</p>
            <div class="flex-between" style="font-size: 0.875rem; flex-wrap: wrap; gap: 0.5rem;">
                <span class="text-muted">Risk Level</span>
                <div class="investment-risk" aria-label="Risk level ${p.risk} of 5">
                    ${[1,2,3,4,5].map(i => `<div class="risk-dot ${i <= p.risk ? (p.risk >= 4 ? 'high' : 'active') : ''}" aria-hidden="true"></div>`).join('')}
                </div>
            </div>
            <div class="flex-between" style="margin-top: 0.75rem; font-size: 0.875rem;">
                <span class="text-muted">Min. Investment</span>
                <span style="font-weight: 600;">${escapeHtml(p.min)}</span>
            </div>
        </div>
    `).join('');
}

function getInvestmentRecommendations(risk, age) {
    let allocation = { stocks: 40, bonds: 30, etfs: 20, crypto: 10 };
    let products = [];
    if (risk === 'conservative') {
        allocation = { stocks: 20, bonds: 50, etfs: 25, crypto: 5 };
        products = [
            { type: 'bond', name: 'U.S. Treasury Bonds (I-Bonds)', return: '~5-7%', description: 'Inflation-protected government bonds. Excellent for capital preservation with inflation hedging.', risk: 1, min: '$25' },
            { type: 'etf', name: 'VOO - S&P 500 Index', return: '~10% avg', description: 'Vanguard S&P 500 ETF. Lowest-cost way to own the entire U.S. stock market. Expense ratio: 0.03%.', risk: 3, min: '$1' },
            { type: 'bond', name: 'BND - Total Bond Market', return: '~4-5%', description: 'Vanguard Total Bond Market ETF. Diversified exposure to U.S. investment-grade bonds.', risk: 2, min: '$1' },
            { type: 'etf', name: 'VTI - Total Stock Market', return: '~10% avg', description: 'Vanguard Total Stock Market ETF. Owns virtually every publicly traded U.S. stock.', risk: 3, min: '$1' }
        ];
    } else if (risk === 'moderate') {
        allocation = { stocks: 50, bonds: 20, etfs: 20, crypto: 10 };
        products = [
            { type: 'etf', name: 'VTI - Total Stock Market', return: '~10% avg', description: 'Broad U.S. market exposure. Core holding for balanced portfolios.', risk: 3, min: '$1' },
            { type: 'etf', name: 'VXUS - International Stocks', return: '~8-9% avg', description: 'Vanguard Total International Stock ETF. Diversification outside the U.S.', risk: 3, min: '$1' },
            { type: 'stock', name: 'AAPL / MSFT / GOOGL', return: '~12-15%', description: 'Blue-chip tech giants with strong balance sheets. Consider via ETFs for diversification.', risk: 3, min: '$1' },
            { type: 'reit', name: 'VNQ - Real Estate ETF', return: '~6-8%', description: 'Vanguard Real Estate ETF. Exposure to commercial real estate with dividend income.', risk: 3, min: '$1' },
            { type: 'crypto', name: 'Bitcoin (BTC) - 5% max', return: 'High Volatility', description: 'Digital gold thesis. Allocate only what you can afford to lose completely.', risk: 5, min: '$10' }
        ];
    } else {
        allocation = { stocks: 60, bonds: 10, etfs: 15, crypto: 15 };
        products = [
            { type: 'stock', name: 'QQQ - Nasdaq-100', return: '~15% avg', description: 'Invesco QQQ Trust. Heavy tech exposure for aggressive growth. Higher volatility than S&P 500.', risk: 4, min: '$1' },
            { type: 'stock', name: 'TSLA / NVDA / AMD', return: 'High Growth', description: 'Disruptive innovation plays. High reward potential but significant volatility. Limit to 5% each.', risk: 5, min: '$1' },
            { type: 'etf', name: 'ARKK - Innovation ETF', return: 'High Volatility', description: 'ARK Innovation ETF. Active management in genomics, robotics, AI, and energy storage.', risk: 5, min: '$1' },
            { type: 'crypto', name: 'BTC + ETH Portfolio', return: 'Very High', description: '60% Bitcoin / 40% Ethereum. The crypto-native 60/40 portfolio. Extreme volatility warning.', risk: 5, min: '$10' },
            { type: 'reit', name: 'Individual REITs', return: '~8-10%', description: 'Direct real estate investment trusts like Realty Income (O) or Prologis (PLD).', risk: 3, min: '$100' }
        ];
    }
    const equityAllocation = Math.max(20, 100 - age);
    const currentEquity = allocation.stocks + allocation.etfs;
    const adjustment = equityAllocation - currentEquity;
    if (adjustment !== 0) {
        allocation.stocks = Math.max(0, allocation.stocks + adjustment * 0.6);
        allocation.etfs = Math.max(0, allocation.etfs + adjustment * 0.3);
        allocation.bonds = Math.max(0, allocation.bonds - adjustment * 0.5);
        allocation.crypto = Math.max(0, allocation.crypto - adjustment * 0.1);
        const total = allocation.stocks + allocation.bonds + allocation.etfs + allocation.crypto;
        if (total > 0) {
            allocation.stocks = Math.round((allocation.stocks / total) * 100);
            allocation.bonds = Math.round((allocation.bonds / total) * 100);
            allocation.etfs = Math.round((allocation.etfs / total) * 100);
            allocation.crypto = 100 - allocation.stocks - allocation.bonds - allocation.etfs;
        }
    }
    return { allocation, products };
}

function getRiskDescription(risk, age) {
    const horizon = Math.max(0, 65 - age);
    const equityPct = Math.max(20, 100 - age);
    if (risk === 'conservative') return `At age ${age} with a conservative profile, prioritize capital preservation. Focus on bonds, dividend stocks, and index funds. Your recommended equity allocation is approximately ${equityPct}%.`;
    if (risk === 'moderate') return `At age ${age} with a moderate profile, balance growth and stability. A ${equityPct}% equity allocation follows the "100 minus age" rule. Diversify across geographies and asset classes.`;
    return `At age ${age} with an aggressive profile and ${horizon}+ years to retirement, maximize growth. Accept higher volatility for superior long-term returns. Consider concentrated positions in disruptive technologies.`;
}

// ==================== EXPENSES ====================
async function addTransaction() {
    const date = document.getElementById('txDate').value;
    const desc = document.getElementById('txDesc').value.trim();
    const amount = parseFloat(document.getElementById('txAmount').value);
    const type = document.getElementById('txType').value;
    const category = document.getElementById('txCategory').value;
    const bucket = document.getElementById('txBucket').value;
    if (!date || !desc || !amount || amount <= 0) { showToast('Please fill all required fields', 'error'); return; }
    try {
        await TransactionAPI.create({ date, description: desc, amount, type, category, bucket });
        await loadTransactions();
        showToast('Transaction recorded');
        document.getElementById('txDesc').value = '';
        document.getElementById('txAmount').value = '';
        document.getElementById('txDate').value = new Date().toISOString().split('T')[0];
    } catch (err) { showToast(err.message, 'error'); }
}

async function addTransactionFromModal() {
    const date = document.getElementById('txModalDate').value;
    const desc = document.getElementById('txModalDesc').value.trim();
    const amount = parseFloat(document.getElementById('txModalAmount').value);
    const type = document.getElementById('txModalType').value;
    const category = document.getElementById('txModalCategory').value;
    const bucket = document.getElementById('txModalBucket').value;
    if (!date || !desc || !amount || amount <= 0) { showToast('Please fill all required fields', 'error'); return; }
    try {
        await TransactionAPI.create({ date, description: desc, amount, type, category, bucket });
        await loadTransactions();
        Modals.close('addTransactionModal');
        showToast('Transaction recorded');
        document.getElementById('txModalDesc').value = '';
        document.getElementById('txModalAmount').value = '';
        document.getElementById('txModalDate').value = new Date().toISOString().split('T')[0];
    } catch (err) { showToast(err.message, 'error'); }
}

function renderTransactions() {
    const tbody = document.getElementById('txTableBody');
    const empty = document.getElementById('txEmpty');
    const table = tbody.closest('table');
    tbody.innerHTML = '';
    if (AppState.transactions.length === 0) {
        empty.style.display = 'block';
        if (table) table.style.display = 'none';
        return;
    }
    empty.style.display = 'none';
    if (table) table.style.display = 'table';
    const sorted = [...AppState.transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
    sorted.forEach(tx => {
        const color = tx.type === 'income' ? 'text-success' : tx.type === 'investment' ? 'text-accent' : tx.type === 'debt_payment' ? 'text-warning' : 'text-danger';
        const sign = tx.type === 'income' ? '+' : '-';
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHtml(formatDate(tx.date))}</td>
            <td>${escapeHtml(tx.description || tx.desc)}</td>
            <td><span class="badge" style="background: var(--surface-hover);">${escapeHtml(tx.category)}</span></td>
            <td><span class="badge" style="background: var(--surface-hover);">${escapeHtml(tx.bucket)}</span></td>
            <td class="${color}" style="font-weight: 700; white-space: nowrap;">${sign}${formatCurrency(tx.amount)}</td>
            <td><span class="badge" style="background: var(--surface-hover);">${escapeHtml(tx.type)}</span></td>
            <td><button class="delete-btn" onclick="App.deleteTransaction(${tx.id})" aria-label="Delete"><i class="fas fa-trash-alt" aria-hidden="true"></i></button></td>
        `;
        tbody.appendChild(tr);
    });
    const thisMonthIncome = AppState.transactions.filter(t => t.type === 'income' && isThisMonth(t.date)).reduce((s, t) => s + t.amount, 0);
    const thisMonthExpense = AppState.transactions.filter(t => t.type === 'expense' && isThisMonth(t.date)).reduce((s, t) => s + t.amount, 0);
    const thisMonthInvested = AppState.transactions.filter(t => t.type === 'investment' && isThisMonth(t.date)).reduce((s, t) => s + t.amount, 0);
    const thisMonthDebtPaid = AppState.transactions.filter(t => t.type === 'debt_payment' && isThisMonth(t.date)).reduce((s, t) => s + t.amount, 0);
    document.getElementById('monthIncome').textContent = formatCurrency(thisMonthIncome);
    document.getElementById('monthExpense').textContent = formatCurrency(thisMonthExpense);
    document.getElementById('monthInvested').textContent = formatCurrency(thisMonthInvested);
    document.getElementById('monthDebtPaid').textContent = formatCurrency(thisMonthDebtPaid);
    updateTxBadge();
}

async function deleteTransaction(id) {
    if (!confirm('Delete this transaction?')) return;
    try { await TransactionAPI.delete(id); await loadTransactions(); showToast('Transaction deleted'); }
    catch (err) { showToast(err.message, 'error'); }
}

async function clearTransactions() {
    if (!confirm('Clear all transactions? This cannot be undone.')) return;
    try { await TransactionAPI.clearAll(); await loadTransactions(); showToast('All transactions cleared'); }
    catch (err) { showToast(err.message, 'error'); }
}

function updateTxBadge() {
    const badge = document.getElementById('txBadge');
    const count = AppState.transactions.length;
    if (count > 0) { badge.textContent = count > 99 ? '99+' : count; badge.classList.remove('hidden'); }
    else { badge.classList.add('hidden'); }
}

// ==================== DATA LOADING ====================
async function loadProfile() {
    try {
        const profile = await ProfileAPI.get();
        AppState.profile = {
            income: profile.income || 0,
            savings: profile.savings || 0,
            debt: profile.debt || 0,
            age: profile.age || 30,
            risk_tolerance: profile.risk_tolerance || 'moderate',
            allocation_strategy: profile.allocation_strategy || '502020'
        };
        document.getElementById('allocationStrategy').value = AppState.profile.allocation_strategy;
    } catch (err) { console.error('Load profile error:', err); }
}

async function loadTransactions() {
    try {
        AppState.transactions = await TransactionAPI.getAll();
        updateDashboard();
        updateBalanceSheet();
        renderTransactions();
    } catch (err) { console.error('Load transactions error:', err); }
}

async function loadGoals() {
    try {
        AppState.goals = await GoalAPI.getAll();
        renderGoals();
    } catch (err) { console.error('Load goals error:', err); }
}

async function updateProfile(profile) {
    try {
        await ProfileAPI.update(profile);
        await loadProfile();
        updateAll();
        showToast('Profile updated');
    } catch (err) { showToast(err.message, 'error'); }
}

function updateAll() {
    updateDashboard();
    updateBalanceSheet();
    renderTransactions();
    renderGoals();
}

// ==================== SETUP ====================
async function initializeProfile() {
    const income = parseFloat(document.getElementById('setupIncome').value);
    const savings = parseFloat(document.getElementById('setupSavings').value) || 0;
    const debt = parseFloat(document.getElementById('setupDebt').value) || 0;
    const age = parseInt(document.getElementById('setupAge').value) || 30;
    if (!income || income <= 0) { showToast('Please enter a valid monthly income', 'error'); document.getElementById('setupIncome').focus(); return; }
    try {
        await ProfileAPI.update({ income, savings, debt, age, risk_tolerance: AppState.profile.risk_tolerance, allocation_strategy: '502020' });
        await loadProfile();
        Modals.close('setupModal');
        document.getElementById('app').style.display = 'grid';
        document.getElementById('mobileNav').style.display = 'flex';
        initSections();
        updateAll();
        showToast('Welcome to WealthOS! Your profile is ready.');
    } catch (err) { showToast(err.message, 'error'); }
}

// ==================== EXPORT / RESET ====================
async function exportData() {
    const data = { profile: AppState.profile, transactions: AppState.transactions, goals: AppState.goals, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wealthOS_export_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Data exported successfully');
}

async function resetAll() {
    if (!confirm('Reset all data? This will erase your profile, transactions, and goals. This cannot be undone.')) return;
    try {
        await ProfileAPI.reset();
        Object.keys(AppState.charts).forEach(key => destroyChart(key));
        AppState.profile = { income: 0, savings: 0, debt: 0, age: 30, risk_tolerance: 'moderate', allocation_strategy: '502020' };
        AppState.transactions = [];
        AppState.goals = [];
        document.getElementById('app').style.display = 'none';
        document.getElementById('mobileNav').style.display = 'none';
        Modals.open('setupModal');
        showToast('All data has been reset');
    } catch (err) { showToast(err.message, 'error'); }
}

// ==================== EVENT LISTENERS ====================
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-item, .mobile-nav-item').forEach(btn => {
        btn.addEventListener('click', () => showSection(btn.dataset.section));
    });

    // Setup form
    document.getElementById('setupForm').addEventListener('submit', (e) => { e.preventDefault(); initializeProfile(); });

    // Risk selection
    document.querySelectorAll('.risk-option').forEach(opt => {
        opt.addEventListener('click', () => {
            document.querySelectorAll('.risk-option').forEach(o => { o.classList.remove('selected'); o.setAttribute('aria-checked', 'false'); });
            opt.classList.add('selected');
            opt.setAttribute('aria-checked', 'true');
            AppState.profile.risk_tolerance = opt.dataset.risk;
        });
        opt.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); opt.click(); }
        });
    });

    // Transaction forms
    document.getElementById('txForm').addEventListener('submit', (e) => { e.preventDefault(); addTransaction(); });
    document.getElementById('txModalForm').addEventListener('submit', (e) => { e.preventDefault(); addTransactionFromModal(); });

    // Goal form
    document.getElementById('goalForm').addEventListener('submit', (e) => { e.preventDefault(); addGoal(); });

    // Simulator
    document.getElementById('simForm').addEventListener('submit', (e) => { e.preventDefault(); runSimulation(); });

    // Debt calculator
    document.getElementById('debtForm').addEventListener('submit', (e) => { e.preventDefault(); calculateDebt(); });

    // Allocation strategy
    document.getElementById('allocationStrategy').addEventListener('change', async () => {
        AppState.profile.allocation_strategy = document.getElementById('allocationStrategy').value;
        try { await ProfileAPI.update({ allocation_strategy: AppState.profile.allocation_strategy }); updateBalanceSheet(); showToast('Allocation strategy updated'); }
        catch (err) { showToast(err.message, 'error'); }
    });

    // Clear transactions
    document.getElementById('clearTxBtn').addEventListener('click', clearTransactions);

    // Modal close on escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay.active').forEach(modal => {
                if (modal.id !== 'setupModal') modal.classList.remove('active');
            });
        }
    });

    // Modal close on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay && overlay.id !== 'setupModal') overlay.classList.remove('active');
        });
    });
}

// ==================== INIT ====================
async function init() {
    initAuth();
    const user = getUser();
    if (!user) {
        document.getElementById('authScreen').classList.remove('hidden');
        return;
    }
    document.getElementById('authScreen').classList.add('hidden');
    document.getElementById('userName').textContent = user.username;
    document.getElementById('userAvatar').textContent = user.username.charAt(0).toUpperCase();

    try {
        await loadProfile();
        await loadTransactions();
        await loadGoals();

        if (!AppState.profile.income || AppState.profile.income <= 0) {
            Modals.open('setupModal');
        } else {
            document.getElementById('app').style.display = 'grid';
            document.getElementById('mobileNav').style.display = 'flex';
            initSections();
            updateAll();
        }
        setupEventListeners();
    } catch (err) {
        console.error('Init error:', err);
        showToast('Failed to load data', 'error');
    }
}

// Auth success handler
window.addEventListener('auth:success', async () => {
    document.getElementById('authScreen').classList.add('hidden');
    const user = getUser();
    document.getElementById('userName').textContent = user.username;
    document.getElementById('userAvatar').textContent = user.username.charAt(0).toUpperCase();
    await loadProfile();
    await loadTransactions();
    await loadGoals();
    if (!AppState.profile.income || AppState.profile.income <= 0) {
        Modals.open('setupModal');
    } else {
        document.getElementById('app').style.display = 'grid';
        document.getElementById('mobileNav').style.display = 'flex';
        initSections();
        updateAll();
    }
    setupEventListeners();
});

// Default dates
const today = new Date().toISOString().split('T')[0];
document.querySelectorAll('input[type="date"]').forEach(input => { if (!input.value) input.value = today; });

// Expose to window for inline onclick handlers
window.App = {
    auth: { logout },
    modals: Modals,
    deleteGoal,
    deleteTransaction,
    exportData,
    resetAll
};

init();
