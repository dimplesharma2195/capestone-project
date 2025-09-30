import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { addTransaction, updateTransaction, deleteTransaction, clearCurrentTransaction } from '../redux/slices/transactionSlice';
import '../CSS/NewExpense.css';

const NewExpense = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  
  const { transaction: currentTransaction, loading, error } = useSelector(state => state.transactions);
  
  const editTransaction = currentTransaction || location.state?.transaction;
  const isEditing = !!editTransaction;
  
  const initialFormState = {
    category: '',
    description: '',
    amount: '',
    date: new Date().toISOString().split('T')[0]
  };
  
  const [transaction, setTransaction] = useState(initialFormState);
  const [dateError, setDateError] = useState('');
  
  const today = new Date().toISOString().split('T')[0];
  
  useEffect(() => {
    if (editTransaction) {
      setTransaction({
        category: editTransaction.category || '',
        description: editTransaction.description || '',
        amount: editTransaction.amount || '',
        date: editTransaction.date || new Date().toISOString().split('T')[0]
      });
    }
    
    return () => {
      dispatch(clearCurrentTransaction());
    };
  }, [editTransaction, dispatch]);
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    
    if (name === 'date') {
      if (dateError) setDateError('');
      
      if (new Date(value) > new Date()) {
        setDateError('Error: Cannot enter future dates. Please select today or a past date.');
      }
    }
    
    setTransaction(prev => ({ ...prev, [name]: value }));
  };
  
  const resetForm = () => {
    setTransaction(initialFormState);
    setDateError('');
  };
  
  const validateForm = () => {
    if (new Date(transaction.date) > new Date()) {
      setDateError('Error: Cannot enter future dates. Please select today or a past date.');
      return false;
    }
    return true;
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    try {
      if (isEditing) {
        await dispatch(updateTransaction({ 
          id: editTransaction.id, 
          transaction 
        })).unwrap();
        
        resetForm();
        navigate('/expense-history');
      } else {
        await dispatch(addTransaction(transaction)).unwrap();
        
        resetForm();
      }
    } catch (err) {
      console.error('Error saving transaction:', err);
    }
  };
  
  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      try {
        await dispatch(deleteTransaction(editTransaction.id)).unwrap();
        resetForm();
        navigate('/expense-history');
      } catch (err) {
        console.error('Error deleting transaction:', err);
      }
    }
  };
  
  return (
    <div className="new-expense-container">
      <div className="form-title">
        <h2>{isEditing ? 'Edit Transaction' : 'New Transaction'}</h2>
      </div>
      
      {error && <div className="error-message">{error}</div>}
      
      <form onSubmit={handleSubmit} className="transaction-form">
        <div className="form-group">
          <label htmlFor="category">Transaction Category</label>
          <input
            type="text"
            id="category"
            name="category"
            value={transaction.category}
            onChange={handleChange}
            className="form-input"
            placeholder="Enter expense category (e.g., Food, Rent, Transportation)"
            required
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="description">Transaction description</label>
          <input
            type="text"
            id="description"
            name="description"
            value={transaction.description}
            onChange={handleChange}
            className="form-input"
            placeholder="Brief description of the expense"
            required
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="amount">Amount</label>
          <input
            type="number"
            id="amount"
            name="amount"
            value={transaction.amount}
            onChange={handleChange}
            className="form-input"
            min="0"
            step="0.01"
            placeholder="0.00"
            required
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="date">Date</label>
          <input
            type="date"
            id="date"
            name="date"
            value={transaction.date}
            onChange={handleChange}
            className="form-input"
            max={today}
            required
          />
          {dateError && <div className="date-error">{dateError}</div>}
        </div>
        
        <div className="form-actions">
          <button 
            type="submit" 
            className="save-button" 
            disabled={loading || dateError}
          >
            {loading ? 'Saving...' : 'Save transaction'}
          </button>
          <button 
            type="button" 
            className="cancel-button"
            onClick={() => {
              resetForm();
              if (isEditing) {
                navigate('/expense-history');
              }
            }}
            disabled={loading}
          >
            {isEditing ? 'Cancel' : 'Clear form'}
          </button>
        </div>
        
        {isEditing && (
          <button 
            type="button" 
            className="delete-button"
            onClick={handleDelete}
            disabled={loading}
          >
            Delete transaction
          </button>
        )}
      </form>
    </div>
  );
};

export default NewExpense;