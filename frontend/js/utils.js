export function formatCurrency(amount) {
    if (amount === undefined || amount === null || isNaN(amount)) return '$0.00';
    const abs = Math.abs(amount);
    return (amount < 0 ? '-' : '') + '$' + abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatDate(dateStr) {
    if (!dateStr) return '';
    try {
        return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
        return dateStr;
    }
}

export function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    const div = document.createElement('div');
    div.textContent = String(text);
    return div.innerHTML;
}

export function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

export function getCurrentMonth() {
    return new Date().toISOString().slice(0, 7);
}

export function getPreviousMonth() {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 7);
}

export function getLast6Months() {
    const months = [];
    for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        months.push(d.toISOString().slice(0, 7));
    }
    return months;
}

export function isThisMonth(dateStr) {
    if (!dateStr) return false;
    return dateStr.startsWith(getCurrentMonth());
}

export function getMonthlyTotal(transactions, monthStr, type) {
    return transactions
        .filter(t => t.date.startsWith(monthStr) && t.type === type)
        .reduce((s, t) => s + t.amount, 0);
}

export function getAvgMonthlyExpenses(transactions, fallbackIncome) {
    const expenses = transactions.filter(t => t.type === 'expense');
    if (expenses.length === 0) return fallbackIncome * 0.5;
    const total = expenses.reduce((s, t) => s + t.amount, 0);
    const uniqueMonths = new Set(expenses.map(t => t.date.slice(0, 7))).size;
    return uniqueMonths > 0 ? total / uniqueMonths : total;
}

export function getAllocation(income, strategy) {
    const strat = { needs: 0.5, wants: 0.3, savings: 0.2, ...strategy };
    return [income * strat.needs, income * strat.wants, income * strat.savings];
}

export function calculateHealthScore(profile, transactions) {
    let score = 50;
    const avgExpenses = getAvgMonthlyExpenses(transactions, profile.income);
    const monthlySavings = transactions
        .filter(t => (t.type === 'investment' || t.category === 'savings') && isThisMonth(t.date))
        .reduce((s, t) => s + t.amount, 0);
    const totalMonthlyIncome = profile.income + transactions
        .filter(t => t.type === 'income' && isThisMonth(t.date))
        .reduce((s, t) => s + t.amount, 0);
    const savingsRate = totalMonthlyIncome > 0 ? (monthlySavings / totalMonthlyIncome * 100) : 0;
    const emergencyMonths = avgExpenses > 0 ? profile.savings / avgExpenses : 0;
    const debtToIncome = profile.income > 0 ? profile.debt / profile.income : 0;

    if (savingsRate >= 30) score += 25;
    else if (savingsRate >= 20) score += 20;
    else if (savingsRate >= 15) score += 15;
    else if (savingsRate >= 10) score += 10;
    else if (savingsRate > 0) score += 5;

    if (emergencyMonths >= 6) score += 25;
    else if (emergencyMonths >= 3) score += 20;
    else if (emergencyMonths >= 1) score += 10;

    if (profile.debt <= 0) score += 25;
    else if (debtToIncome < 3) score += 20;
    else if (debtToIncome < 6) score += 15;
    else if (debtToIncome < 12) score += 10;

    return Math.min(100, Math.max(0, score));
}

export function calculateNetWorth(profile, transactions) {
    const totalInvested = transactions
        .filter(t => t.type === 'investment')
        .reduce((sum, t) => sum + t.amount, 0);
    const totalDebtPaid = transactions
        .filter(t => t.type === 'debt_payment')
        .reduce((sum, t) => sum + t.amount, 0);
    const totalAssets = profile.savings + totalInvested;
    const totalLiabilities = Math.max(0, profile.debt - totalDebtPaid);
    return totalAssets - totalLiabilities;
}
