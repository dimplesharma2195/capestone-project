import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchTransactions, 
  deleteTransaction, 
  filterTransactions, 
  setCurrentTransaction 
} from '../redux/slices/transactionSlice';
import '../CSS/ExpenseHistory.css';

const ExpenseHistory = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const { transactions, groupedTransactions, loading, error } = useSelector(state => state.transactions);
  
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [categories, setCategories] = useState(['all']);
  const [months, setMonths] = useState(['all']);
  const recordsPerPage = 10;
  
  // Fetch transactions on component mount
  useEffect(() => {
    dispatch(fetchTransactions());
  }, [dispatch]);
  
  useEffect(() => {
    if (transactions.length > 0) {
      const uniqueCategories = ['all', ...new Set(transactions
        .map(t => t.category)
        .filter(category => category && category.trim() !== '')
      )];
      setCategories(uniqueCategories);
      
      const monthsWithYears = transactions.reduce((acc, transaction) => {
        if (transaction.date) {
          const date = new Date(transaction.date);
          const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          const monthName = date.toLocaleString('default', { month: 'long', year: 'numeric' });
          
          if (!acc.find(m => m.value === monthYear)) {
            acc.push({ value: monthYear, label: monthName });
          }
        }
        return acc;
      }, []);
      
      monthsWithYears.sort((a, b) => b.value.localeCompare(a.value));
      
      setMonths([{ value: 'all', label: 'All Months' }, ...monthsWithYears]);
    }
  }, [transactions]);
  
  useEffect(() => {
    dispatch(filterTransactions({ 
      searchTerm: search, 
      categoryFilter: categoryFilter,
      monthFilter: monthFilter
    }));
  }, [dispatch, search, categoryFilter, monthFilter]);
  
  const totalRecords = transactions.filter(t => {
    const matchesCategory = categoryFilter === 'all' || 
      (t.category && t.category.toLowerCase() === categoryFilter.toLowerCase());
    
    let matchesMonth = true;
    if (monthFilter !== 'all' && t.date) {
      const date = new Date(t.date);
      const transactionMonthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      matchesMonth = transactionMonthYear === monthFilter;
    }
    
    const matchesSearch = search === '' || 
      (t.description && t.description.toLowerCase().includes(search.toLowerCase())) || 
      (t.category && t.category.toLowerCase().includes(search.toLowerCase()));
    
    return matchesCategory && matchesMonth && matchesSearch;
  }).length;
  
  const startRecord = Math.min((currentPage - 1) * recordsPerPage + 1, totalRecords || 1);
  const endRecord = Math.min(startRecord + recordsPerPage - 1, totalRecords || 0);
  
  const handleEditTransaction = (transaction) => {
    dispatch(setCurrentTransaction(transaction));
    navigate('/new-expense', { state: { transaction } });
  };
  
  const handleDeleteTransaction = (id) => {
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      dispatch(deleteTransaction(id))
        .unwrap()
        .catch(error => {
          alert('Failed to delete the transaction. Please try again.');
        });
    }
  };
  
  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setCurrentPage(1); 
  };
  
  const handleCategoryFilterChange = (e) => {
    setCategoryFilter(e.target.value);
    setCurrentPage(1); 
  };
  
  const handleMonthFilterChange = (e) => {
    setMonthFilter(e.target.value);
    setCurrentPage(1); 
  };
  
  return (
    <div className="expense-history-page">
      <div className="expense-history-header">
        <div className="search-container">
          <select 
            className="filter-select"
            value={categoryFilter}
            onChange={handleCategoryFilterChange}
          >
            {categories.map(category => (
              <option key={category} value={category}>
                {category === 'all' ? 'All Categories' : category}
              </option>
            ))}
          </select>
          
          <select 
            className="filter-select"
            value={monthFilter}
            onChange={handleMonthFilterChange}
          >
            {months.map(month => (
              <option key={month.value} value={month.value}>
                {month.label}
              </option>
            ))}
          </select>
          
          <input 
            type="text" 
            className="search-input"
            placeholder="Search transactions" 
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <div className="pagination-info">
          <span>{totalRecords > 0 ? `${startRecord} to ${endRecord} of ${totalRecords} records` : 'No records found'}</span>
          <div className="pagination-controls">
            <button 
              className="page-button" 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            >
              <i className="fas fa-chevron-left"></i>
            </button>
            <button 
              className="page-button"
              disabled={endRecord >= totalRecords}
              onClick={() => setCurrentPage(prev => prev + 1)}
            >
              <i className="fas fa-chevron-right"></i>
            </button>
          </div>
        </div>
      </div>
      
      <div className="expenses-container">
        {groupedTransactions.length === 0 ? (
          <div className="no-transactions">
            <p>No transactions found</p>
          </div>
        ) : (
          groupedTransactions.map((group) => (
            <div key={group.date} className="expense-group">
              <div className="expense-date-header">
                <h3>{group.date}</h3>
              </div>
              
              {group.items.map((expense) => (
                <div key={expense.id} className="expense-item">
                  <div className="expense-details">
                    <h4>{expense.category || 'Uncategorized'}</h4>
                    <p>{expense.description}</p>
                  </div>
                  
                  <div className="expense-actions">
                    <span className="expense-amount">- Rs. {Number(expense.amount).toFixed(2)}</span>
                    <button 
                      className="edit-button"
                      onClick={() => handleEditTransaction(expense)}
                    >
                      Edit
                    </button>
                    <button 
                      className="delete-button"
                      onClick={() => handleDeleteTransaction(expense.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ExpenseHistory;