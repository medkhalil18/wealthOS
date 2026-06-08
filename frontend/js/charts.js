import { AppState } from './state.js';
import { formatCurrency, getLast6Months, getCurrentMonth, getPreviousMonth, getMonthlyTotal } from './utils.js';

export function destroyChart(key) {
    if (AppState.charts[key]) {
        AppState.charts[key].destroy();
        delete AppState.charts[key];
    }
}

export function updateDashboardCharts() {
    destroyChart('asset');
    destroyChart('cashFlow');

    const { profile, transactions } = AppState;
    const cash = profile.savings;
    const invested = transactions.filter(t => t.type === 'investment').reduce((s, t) => s + t.amount, 0);
    const remainingDebt = Math.max(0, profile.debt - transactions.filter(t => t.type === 'debt_payment').reduce((s, t) => s + t.amount, 0));

    const ctx = document.getElementById('assetChart');
    if (ctx) {
        AppState.charts.asset = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Cash/Savings', 'Investments', 'Remaining Debt'],
                datasets: [{
                    data: [cash, invested, remainingDebt],
                    backgroundColor: ['#3b82f6', '#10b981', '#ef4444'],
                    borderWidth: 0,
                    hoverOffset: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#9ca3af', padding: 15, usePointStyle: true, pointStyle: 'circle' }
                    },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                                const pct = total > 0 ? ((ctx.raw / total) * 100).toFixed(1) : 0;
                                return `${ctx.label}: ${formatCurrency(ctx.raw)} (${pct}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    const ctx2 = document.getElementById('cashFlowChart');
    if (ctx2) {
        const months = getLast6Months();
        const incomeData = months.map(m => getMonthlyTotal(transactions, m, 'income') + profile.income);
        const expenseData = months.map(m => getMonthlyTotal(transactions, m, 'expense'));

        AppState.charts.cashFlow = new Chart(ctx2, {
            type: 'bar',
            data: {
                labels: months.map(m => {
                    const [year, month] = m.split('-');
                    return new Date(parseInt(year), parseInt(month) - 1).toLocaleString('default', { month: 'short' });
                }),
                datasets: [
                    { label: 'Income', data: incomeData, backgroundColor: '#10b981', borderRadius: 6, barPercentage: 0.7 },
                    { label: 'Expenses', data: expenseData, backgroundColor: '#ef4444', borderRadius: 6, barPercentage: 0.7 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#9ca3af', usePointStyle: true } },
                    tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.raw)}` } }
                },
                scales: {
                    x: { ticks: { color: '#9ca3af' }, grid: { color: '#1f2937' } },
                    y: { ticks: { color: '#9ca3af', callback: v => '$' + (v >= 1000 ? (v/1000).toFixed(1) + 'k' : v.toLocaleString()) }, grid: { color: '#1f2937' } }
                }
            }
        });
    }
}

export function updateNetWorthChart() {
    destroyChart('netWorth');
    const ctx = document.getElementById('netWorthChart');
    if (!ctx) return;

    const { profile, transactions } = AppState;
    const labels = [];
    const data = [];

    for (let i = 11; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        const monthStr = d.toISOString().slice(0, 7);
        labels.push(d.toLocaleString('default', { month: 'short' }));

        const invested = transactions.filter(t => t.type === 'investment' && t.date <= monthStr + '-31').reduce((s, t) => s + t.amount, 0);
        const debtPaid = transactions.filter(t => t.type === 'debt_payment' && t.date <= monthStr + '-31').reduce((s, t) => s + t.amount, 0);
        data.push((profile.savings + invested) - Math.max(0, profile.debt - debtPaid));
    }

    AppState.charts.netWorth = new Chart(ctx, {
        type: 'line',
        data: { labels, datasets: [{
            label: 'Net Worth',
            data,
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            fill: true,
            tension: 0.4,
            pointRadius: 4,
            pointBackgroundColor: '#3b82f6',
            pointBorderColor: '#1f2937',
            pointBorderWidth: 2
        }] },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => `Net Worth: ${formatCurrency(ctx.raw)}` } } },
            scales: {
                x: { ticks: { color: '#9ca3af' }, grid: { color: '#1f2937' } },
                y: { ticks: { color: '#9ca3af', callback: v => '$' + (v >= 1000 ? (v/1000).toFixed(1) + 'k' : v.toLocaleString()) }, grid: { color: '#1f2937' } }
            }
        }
    });
}

export function runSimulation() {
    const initial = parseFloat(document.getElementById('simInitial').value) || 0;
    const monthly = parseFloat(document.getElementById('simMonthly').value) || 0;
    const rate = parseFloat(document.getElementById('simReturn').value) || 8;
    const years = parseInt(document.getElementById('simYears').value) || 20;

    const monthlyRate = rate / 100 / 12;
    const months = years * 12;
    let futureValue = initial;
    const labels = [];
    const data = [];
    const investedData = [];

    for (let i = 0; i <= months; i++) {
        futureValue = futureValue * (1 + monthlyRate) + monthly;
        if (i % 12 === 0) {
            labels.push('Year ' + (i / 12));
            data.push(futureValue);
            investedData.push(initial + (monthly * i));
        }
    }

    const totalInvested = initial + (monthly * months);
    const growth = futureValue - totalInvested;

    document.getElementById('simResult').textContent = formatCurrency(futureValue);
    document.getElementById('simInvested').textContent = formatCurrency(totalInvested);
    document.getElementById('simGrowth').textContent = formatCurrency(growth);

    destroyChart('sim');
    const ctx = document.getElementById('simChart');
    if (!ctx) return;

    AppState.charts.sim = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                { label: 'Portfolio Value', data, borderColor: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.1)', fill: true, tension: 0.4, pointRadius: 3, pointHoverRadius: 6 },
                { label: 'Total Invested', data: investedData, borderColor: '#10b981', borderDash: [5, 5], fill: false, pointRadius: 0, pointHoverRadius: 4 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { labels: { color: '#9ca3af', usePointStyle: true } },
                tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.raw)}` } }
            },
            scales: {
                x: { ticks: { color: '#9ca3af' }, grid: { color: '#1f2937' } },
                y: { ticks: { color: '#9ca3af', callback: v => '$' + (v >= 1000000 ? (v/1000000).toFixed(1) + 'M' : v >= 1000 ? (v/1000).toFixed(0) + 'k' : v.toLocaleString()) }, grid: { color: '#1f2937' } }
            }
        }
    });
}

export function calculateDebt() {
    const principal = parseFloat(document.getElementById('debtTotal').value) || 0;
    const rate = parseFloat(document.getElementById('debtRate').value) || 0;
    const payment = parseFloat(document.getElementById('debtPayment').value) || 0;

    if (principal <= 0 || payment <= 0) return;

    const monthlyRate = rate / 100 / 12;

    if (monthlyRate > 0 && payment <= principal * monthlyRate) {
        document.getElementById('debtMonths').textContent = '∞';
        document.getElementById('debtInterest').textContent = '∞';
        document.getElementById('debtTotalCost').textContent = '∞';
        destroyChart('debt');
        return;
    }

    let balance = principal;
    let months = 0;
    let totalInterest = 0;

    while (balance > 0.01 && months < 600) {
        const interest = balance * monthlyRate;
        totalInterest += interest;
        balance -= (payment - interest);
        if (balance < 0) balance = 0;
        months++;
    }

    document.getElementById('debtMonths').textContent = months;
    document.getElementById('debtInterest').textContent = formatCurrency(totalInterest);
    document.getElementById('debtTotalCost').textContent = formatCurrency(principal + totalInterest);

    destroyChart('debt');
    const ctx = document.getElementById('debtChart');
    if (!ctx) return;

    const chartData = [];
    const chartLabels = [];
    const sampleInterval = months > 60 ? 6 : 1;
    let runningBalance = principal;

    for (let i = 0; i <= months; i++) {
        if (i % sampleInterval === 0 || i === months) {
            chartLabels.push(i <= 12 ? `Mo ${i}` : `Mo ${i}`);
            chartData.push(runningBalance);
        }
        const interest = runningBalance * monthlyRate;
        runningBalance = Math.max(0, runningBalance - (payment - interest));
    }

    AppState.charts.debt = new Chart(ctx, {
        type: 'line',
        data: { labels: chartLabels, datasets: [{
            label: 'Remaining Balance',
            data: chartData,
            borderColor: '#ef4444',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            fill: true,
            tension: 0.4,
            pointRadius: 2,
            pointHoverRadius: 5
        }] },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => `Balance: ${formatCurrency(ctx.raw)}` } } },
            scales: {
                x: { ticks: { color: '#9ca3af', maxTicksLimit: 12 }, grid: { color: '#1f2937' } },
                y: { ticks: { color: '#9ca3af', callback: v => '$' + (v >= 1000 ? (v/1000).toFixed(1) + 'k' : v.toLocaleString()) }, grid: { color: '#1f2937' } }
            }
        }
    });
}
