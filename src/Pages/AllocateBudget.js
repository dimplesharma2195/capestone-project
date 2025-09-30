import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchBudgets, 
  addBudget, 
  updateBudget, 
  deleteBudget,
  setSelectedMonth,
  setSelectedYear
} from '../redux/slices/budgetSlice';
import {
  fetchIncomes,
  addIncome,
  updateIncome,
  deleteIncome,
  calculateMonthlyIncome
} from '../redux/slices/incomeSlice';
import { fetchTransactions } from '../redux/slices/transactionSlice';
import '../CSS/AllocateBudget.css';

const AllocateBudget = () => {
  const dispatch = useDispatch();
  const { 
    budgets, 
    totalAllocated, 
    totalSpent, 
    loading: budgetLoading, 
    error: budgetError,
    selectedMonth,
    selectedYear
  } = useSelector(state => state.budgets);
  
  const { 
    incomes, 
    totalIncome, 
    loading: incomeLoading, 
    error: incomeError 
  } = useSelector(state => state.incomes);
  
  const { transactions } = useSelector(state => state.transactions);
  
  const [newBudget, setNewBudget] = useState({ category: '', allocated: '' });
  const [newIncome, setNewIncome] = useState({ amount: '', description: '' });
  const [editingBudgetId, setEditingBudgetId] = useState(null);
  const [editingIncomeId, setEditingIncomeId] = useState(null);
  const [formError, setFormError] = useState('');
  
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
  const yearOptions = Array.from(
    { length: 7 }, 
    (_, i) => currentYear - 1 + i
  );
  
  useEffect(() => {
    dispatch(fetchBudgets());
    dispatch(fetchIncomes());
    dispatch(fetchTransactions());
  }, [dispatch]);
  
  useEffect(() => {
    dispatch(calculateMonthlyIncome({ month: selectedMonth, year: selectedYear }));
  }, [dispatch, selectedMonth, selectedYear, incomes]);
  
  const handleBudgetChange = (e) => {
    const { name, value } = e.target;
    setNewBudget({
      ...newBudget,
      [name]: name === 'allocated' ? Number(value) : value,
    });
    
    if (formError) setFormError('');
  };
  
  const handleIncomeChange = (e) => {
    const { name, value } = e.target;
    setNewIncome({
      ...newIncome,
      [name]: value,
    });
  };
  
  const handleMonthChange = (e) => {
    dispatch(setSelectedMonth(Number(e.target.value)));
  };
  
  const handleYearChange = (e) => {
    dispatch(setSelectedYear(Number(e.target.value)));
  };
  
  const getFilteredBudgets = () => {
    const monthYearString = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}`;
    return budgets.filter(budget => budget.monthYear === monthYearString);
  };

  const calculateCategorySpending = (category) => {
    const monthYearString = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}`;
    
    const categoryTransactions = transactions.filter(transaction => {
      return transaction.date && 
             transaction.date.startsWith(monthYearString) && 
             transaction.category === category;
    });
    
    return categoryTransactions.reduce((total, transaction) => {
      return total + Number(transaction.amount || 0);
    }, 0);
  };
  
  const addNewBudget = (e) => {
    e.preventDefault();
    
    if (!newBudget.category || !newBudget.allocated) {
      return;
    }
    
    const newTotal = totalAllocated + Number(newBudget.allocated);
    if (newTotal > totalIncome) {
      setFormError(`Error: Total budget allocation (₹${newTotal}) exceeds monthly income (₹${totalIncome})`);
      return;
    }
    
    const monthYearString = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}`;
    
    dispatch(addBudget({
      category: newBudget.category,
      allocated: Number(newBudget.allocated),
      spent: calculateCategorySpending(newBudget.category),
      monthYear: monthYearString
    }));
    
    setNewBudget({ category: '', allocated: '' });
  };
  
  const addNewMonthlyIncome = (e) => {
    e.preventDefault();
    
    if (!newIncome.amount || !newIncome.description) {
      return;
    }
    
    const monthYearString = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}`;
    
    dispatch(addIncome({
      amount: Number(newIncome.amount),
      description: newIncome.description,
      monthYear: monthYearString,
      date: new Date().toISOString()
    }));
    
    setNewIncome({ amount: '', description: '' });
  };
  
  const startEditingBudget = (id) => {
    setEditingBudgetId(id);
  };
  
  const saveBudgetEdit = (id, newValue) => {
    const budget = budgets.find(b => b.id === id);
    
    if (budget) {
      const oldValue = Number(budget.allocated) || 0;
      const newValueNum = Number(newValue);
      const difference = newValueNum - oldValue;
      const newTotal = totalAllocated + difference;
      
      if (newTotal > totalIncome) {
        setFormError(`Error: Total budget allocation (₹${newTotal}) would exceed monthly income (₹${totalIncome})`);
        setEditingBudgetId(null);
        return;
      }
      
      dispatch(updateBudget({
        id,
        budget: { 
          ...budget, 
          allocated: newValueNum,
          spent: calculateCategorySpending(budget.category)
        }
      }));
    }
    
    setEditingBudgetId(null);
  };
  
  const cancelEditingBudget = () => {
    setEditingBudgetId(null);
  };
  
  const handleBudgetEditChange = (e, budget) => {
    if (e.key === 'Enter') {
      saveBudgetEdit(budget.id, e.target.value);
    } else if (e.key === 'Escape') {
      cancelEditingBudget();
    }
  };
  
  const startEditingIncome = (id) => {
    setEditingIncomeId(id);
  };
  
  const saveIncomeEdit = (id, newValue) => {
    const income = incomes.find(i => i.id === id);
    
    if (income) {
      dispatch(updateIncome({
        id,
        income: { ...income, amount: Number(newValue) }
      }));
    }
    
    setEditingIncomeId(null);
  };
  
  const cancelEditingIncome = () => {
    setEditingIncomeId(null);
  };
  
  const handleIncomeEditChange = (e, income) => {
    if (e.key === 'Enter') {
      saveIncomeEdit(income.id, e.target.value);
    } else if (e.key === 'Escape') {
      cancelEditingIncome();
    }
  };
  
  const removeBudget = (id) => {
    if (window.confirm('Are you sure you want to delete this budget?')) {
      dispatch(deleteBudget(id));
    }
  };
  
  const removeIncome = (id) => {
    if (window.confirm('Are you sure you want to delete this income?')) {
      dispatch(deleteIncome(id));
    }
  };
  
  const getMonthlyIncomes = () => {
    const monthYearString = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}`;
    return incomes.filter(income => income.monthYear === monthYearString);
  };
  
  const getBudgetsWithSpending = () => {
    const filteredBudgets = getFilteredBudgets();
    
    return filteredBudgets.map(budget => {
      const spent = calculateCategorySpending(budget.category);
      const remaining = budget.allocated - spent;
      const percentage = budget.allocated > 0 ? Math.round((spent / budget.allocated) * 100) : 0;
      
      return {
        ...budget,
        spent,
        remaining,
        percentage
      };
    });
  };
  
  const budgetsWithSpending = getBudgetsWithSpending();
  const monthlyIncomes = getMonthlyIncomes();
  const remaining = totalIncome - totalAllocated;
  const isLoading = budgetLoading || incomeLoading;
  
  return (
    <div className="allocate-budget-page">
      <h2>Budget Allocation</h2>
      
      <div className="month-selector">
        <div className="selector-container">
          <select 
            value={selectedMonth} 
            onChange={handleMonthChange}
            className="month-select"
          >
            {monthOptions.map(month => (
              <option key={month.value} value={month.value}>
                {month.label}
              </option>
            ))}
          </select>
          
          <select 
            value={selectedYear} 
            onChange={handleYearChange}
            className="year-select"
          >
            {yearOptions.map(year => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
      </div>
      
      <div className="budget-dashboard">
        <div className="income-section component-card">
          <div className="section-header">
            <h3>Monthly Income</h3>
          </div>
          
          <div className="income-form">
            <form onSubmit={addNewMonthlyIncome}>
              <div className="form-row">
                <input
                  type="number"
                  name="amount"
                  placeholder="Income amount"
                  value={newIncome.amount}
                  onChange={handleIncomeChange}
                  min="0"
                  step="0.01"
                  required
                  disabled={isLoading}
                />
                <input
                  type="text"
                  name="description"
                  placeholder="Income source"
                  value={newIncome.description}
                  onChange={handleIncomeChange}
                  required
                  disabled={isLoading}
                />
                <button type="submit" disabled={isLoading}>
                  {isLoading ? 'Adding...' : 'Add Income'}
                </button>
              </div>
            </form>
          </div>
          
          <div className="income-list">
            <h4>Income Sources for {monthOptions.find(m => m.value === selectedMonth)?.label} {selectedYear}</h4>
            {monthlyIncomes.length === 0 ? (
              <p className="no-data">No income recorded for this month</p>
            ) : (
              <ul>
                {monthlyIncomes.map(income => (
                  <li key={income.id}>
                    <div className="income-item">
                      <span className="income-description">{income.description}</span>
                      
                      {editingIncomeId === income.id ? (
                        <div className="income-edit-container">
                          <input
                            type="number"
                            defaultValue={income.amount}
                            onKeyDown={(e) => handleIncomeEditChange(e, income)}
                            onBlur={(e) => saveIncomeEdit(income.id, e.target.value)}
                            autoFocus
                            min="0"
                            step="0.01"
                            disabled={isLoading}
                            className="income-edit-input"
                          />
                        </div>
                      ) : (
                        <div className="income-actions">
                          <span className="income-amount">₹{Number(income.amount).toLocaleString()}</span>
                          <div className="income-buttons">
                            <button 
                              className="edit-button"
                              onClick={() => startEditingIncome(income.id)}
                              disabled={isLoading}
                              title="Edit income"
                            >
                              <i className="fas fa-pencil-alt"></i>
                            </button>
                            <button 
                              className="remove-button"
                              onClick={() => removeIncome(income.id)}
                              disabled={isLoading}
                              title="Delete income"
                            >
                              <i className="fas fa-trash"></i>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            
            <div className="income-total">
              <span>Total Monthly Income:</span>
              <span className="total-value">₹{totalIncome.toLocaleString()}</span>
            </div>
          </div>
        </div>
        
        <div className="budget-section component-card">
          <div className="section-header">
            <h3>Budget Allocation</h3>
          </div>
          
          <div className="budget-summary">
            <div className="budget-stat-row">
              <div className="budget-stat">
                <span className="stat-label">Monthly Income</span>
                <span className="stat-amount">₹{totalIncome.toLocaleString()}</span>
              </div>
              <div className="budget-stat">
                <span className="stat-label">Total Allocated</span>
                <span className="stat-amount">₹{totalAllocated.toLocaleString()}</span>
              </div>
              <div className="budget-stat">
                <span className="stat-label">Remaining</span>
                <span className={`stat-amount ${remaining < 0 ? 'negative' : ''}`}>
                  ₹{remaining.toLocaleString()}
                </span>
              </div>
            </div>
            
            <div className="overall-progress">
              <div className="progress-label">
                <span>Budget Allocation</span>
                <span>
                  {totalIncome > 0 
                    ? `${Math.round((totalAllocated / totalIncome) * 100)}%`
                    : '0%'}
                </span>
              </div>
              <div className="progress-bar">
                <div 
                  className={`progress-fill ${totalAllocated > totalIncome ? 'danger' : ''}`}
                  style={{ 
                    width: `${totalIncome > 0 
                      ? Math.min((totalAllocated / totalIncome) * 100, 100)
                      : 0}%` 
                  }}
                ></div>
              </div>
            </div>
          </div>
          
          {budgetError && (
            <div className="budget-error-message">
              {budgetError}
            </div>
          )}
          
          {formError && (
            <div className="budget-error-message">
              {formError}
            </div>
          )}
          
          <div className="budget-form">
            <form onSubmit={addNewBudget}>
              <div className="form-row">
                <input
                  type="text"
                  name="category"
                  placeholder="Category name"
                  value={newBudget.category}
                  onChange={handleBudgetChange}
                  required
                  disabled={isLoading || totalIncome <= 0}
                />
                <input
                  type="number"
                  name="allocated"
                  placeholder="Budget amount"
                  value={newBudget.allocated}
                  onChange={handleBudgetChange}
                  required
                  min="1"
                  disabled={isLoading || totalIncome <= 0}
                />
                <button 
                  type="submit" 
                  disabled={isLoading || totalIncome <= 0}
                >
                  {isLoading ? 'Adding...' : 'Add Budget'}
                </button>
              </div>
              {totalIncome <= 0 && (
                <p className="info-message">Please add income before allocating budget</p>
              )}
            </form>
          </div>
          
          <div className="budget-list">
            <h4>Budget Categories for {monthOptions.find(m => m.value === selectedMonth)?.label} {selectedYear}</h4>
            
            {budgetsWithSpending.length === 0 ? (
              <p className="no-data">No budget categories defined for this month</p>
            ) : (
              <div className="budget-items-container">
                {budgetsWithSpending.map(budget => (
                  <div key={budget.id} className="budget-item">
                    <div className="budget-category-header">
                      <h4>{budget.category}</h4>
                      <div className="budget-amount">
                        <span>₹{budget.allocated.toLocaleString()}</span>
                        <button 
                          className="edit-button" 
                          onClick={() => startEditingBudget(budget.id)}
                          disabled={isLoading}
                        >
                          <i className="fas fa-pencil-alt"></i>
                        </button>
                        <button 
                          className="remove-button" 
                          onClick={() => removeBudget(budget.id)}
                          disabled={isLoading}
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    </div>
                    
                    {editingBudgetId === budget.id ? (
                      <div className="budget-edit-form">
                        <input
                          type="number"
                          defaultValue={budget.allocated}
                          onKeyDown={(e) => handleBudgetEditChange(e, budget)}
                          onBlur={(e) => saveBudgetEdit(budget.id, e.target.value)}
                          autoFocus
                          min="1"
                          disabled={isLoading}
                        />
                      </div>
                    ) : (
                      <div className="budget-details">
                        <div className="budget-spent-info">
                          <div className="spent-label">Spent: ₹{budget.spent.toLocaleString()}</div>
                          <div className="remaining-label">Remaining: ₹{budget.remaining.toLocaleString()}</div>
                        </div>
                        
                        <div className="budget-progress">
                          <div className="progress-bar">
                            <div 
                              className={`progress-fill ${
                                budget.percentage > 90 ? 'danger' : 
                                budget.percentage > 70 ? 'warning' : ''
                              }`}
                              style={{ width: `${Math.min(budget.percentage, 100)}%` }}
                            ></div>
                          </div>
                          <div className="progress-percentage">{budget.percentage}%</div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AllocateBudget;