import { escapeHtml, formatCurrency } from './utils.js';

export function getDashboardHTML() {
    return `
    <div class="card-grid">
        <div class="card">
            <div class="card-header">
                <div class="card-title">Net Worth</div>
                <i class="fas fa-gem text-accent" aria-hidden="true"></i>
            </div>
            <div class="card-value text-accent" id="dashNetWorth">$0.00</div>
            <div class="card-delta delta-positive" id="dashNetWorthDelta">
                <i class="fas fa-arrow-up" aria-hidden="true"></i> <span id="dashNetWorthPct">0.0%</span> vs last month
            </div>
        </div>
        <div class="card">
            <div class="card-header">
                <div class="card-title">Total Assets</div>
                <i class="fas fa-piggy-bank text-success" aria-hidden="true"></i>
            </div>
            <div class="card-value text-success" id="dashAssets">$0.00</div>
            <div class="text-secondary" style="font-size: 0.875rem; margin-top: 0.5rem;">Cash + Investments</div>
        </div>
        <div class="card">
            <div class="card-header">
                <div class="card-title">Total Liabilities</div>
                <i class="fas fa-credit-card text-danger" aria-hidden="true"></i>
            </div>
            <div class="card-value text-danger" id="dashLiabilities">$0.00</div>
            <div class="text-secondary" style="font-size: 0.875rem; margin-top: 0.5rem;">Debt remaining to payoff</div>
        </div>
        <div class="card">
            <div class="card-header">
                <div class="card-title">Monthly Savings Rate</div>
                <i class="fas fa-percentage text-warning" aria-hidden="true"></i>
            </div>
            <div class="card-value text-warning" id="dashSavingsRate">0.0%</div>
            <div class="progress-container">
                <div class="progress-header">
                    <span class="text-muted">Target: 20%</span>
                    <span class="text-muted" id="savingsRateText">0.0%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" id="savingsRateBar" style="width: 0%"></div>
                </div>
            </div>
        </div>
    </div>

    <div class="card-grid card-grid-3-1">
        <div class="card">
            <div class="card-header"><div class="card-title">Asset Allocation</div></div>
            <div class="chart-container">
                <canvas id="assetChart" aria-label="Asset allocation doughnut chart"></canvas>
            </div>
        </div>
        <div class="card">
            <div class="card-header"><div class="card-title">Quick Insights</div></div>
            <div id="insightsContainer">
                <div class="empty-state" style="padding: 1.5rem;">
                    <i class="fas fa-lightbulb" aria-hidden="true"></i>
                    <p>Complete your profile to see personalized insights.</p>
                </div>
            </div>
        </div>
    </div>

    <div class="card">
        <div class="card-header"><div class="card-title">Monthly Cash Flow</div></div>
        <div class="chart-container">
            <canvas id="cashFlowChart" aria-label="Monthly cash flow bar chart"></canvas>
        </div>
    </div>`;
}

export function getBalanceHTML() {
    return `
    <div class="card-grid card-grid-2">
        <div class="card">
            <div class="card-header"><div class="card-title">Current Allocation</div></div>
            <div style="margin: 1.5rem 0;">
                <div class="allocation-bar" id="allocationBar">
                    <div class="allocation-segment" style="width: 50%; background: var(--accent);" title="Needs"></div>
                    <div class="allocation-segment" style="width: 30%; background: var(--purple);" title="Wants"></div>
                    <div class="allocation-segment" style="width: 20%; background: var(--success);" title="Savings"></div>
                </div>
                <div class="flex-between flex-between-wrap" style="margin-top: 1rem; gap: 1rem;">
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <div style="width: 12px; height: 12px; border-radius: 50%; background: var(--accent); flex-shrink: 0;"></div>
                        <span style="font-size: 0.875rem;">Needs</span>
                        <span class="text-muted" style="font-size: 0.875rem;" id="needsAmount">$0.00</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <div style="width: 12px; height: 12px; border-radius: 50%; background: var(--purple); flex-shrink: 0;"></div>
                        <span style="font-size: 0.875rem;">Wants</span>
                        <span class="text-muted" style="font-size: 0.875rem;" id="wantsAmount">$0.00</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <div style="width: 12px; height: 12px; border-radius: 50%; background: var(--success); flex-shrink: 0;"></div>
                        <span style="font-size: 0.875rem;">Savings</span>
                        <span class="text-muted" style="font-size: 0.875rem;" id="savingsAmount">$0.00</span>
                    </div>
                </div>
            </div>
            <div class="form-group" style="margin-top: 1rem;">
                <label for="allocationStrategy">Adjust Allocation Strategy</label>
                <select id="allocationStrategy">
                    <option value="502020">50/30/20 — Classic (Needs/Wants/Savings)</option>
                    <option value="702010">70/20/10 — Aggressive Savings</option>
                    <option value="604030">60/40/0 — Zero Savings (Debt Focus)</option>
                </select>
            </div>
        </div>
        <div class="card">
            <div class="card-header"><div class="card-title">Emergency Fund Status</div></div>
            <div style="text-align: center; padding: 1rem;">
                <div style="font-size: 3rem; font-weight: 800; color: var(--accent); line-height: 1;" id="emergencyMonths">0.0</div>
                <div style="color: var(--text-muted); margin-top: 0.5rem;">Months of expenses covered</div>
            </div>
            <div class="progress-container">
                <div class="progress-header">
                    <span class="text-muted">Target: 6 months</span>
                    <span class="text-muted" id="emergencyPct">0%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" id="emergencyBar" style="width: 0%"></div>
                </div>
            </div>
            <p style="margin-top: 1rem; font-size: 0.875rem; color: var(--text-secondary);">
                Based on your average monthly expenses of <span id="avgMonthlyExpense" class="text-accent">$0.00</span>
            </p>
        </div>
    </div>
    <div class="card">
        <div class="card-header"><div class="card-title">Net Worth History</div></div>
        <div class="chart-container">
            <canvas id="netWorthChart" aria-label="Net worth history line chart"></canvas>
        </div>
    </div>`;
}

export function getGoalsHTML() {
    return `
    <div class="card-grid card-grid-2">
        <div>
            <div class="card" style="margin-bottom: 1.25rem;">
                <div class="card-header"><div class="card-title">Create Savings Goal</div></div>
                <form id="goalForm">
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="goalName">Goal Name <span class="text-danger">*</span></label>
                            <input type="text" id="goalName" placeholder="e.g. Emergency Fund" required maxlength="50">
                        </div>
                        <div class="form-group">
                            <label for="goalTarget">Target Amount ($) <span class="text-danger">*</span></label>
                            <input type="number" id="goalTarget" placeholder="10000" step="0.01" min="0.01" required>
                        </div>
                        <div class="form-group">
                            <label for="goalCurrent">Current Saved ($)</label>
                            <input type="number" id="goalCurrent" placeholder="0" step="0.01" min="0">
                        </div>
                        <div class="form-group">
                            <label for="goalMonthly">Monthly Contribution ($)</label>
                            <input type="number" id="goalMonthly" placeholder="500" step="0.01" min="0">
                        </div>
                    </div>
                    <button type="submit" class="btn btn-primary" style="margin-top: 1rem; width: 100%;">
                        <i class="fas fa-plus" aria-hidden="true"></i> Add Goal
                    </button>
                </form>
            </div>
        </div>
        <div>
            <div class="card">
                <div class="card-header"><div class="card-title">Goal Summary</div></div>
                <div id="goalsList">
                    <div class="empty-state">
                        <i class="fas fa-bullseye" aria-hidden="true"></i>
                        <p>No goals yet. Create your first savings goal!</p>
                    </div>
                </div>
            </div>
        </div>
    </div>`;
}

export function getInvestHTML() {
    return `
    <div class="card" style="margin-bottom: 1.5rem;">
        <div class="card-header">
            <div class="card-title">Your Investment Profile</div>
            <span class="badge" style="background: rgba(59, 130, 246, 0.15); color: var(--accent);" id="riskBadge">Moderate</span>
        </div>
        <p style="color: var(--text-secondary); margin-bottom: 1rem;" id="riskDescription"></p>
        <div class="allocation-bar" style="height: 16px; border-radius: 8px;">
            <div class="allocation-segment" id="allocStocks" style="width: 40%; background: var(--accent);" title="Stocks"></div>
            <div class="allocation-segment" id="allocBonds" style="width: 30%; background: var(--success);" title="Bonds"></div>
            <div class="allocation-segment" id="allocEtfs" style="width: 20%; background: var(--purple);" title="ETFs"></div>
            <div class="allocation-segment" id="allocCrypto" style="width: 10%; background: var(--pink);" title="Alternative"></div>
        </div>
        <div class="flex-between flex-between-wrap" style="margin-top: 1rem; gap: 1rem;">
            <div><span style="color: var(--accent); font-weight: 700;" id="pctStocks">40%</span> <span class="text-muted">Stocks</span></div>
            <div><span style="color: var(--success); font-weight: 700;" id="pctBonds">30%</span> <span class="text-muted">Bonds</span></div>
            <div><span style="color: var(--purple); font-weight: 700;" id="pctEtfs">20%</span> <span class="text-muted">ETFs</span></div>
            <div><span style="color: var(--pink); font-weight: 700;" id="pctCrypto">10%</span> <span class="text-muted">Alternative</span></div>
        </div>
    </div>
    <div class="card-grid" id="investmentCards"></div>
    <div class="card" style="margin-top: 1.5rem;">
        <div class="card-header"><div class="card-title">Recommended Reading</div></div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem;">
            <div class="insight-card">
                <div class="insight-icon"><i class="fas fa-book" aria-hidden="true"></i></div>
                <div class="insight-content">
                    <h4>The Intelligent Investor</h4>
                    <p>Benjamin Graham's classic on value investing. Essential for understanding market psychology and margin of safety.</p>
                </div>
            </div>
            <div class="insight-card">
                <div class="insight-icon"><i class="fas fa-chart-pie" aria-hidden="true"></i></div>
                <div class="insight-content">
                    <h4>A Random Walk Down Wall Street</h4>
                    <p>Burton Malkiel's guide to efficient market hypothesis and why index funds outperform most active managers.</p>
                </div>
            </div>
            <div class="insight-card">
                <div class="insight-icon"><i class="fas fa-coins" aria-hidden="true"></i></div>
                <div class="insight-content">
                    <h4>The Little Book of Common Sense Investing</h4>
                    <p>John Bogle's manifesto on low-cost index fund investing and building wealth through patience.</p>
                </div>
            </div>
        </div>
    </div>`;
}

export function getSimulateHTML() {
    return `
    <div class="card-grid card-grid-2">
        <div class="card">
            <div class="card-header"><div class="card-title">Portfolio Simulator</div></div>
            <form id="simForm">
                <div class="form-grid">
                    <div class="form-group">
                        <label for="simInitial">Initial Investment ($)</label>
                        <input type="number" id="simInitial" value="10000" step="100" min="0" required>
                    </div>
                    <div class="form-group">
                        <label for="simMonthly">Monthly Contribution ($)</label>
                        <input type="number" id="simMonthly" value="500" step="50" min="0" required>
                    </div>
                    <div class="form-group">
                        <label for="simReturn">Annual Return Rate (%)</label>
                        <input type="number" id="simReturn" value="8" step="0.5" min="0" max="50" required>
                    </div>
                    <div class="form-group">
                        <label for="simYears">Time Horizon (Years)</label>
                        <input type="number" id="simYears" value="20" step="1" min="1" max="50" required>
                    </div>
                </div>
                <button type="submit" class="btn btn-primary" style="margin-top: 1rem; width: 100%;">
                    <i class="fas fa-play" aria-hidden="true"></i> Run Simulation
                </button>
            </form>
        </div>
        <div class="card">
            <div class="card-header"><div class="card-title">Projected Outcome</div></div>
            <div class="simulator-result">
                <div style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 0.5rem;">Estimated Portfolio Value</div>
                <div class="simulator-big" id="simResult">$0.00</div>
                <div style="margin-top: 1rem; font-size: 0.875rem; color: var(--text-secondary);">
                    Total Invested: <span id="simInvested" class="text-accent">$0.00</span> · 
                    Growth: <span id="simGrowth" class="text-success">$0.00</span>
                </div>
            </div>
        </div>
    </div>
    <div class="card" style="margin-top: 1.5rem;">
        <div class="card-header"><div class="card-title">Growth Projection</div></div>
        <div class="chart-container">
            <canvas id="simChart" aria-label="Portfolio growth projection chart"></canvas>
        </div>
    </div>`;
}

export function getDebtHTML() {
    return `
    <div class="card-grid card-grid-2">
        <div class="card">
            <div class="card-header"><div class="card-title">Debt Payoff Calculator</div></div>
            <form id="debtForm">
                <div class="form-grid">
                    <div class="form-group">
                        <label for="debtTotal">Total Debt ($) <span class="text-danger">*</span></label>
                        <input type="number" id="debtTotal" value="5000" step="0.01" min="0.01" required>
                    </div>
                    <div class="form-group">
                        <label for="debtRate">Annual Interest Rate (%) <span class="text-danger">*</span></label>
                        <input type="number" id="debtRate" value="18" step="0.1" min="0" max="100" required>
                    </div>
                    <div class="form-group">
                        <label for="debtPayment">Monthly Payment ($) <span class="text-danger">*</span></label>
                        <input type="number" id="debtPayment" value="300" step="10" min="1" required>
                    </div>
                </div>
                <button type="submit" class="btn btn-primary" style="margin-top: 1rem; width: 100%;">
                    <i class="fas fa-calculator" aria-hidden="true"></i> Calculate Payoff
                </button>
            </form>
        </div>
        <div class="card">
            <div class="card-header"><div class="card-title">Payoff Summary</div></div>
            <div style="display: flex; flex-direction: column; gap: 1.25rem;">
                <div>
                    <div class="text-muted" style="font-size: 0.875rem;">Months to Payoff</div>
                    <div class="card-value" style="font-size: 1.5rem;" id="debtMonths">0</div>
                </div>
                <div>
                    <div class="text-muted" style="font-size: 0.875rem;">Total Interest Paid</div>
                    <div class="card-value text-danger" style="font-size: 1.5rem;" id="debtInterest">$0.00</div>
                </div>
                <div>
                    <div class="text-muted" style="font-size: 0.875rem;">Total Cost</div>
                    <div class="card-value" style="font-size: 1.5rem;" id="debtTotalCost">$0.00</div>
                </div>
            </div>
        </div>
    </div>
    <div class="card" style="margin-top: 1.5rem;">
        <div class="card-header"><div class="card-title">Debt Payoff Timeline</div></div>
        <div class="chart-container">
            <canvas id="debtChart" aria-label="Debt payoff timeline chart"></canvas>
        </div>
    </div>`;
}

export function getExpensesHTML() {
    return `
    <div class="card-grid card-grid-2">
        <div class="card">
            <div class="card-header"><div class="card-title">Add Transaction</div></div>
            <form id="txForm">
                <div class="form-grid">
                    <div class="form-group">
                        <label for="txDate">Date <span class="text-danger">*</span></label>
                        <input type="date" id="txDate" required>
                    </div>
                    <div class="form-group">
                        <label for="txDesc">Description <span class="text-danger">*</span></label>
                        <input type="text" id="txDesc" placeholder="e.g. Grocery shopping" required maxlength="100">
                    </div>
                    <div class="form-group">
                        <label for="txAmount">Amount ($) <span class="text-danger">*</span></label>
                        <input type="number" id="txAmount" placeholder="0.00" step="0.01" min="0.01" required>
                    </div>
                    <div class="form-group">
                        <label for="txType">Type <span class="text-danger">*</span></label>
                        <select id="txType" required>
                            <option value="expense">Expense</option>
                            <option value="income">Income</option>
                            <option value="investment">Investment</option>
                            <option value="debt_payment">Debt Payment</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="txCategory">Category <span class="text-danger">*</span></label>
                        <select id="txCategory" required>
                            <option value="needs">Needs (Housing, Food, Utilities)</option>
                            <option value="wants">Wants (Entertainment, Dining)</option>
                            <option value="savings">Savings & Investments</option>
                            <option value="debt">Debt Payments</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="txBucket">Source Bucket</label>
                        <select id="txBucket">
                            <option value="expense">Personal Expenses</option>
                            <option value="liability">Liability Fund</option>
                            <option value="invest">Investment Fund</option>
                            <option value="savings">General Savings</option>
                        </select>
                    </div>
                </div>
                <button type="submit" class="btn btn-primary" style="margin-top: 1rem; width: 100%;">
                    <i class="fas fa-plus" aria-hidden="true"></i> Record Transaction
                </button>
            </form>
        </div>
        <div class="card">
            <div class="card-header"><div class="card-title">This Month's Summary</div></div>
            <div class="tx-summary">
                <div class="tx-summary-item">
                    <span class="tx-summary-label"><i class="fas fa-arrow-down text-success" aria-hidden="true"></i> Income</span>
                    <span class="tx-summary-value text-success" id="monthIncome">$0.00</span>
                </div>
                <div class="tx-summary-item">
                    <span class="tx-summary-label"><i class="fas fa-arrow-up text-danger" aria-hidden="true"></i> Expenses</span>
                    <span class="tx-summary-value text-danger" id="monthExpense">$0.00</span>
                </div>
                <div class="tx-summary-item">
                    <span class="tx-summary-label"><i class="fas fa-piggy-bank text-accent" aria-hidden="true"></i> Invested</span>
                    <span class="tx-summary-value text-accent" id="monthInvested">$0.00</span>
                </div>
                <div class="tx-summary-item">
                    <span class="tx-summary-label"><i class="fas fa-credit-card text-warning" aria-hidden="true"></i> Debt Paid</span>
                    <span class="tx-summary-value text-warning" id="monthDebtPaid">$0.00</span>
                </div>
            </div>
        </div>
    </div>
    <div class="card" style="margin-top: 1.5rem;">
        <div class="card-header flex-between">
            <div class="card-title">Transaction History</div>
            <button class="btn btn-ghost" id="clearTxBtn">
                <i class="fas fa-trash" aria-hidden="true"></i> Clear All
            </button>
        </div>
        <div class="table-container">
            <table>
                <thead>
                    <tr><th>Date</th><th>Description</th><th>Category</th><th>Bucket</th><th>Amount</th><th>Type</th><th>Action</th></tr>
                </thead>
                <tbody id="txTableBody"></tbody>
            </table>
            <div id="txEmpty" class="empty-state">
                <i class="fas fa-receipt" aria-hidden="true"></i>
                <p>No transactions recorded yet.</p>
            </div>
        </div>
    </div>`;
}
