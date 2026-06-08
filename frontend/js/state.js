export const AppState = {
    profile: {
        income: 0,
        savings: 0,
        debt: 0,
        age: 30,
        risk_tolerance: 'moderate',
        allocation_strategy: '502020'
    },
    transactions: [],
    goals: [],
    charts: {},
    currentSection: 'dashboard',
    user: null
};

export const ALLOCATION_STRATEGIES = {
    '502020': { needs: 0.5, wants: 0.3, savings: 0.2, label: '50/30/20 — Classic' },
    '702010': { needs: 0.7, wants: 0.2, savings: 0.1, label: '70/20/10 — Aggressive Savings' },
    '604030': { needs: 0.6, wants: 0.4, savings: 0.0, label: '60/40/0 — Debt Focus' }
};

export const SECTION_TITLES = {
    dashboard: ['Financial Dashboard', 'Overview of your financial position'],
    balance: ['Balance Sheet', 'Asset allocation and emergency fund'],
    goals: ['Savings Goals', 'Track and achieve your financial targets'],
    invest: ['Investment Advisor', 'Personalized recommendations based on your profile'],
    simulate: ['Portfolio Simulator', 'Project your wealth over time'],
    debt: ['Debt Strategy', 'Optimize your debt payoff plan'],
    expenses: ['Expense Tracker', 'Record and categorize transactions']
};

export function setState(updates) {
    Object.assign(AppState, updates);
}
