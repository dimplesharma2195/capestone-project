import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchTransactions } from '../redux/slices/transactionSlice';
import { fetchBudgets } from '../redux/slices/budgetSlice';
import { fetchIncomes } from '../redux/slices/incomeSlice';
import { fetchBills } from '../redux/slices/billSlice';
import { fetchBorrowings, fetchLendings } from '../redux/slices/borrowSlice';
import { 
  Doughnut, 
  Bar, 
  Line 
} from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import '../CSS/Analyse.css';

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend
);

const Analyse = () => {
  const dispatch = useDispatch();
  const transactions = useSelector(state => state.transactions.transactions);
  const budgets = useSelector(state => state.budgets.budgets);
  const incomes = useSelector(state => state.incomes.incomes);
  const bills = useSelector(state => state.bills.bills);
  const borrowings = useSelector(state => state.borrow.borrowings);
  const lendings = useSelector(state => state.borrow.lendings);
  
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1); // 1-12
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  
  const [showReport, setShowReport] = useState(false);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const monthOptions = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' }
  ];
  
  const currentYear = new Date().getFullYear();
  const yearOptions = [];
  for (let i = 10; i >= 0; i--) {
    yearOptions.push(currentYear - i);
  }
  
  useEffect(() => {
    dispatch(fetchTransactions());
    dispatch(fetchBudgets());
    dispatch(fetchIncomes());
    dispatch(fetchBills());
    dispatch(fetchBorrowings());
    dispatch(fetchLendings());
  }, [dispatch]);
  
  const handleMonthChange = (e) => {
    setSelectedMonth(Number(e.target.value));
    setShowReport(false); 
  };
  
  const handleYearChange = (e) => {
    setSelectedYear(Number(e.target.value));
    setShowReport(false); 
  };
  
  const generateReport = () => {
    setLoading(true);
    setError(null);
    
    try {
      const monthStr = String(selectedMonth).padStart(2, '0');
      const monthYearStr = `${selectedYear}-${monthStr}`;
      
      const filteredTransactions = transactions.filter(t => 
        t.date && t.date.startsWith(monthYearStr)
      );
      
      const filteredIncomes = incomes.filter(i => 
        i.monthYear === monthYearStr
      );
      
      const filteredBudgets = budgets.filter(b => 
        b.monthYear === monthYearStr
      );
      
      const filteredBills = bills.filter(b => 
        b.dueDate && b.dueDate.startsWith(monthYearStr)
      );
      
      const filteredBorrowings = borrowings.filter(b => 
        b.borrowDate && b.borrowDate.startsWith(monthYearStr)
      );
      
      const filteredLendings = lendings.filter(l => 
        l.lendDate && l.lendDate.startsWith(monthYearStr)
      );
      
      // Calculate income metrics
      const totalIncome = filteredIncomes.reduce((sum, income) => 
        sum + Number(income.amount || 0), 0
      );
      
      const incomeBySource = filteredIncomes.reduce((acc, income) => {
        const source = income.description || 'Other';
        if (!acc[source]) {
          acc[source] = 0;
        }
        acc[source] += Number(income.amount || 0);
        return acc;
      }, {});
      
      const totalExpenses = filteredTransactions.reduce((sum, transaction) => 
        sum + Number(transaction.amount || 0), 0
      );
      
      const expensesByCategory = filteredTransactions.reduce((acc, transaction) => {
        const category = transaction.category || 'Uncategorized';
        if (!acc[category]) {
          acc[category] = 0;
        }
        acc[category] += Number(transaction.amount || 0);
        return acc;
      }, {});
      
      const budgetPerformance = filteredBudgets.map(budget => {
        const spent = filteredTransactions
          .filter(t => t.category === budget.category)
          .reduce((sum, t) => sum + Number(t.amount || 0), 0);
        
        const allocated = Number(budget.allocated || 0);
        const remaining = allocated - spent;
        const utilization = allocated > 0 ? (spent / allocated) * 100 : 0;
        
        return {
          category: budget.category,
          allocated,
          spent,
          remaining,
          utilization
        };
      });
      
      const totalBills = filteredBills.reduce((sum, bill) => 
        sum + Number(bill.userAmount || bill.amount || 0), 0
      );
      
      const paidBills = filteredBills
        .filter(bill => bill.isPaid)
        .reduce((sum, bill) => sum + Number(bill.userAmount || bill.amount || 0), 0);
      
      const pendingBills = filteredBills
        .filter(bill => !bill.isPaid)
        .reduce((sum, bill) => sum + Number(bill.userAmount || bill.amount || 0), 0);
      
      const totalBorrowed = filteredBorrowings.reduce((sum, b) => 
        sum + Number(b.amount || 0), 0
      );
      
      const paidBackBorrowings = filteredBorrowings
        .filter(b => b.isPaidBack)
        .reduce((sum, b) => sum + Number(b.amount || 0), 0);
      
      const pendingBorrowings = filteredBorrowings
        .filter(b => !b.isPaidBack)
        .reduce((sum, b) => sum + Number(b.amount || 0), 0);
      
      const totalLent = filteredLendings.reduce((sum, l) => 
        sum + Number(l.amount || 0), 0
      );
      
      const paidBackLendings = filteredLendings
        .filter(l => l.isPaidBack)
        .reduce((sum, l) => sum + Number(l.amount || 0), 0);
      
      const pendingLendings = filteredLendings
        .filter(l => !l.isPaidBack)
        .reduce((sum, l) => sum + Number(l.amount || 0), 0);
      
      const savings = totalIncome - totalExpenses;
      const savingsRate = totalIncome > 0 ? (savings / totalIncome) * 100 : 0;
      const expenseRate = totalIncome > 0 ? (totalExpenses / totalIncome) * 100 : 0;
      
      const previousMonth = selectedMonth === 1 ? 12 : selectedMonth - 1;
      const previousYear = selectedMonth === 1 ? selectedYear - 1 : selectedYear;
      const prevMonthStr = String(previousMonth).padStart(2, '0');
      const prevMonthYearStr = `${previousYear}-${prevMonthStr}`;
      
      const prevMonthTransactions = transactions.filter(t => 
        t.date && t.date.startsWith(prevMonthYearStr)
      );
      
      const prevMonthIncomes = incomes.filter(i => 
        i.monthYear === prevMonthYearStr
      );
      
      const prevMonthTotalIncome = prevMonthIncomes.reduce((sum, income) => 
        sum + Number(income.amount || 0), 0
      );
      
      const prevMonthTotalExpenses = prevMonthTransactions.reduce((sum, transaction) => 
        sum + Number(transaction.amount || 0), 0
      );
      
      const incomeChange = prevMonthTotalIncome > 0 
        ? ((totalIncome - prevMonthTotalIncome) / prevMonthTotalIncome) * 100 
        : 0;
      
      const expenseChange = prevMonthTotalExpenses > 0 
        ? ((totalExpenses - prevMonthTotalExpenses) / prevMonthTotalExpenses) * 100 
        : 0;
      
      const insights = [];
      const recommendations = [];
      
      if (totalIncome === 0) {
        insights.push('No income recorded for this month.');
        recommendations.push('Start tracking your income to get a complete financial picture.');
      }
      
      if (totalExpenses === 0) {
        insights.push('No expenses recorded for this month.');
      } else {
        const topExpenseCategory = Object.entries(expensesByCategory)
          .sort(([, a], [, b]) => b - a)[0];
        
        if (topExpenseCategory) {
          insights.push(`Your highest expense category was ${topExpenseCategory[0]} (₹${topExpenseCategory[1].toLocaleString()}).`);
        }
      }
      
      const overBudgetCategories = budgetPerformance.filter(b => b.utilization > 100);
      if (overBudgetCategories.length > 0) {
        insights.push(`You went over budget in ${overBudgetCategories.length} categories.`);
        recommendations.push('Consider adjusting your budget allocations for these categories.');
      }
      
      if (savingsRate < 0) {
        insights.push('You spent more than you earned this month.');
        recommendations.push('Try to reduce expenses or increase income to achieve positive savings.');
      } else if (savingsRate < 20) {
        insights.push(`Your savings rate was ${savingsRate.toFixed(1)}%, which is below the recommended 20%.`);
        recommendations.push('Aim to save at least 20% of your income each month.');
      } else {
        insights.push(`Great job! You saved ${savingsRate.toFixed(1)}% of your income.`);
      }
      
      if (pendingBills > 0) {
        insights.push(`You have ₹${pendingBills.toLocaleString()} in pending bills.`);
        recommendations.push('Make sure to pay your pending bills on time to avoid late fees.');
      }
      
      if (pendingBorrowings > 0) {
        insights.push(`You need to pay back ₹${pendingBorrowings.toLocaleString()} in loans.`);
      }
      
      if (pendingLendings > 0) {
        insights.push(`Others owe you ₹${pendingLendings.toLocaleString()}.`);
      }
      
      if (Math.abs(incomeChange) > 10) {
        const direction = incomeChange > 0 ? 'increased' : 'decreased';
        insights.push(`Your income ${direction} by ${Math.abs(incomeChange).toFixed(1)}% compared to last month.`);
      }
      
      if (Math.abs(expenseChange) > 10) {
        const direction = expenseChange > 0 ? 'increased' : 'decreased';
        insights.push(`Your expenses ${direction} by ${Math.abs(expenseChange).toFixed(1)}% compared to last month.`);
      }
      
      const generatedReport = {
        period: {
          month: selectedMonth,
          monthName: monthOptions.find(m => m.value === selectedMonth).label,
          year: selectedYear
        },
        income: {
          total: totalIncome,
          bySource: incomeBySource
        },
        expenses: {
          total: totalExpenses,
          byCategory: expensesByCategory
        },
        budgets: {
          performance: budgetPerformance
        },
        bills: {
          total: totalBills,
          paid: paidBills,
          pending: pendingBills
        },
        borrowings: {
          totalBorrowed,
          paidBack: paidBackBorrowings,
          pending: pendingBorrowings
        },
        lendings: {
          totalLent,
          paidBack: paidBackLendings,
          pending: pendingLendings
        },
        savings: {
          amount: savings,
          rate: savingsRate
        },
        comparison: {
          incomeChange,
          expenseChange
        },
        insights,
        recommendations
      };
      
      setReport(generatedReport);
      setShowReport(true);
    } catch (err) {
      console.error('Error generating report:', err);
      setError('Error generating report. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  const formatCurrency = (amount) => {
    return `₹${Number(amount).toLocaleString()}`;
  };
  
  return (
    <div className="analyse-page">
      <div className="analyse-header">
        <h2>Financial Analysis</h2>
      </div>
      
      <div className="analysis-form">
        <div className="form-controls">
          <div className="form-group">
            <label htmlFor="month">Month</label>
            <select 
              id="month"
              value={selectedMonth}
              onChange={handleMonthChange}
              className="select-input"
            >
              {monthOptions.map(month => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label htmlFor="year">Year</label>
            <select 
              id="year"
              value={selectedYear}
              onChange={handleYearChange}
              className="select-input"
            >
              {yearOptions.map(year => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
          
          <button 
            className="analyse-button"
            onClick={generateReport}
            disabled={loading}
          >
            {loading ? 'Generating...' : 'Analyse'}
          </button>
        </div>
        
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}
      </div>
      
      {showReport && report && (
        <div className="analysis-report">
          <div className="report-header">
            <h3>Financial Report: {report.period.monthName} {report.period.year}</h3>
            <p>Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}</p>
          </div>
          
          <div className="report-summary">
            <div className="summary-card income">
              <h4>Income</h4>
              <div className="summary-amount">{formatCurrency(report.income.total)}</div>
              <div className="summary-change">
                {report.comparison.incomeChange > 0 && (
                  <span className="positive">↑ {Math.abs(report.comparison.incomeChange).toFixed(1)}%</span>
                )}
                {report.comparison.incomeChange < 0 && (
                  <span className="negative">↓ {Math.abs(report.comparison.incomeChange).toFixed(1)}%</span>
                )}
                {report.comparison.incomeChange === 0 && (
                  <span className="neutral">0%</span>
                )}
                <span className="change-label">vs last month</span>
              </div>
            </div>
            
            <div className="summary-card expenses">
              <h4>Expenses</h4>
              <div className="summary-amount">{formatCurrency(report.expenses.total)}</div>
              <div className="summary-change">
                {report.comparison.expenseChange > 0 && (
                  <span className="negative">↑ {Math.abs(report.comparison.expenseChange).toFixed(1)}%</span>
                )}
                {report.comparison.expenseChange < 0 && (
                  <span className="positive">↓ {Math.abs(report.comparison.expenseChange).toFixed(1)}%</span>
                )}
                {report.comparison.expenseChange === 0 && (
                  <span className="neutral">0%</span>
                )}
                <span className="change-label">vs last month</span>
              </div>
            </div>
            
            <div className="summary-card savings">
              <h4>Savings</h4>
              <div className="summary-amount">{formatCurrency(report.savings.amount)}</div>
              <div className="summary-rate">
                {report.savings.rate > 0 ? (
                  <span className="positive">{report.savings.rate.toFixed(1)}% of income</span>
                ) : (
                  <span className="negative">{report.savings.rate.toFixed(1)}% of income</span>
                )}
              </div>
            </div>
          </div>
          
          <div className="report-charts">
            <div className="chart-container">
              <h4>Income vs Expenses</h4>
              <div className="chart-wrapper">
                <Bar 
                  data={{
                    labels: ['Income', 'Expenses'],
                    datasets: [
                      {
                        label: 'Amount (₹)',
                        data: [report.income.total, report.expenses.total],
                        backgroundColor: ['rgba(75, 192, 192, 0.6)', 'rgba(255, 99, 132, 0.6)'],
                        borderColor: ['rgb(75, 192, 192)', 'rgb(255, 99, 132)'],
                        borderWidth: 1
                      }
                    ]
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: {
                          callback: function(value) {
                            return '₹' + value.toLocaleString();
                          }
                        }
                      }
                    }
                  }}
                />
              </div>
            </div>
            
            <div className="chart-container">
              <h4>Expense Breakdown</h4>
              <div className="chart-wrapper">
                {Object.keys(report.expenses.byCategory).length > 0 ? (
                  <Doughnut 
                    data={{
                      labels: Object.keys(report.expenses.byCategory),
                      datasets: [
                        {
                          data: Object.values(report.expenses.byCategory),
                          backgroundColor: [
                            'rgba(255, 99, 132, 0.6)',
                            'rgba(54, 162, 235, 0.6)',
                            'rgba(255, 206, 86, 0.6)',
                            'rgba(75, 192, 192, 0.6)',
                            'rgba(153, 102, 255, 0.6)',
                            'rgba(255, 159, 64, 0.6)',
                            'rgba(255, 99, 132, 0.6)',
                            'rgba(54, 162, 235, 0.6)',
                            'rgba(255, 206, 86, 0.6)',
                            'rgba(75, 192, 192, 0.6)'
                          ],
                          borderWidth: 1
                        }
                      ]
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        tooltip: {
                          callbacks: {
                            label: function(context) {
                              let label = context.label || '';
                              if (label) {
                                label += ': ';
                              }
                              const value = context.raw;
                              label += '₹' + value.toLocaleString();
                              return label;
                            }
                          }
                        }
                      }
                    }}
                  />
                ) : (
                  <div className="no-data">No expense data for this period</div>
                )}
              </div>
            </div>
          </div>
          
          <div className="report-section">
            <h4>Budget Performance</h4>
            {report.budgets.performance.length > 0 ? (
              <div className="budget-performance">
                <table className="performance-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Allocated</th>
                      <th>Spent</th>
                      <th>Remaining</th>
                      <th>Utilization</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.budgets.performance.map((budget, index) => (
                      <tr key={index}>
                        <td>{budget.category}</td>
                        <td>{formatCurrency(budget.allocated)}</td>
                        <td>{formatCurrency(budget.spent)}</td>
                        <td>{formatCurrency(budget.remaining)}</td>
                        <td>
                          <div className="utilization-bar">
                            <div 
                              className={`utilization-fill ${
                                budget.utilization > 100 ? 'over' : 
                                budget.utilization > 90 ? 'warning' : ''
                              }`}
                              style={{ width: `${Math.min(budget.utilization, 100)}%` }}
                            ></div>
                            <span className="utilization-text">
                              {budget.utilization.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="no-data">No budget data for this period</p>
            )}
          </div>
          
          <div className="report-row">
            <div className="report-section half">
              <h4>Bill Status</h4>
              {report.bills.total > 0 ? (
                <div className="bill-status">
                  <div className="bill-summary">
                    <div className="bill-item">
                      <span>Total Bills:</span>
                      <span>{formatCurrency(report.bills.total)}</span>
                    </div>
                    <div className="bill-item">
                      <span>Paid:</span>
                      <span>{formatCurrency(report.bills.paid)}</span>
                    </div>
                    <div className="bill-item">
                      <span>Pending:</span>
                      <span>{formatCurrency(report.bills.pending)}</span>
                    </div>
                  </div>
                  
                  <div className="bill-chart">
                    <Doughnut 
                      data={{
                        labels: ['Paid', 'Pending'],
                        datasets: [
                          {
                            data: [report.bills.paid, report.bills.pending],
                            backgroundColor: ['rgba(75, 192, 192, 0.6)', 'rgba(255, 159, 64, 0.6)'],
                            borderWidth: 1
                          }
                        ]
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false
                      }}
                    />
                  </div>
                </div>
              ) : (
                <p className="no-data">No bill data for this period</p>
              )}
            </div>
            
            <div className="report-section half">
              <h4>Borrowings & Lendings</h4>
              {report.borrowings.totalBorrowed > 0 || report.lendings.totalLent > 0 ? (
                <div className="borrow-status">
                  <div className="borrow-summary">
                    <div className="borrow-item">
                      <span>Borrowed:</span>
                      <span>{formatCurrency(report.borrowings.totalBorrowed)}</span>
                    </div>
                    <div className="borrow-item">
                      <span>Lent:</span>
                      <span>{formatCurrency(report.lendings.totalLent)}</span>
                    </div>
                    <div className="borrow-item">
                      <span>Pending Borrowed:</span>
                      <span>{formatCurrency(report.borrowings.pending)}</span>
                    </div>
                    <div className="borrow-item">
                      <span>Pending Lent:</span>
                      <span>{formatCurrency(report.lendings.pending)}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="no-data">No borrowing/lending data for this period</p>
              )}
            </div>
          </div>
          
          <div className="report-section">
            <h4>Insights & Recommendations</h4>
            {report.insights.length > 0 || report.recommendations.length > 0 ? (
              <div className="insights-container">
                {report.insights.length > 0 && (
                  <div className="insights">
                    <h5>Financial Insights</h5>
                    <ul>
                      {report.insights.map((insight, index) => (
                        <li key={index}>{insight}</li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {report.recommendations.length > 0 && (
                  <div className="recommendations">
                    <h5>Recommendations</h5>
                    <ul>
                      {report.recommendations.map((rec, index) => (
                        <li key={index}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="no-data">No insights available</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Analyse;