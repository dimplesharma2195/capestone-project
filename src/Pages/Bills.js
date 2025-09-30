import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchBills, 
  addBill, 
  updateBill, 
  deleteBill, 
  markBillAsPaid, 
  calculateBillStats 
} from '../redux/slices/billSlice';
import '../CSS/Bills.css';

const Bills = () => {
  const dispatch = useDispatch();
  const { bills, loading, error, upcomingBills } = useSelector(state => state.bills);
  
  const [showForm, setShowForm] = useState(false);
  const [editingBillId, setEditingBillId] = useState(null);
  const [formError, setFormError] = useState('');
  const [filters, setFilters] = useState({
    status: 'all', 
    month: new Date().getMonth() + 1, 
    year: new Date().getFullYear()
  });
  
  const initialFormState = {
    name: '',
    amount: '',
    dueDate: new Date().toISOString().split('T')[0],
    isPaid: false,
    paidAt: null,
    isShared: false,
    totalPeople: 1,
    userPercentage: 100,
    userAmount: '',
    notes: ''
  };
  
  const [formData, setFormData] = useState(initialFormState);
  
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
  
  useEffect(() => {
    dispatch(fetchBills());
  }, [dispatch]);
  
  useEffect(() => {
    dispatch(calculateBillStats({
      month: filters.month,
      year: filters.year
    }));
  }, [dispatch, bills, filters.month, filters.year]);
  
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (type === 'checkbox') {
      setFormData(prev => ({
        ...prev,
        [name]: checked
      }));
      return;
    }
    
    if (name === 'amount' || name === 'totalPeople' || name === 'userPercentage') {
      const numValue = value === '' ? '' : Number(value);
      
      setFormData(prev => {
        const newState = {
          ...prev,
          [name]: numValue
        };
        
        if (name === 'amount' || name === 'userPercentage' || name === 'totalPeople') {
          if (prev.isShared) {
            const percentage = name === 'userPercentage' ? numValue : prev.userPercentage;
            const amount = name === 'amount' ? numValue : prev.amount;
            newState.userAmount = (amount * percentage) / 100;
          } else {
            newState.userAmount = name === 'amount' ? numValue : prev.amount;
          }
        }
        
        return newState;
      });
      return;
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.amount || !formData.dueDate) {
      setFormError('Please fill out all required fields');
      return;
    }
    
    const billData = {
      ...formData,
      createdAt: new Date().toISOString()
    };
    
    if (editingBillId) {
      dispatch(updateBill({ id: editingBillId, bill: billData }))
        .unwrap()
        .then(() => {
          resetForm();
          setEditingBillId(null);
        })
        .catch(error => {
          setFormError(`Failed to update bill: ${error.message}`);
        });
    } else {
      dispatch(addBill(billData))
        .unwrap()
        .then(() => {
          resetForm();
        })
        .catch(error => {
          setFormError(`Failed to add bill: ${error.message}`);
        });
    }
  };
  
  // Reset form state
  const resetForm = () => {
    setFormData(initialFormState);
    setFormError('');
    setShowForm(false);
  };
  
  // Start editing a bill
  const handleEdit = (bill) => {
    setFormData({
      name: bill.name,
      amount: bill.amount,
      dueDate: bill.dueDate.split('T')[0],
      isPaid: bill.isPaid,
      paidAt: bill.paidAt,
      isShared: bill.isShared,
      totalPeople: bill.totalPeople,
      userPercentage: bill.userPercentage,
      userAmount: bill.userAmount,
      notes: bill.notes || ''
    });
    
    setEditingBillId(bill.id);
    setShowForm(true);
    window.scrollTo(0, 0);
  };
  
  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this bill?')) {
      dispatch(deleteBill(id))
        .unwrap()
        .catch(error => {
          alert(`Failed to delete bill: ${error.message}`);
        });
    }
  };
  
  const handleMarkPaid = (id) => {
    dispatch(markBillAsPaid({ id, paidDate: new Date().toISOString() }))
      .unwrap()
      .catch(error => {
        alert(`Failed to mark bill as paid: ${error.message}`);
      });
  };
  
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: name === 'month' || name === 'year' ? Number(value) : value
    }));
  };
  
  const getFilteredBills = () => {
    return bills.filter(bill => {
      if (filters.status === 'paid' && !bill.isPaid) return false;
      if (filters.status === 'pending' && bill.isPaid) return false;
      
      const billDate = new Date(bill.dueDate);
      const billMonth = billDate.getMonth() + 1; 
      const billYear = billDate.getFullYear();
      
      return billMonth === filters.month && billYear === filters.year;
    });
  };
  
  const filteredBills = getFilteredBills();
  
  const formatCurrency = (amount) => {
    return `₹${Number(amount).toLocaleString()}`;
  };
  
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };
  
  const getDueDays = (dueDate) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return `Overdue by ${Math.abs(diffDays)} days`;
    if (diffDays === 0) return 'Due today';
    return `Due in ${diffDays} days`;
  };
  
  return (
    <div className="bills-page">
      <div className="bills-header">
        <h2>Bills & Payments</h2>
        <button 
          className="add-bill-button" 
          onClick={() => {
            setShowForm(!showForm);
            setEditingBillId(null);
            if (!showForm) setFormData(initialFormState);
          }}
        >
          {showForm ? 'Cancel' : 'Add New Bill'}
        </button>
      </div>
      
      {showForm && (
        <div className="bill-form-container">
          <form onSubmit={handleSubmit} className="bill-form">
            <h3>{editingBillId ? 'Edit Bill' : 'Add New Bill'}</h3>
            
            {formError && <div className="form-error">{formError}</div>}
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="name">Bill Name*</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="E.g., Electricity, Rent, Internet"
                  required
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="amount">Bill Amount*</label>
                <input
                  type="number"
                  id="amount"
                  name="amount"
                  value={formData.amount}
                  onChange={handleInputChange}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="dueDate">Due Date*</label>
                <input
                  type="date"
                  id="dueDate"
                  name="dueDate"
                  value={formData.dueDate}
                  onChange={handleInputChange}
                  required
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="isPaid">Payment Status</label>
                <div className="checkbox-container">
                  <input
                    type="checkbox"
                    id="isPaid"
                    name="isPaid"
                    checked={formData.isPaid}
                    onChange={handleInputChange}
                  />
                  <label htmlFor="isPaid" className="checkbox-label">Bill is paid</label>
                </div>
              </div>
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="isShared">Bill Sharing</label>
                <div className="checkbox-container">
                  <input
                    type="checkbox"
                    id="isShared"
                    name="isShared"
                    checked={formData.isShared}
                    onChange={handleInputChange}
                  />
                  <label htmlFor="isShared" className="checkbox-label">This is a shared bill</label>
                </div>
              </div>
            </div>
            
            {formData.isShared && (
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="totalPeople">Total People Sharing</label>
                  <input
                    type="number"
                    id="totalPeople"
                    name="totalPeople"
                    value={formData.totalPeople}
                    onChange={handleInputChange}
                    min="2"
                    step="1"
                    required={formData.isShared}
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="userPercentage">Your Percentage (%)</label>
                  <input
                    type="number"
                    id="userPercentage"
                    name="userPercentage"
                    value={formData.userPercentage}
                    onChange={handleInputChange}
                    min="1"
                    max="100"
                    step="0.01"
                    required={formData.isShared}
                  />
                </div>
              </div>
            )}
            
            <div className="form-row">
              <div className="form-group full-width">
                <label htmlFor="notes">Notes (Optional)</label>
                <textarea
                  id="notes"
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  placeholder="Add any additional information about this bill"
                  rows="3"
                />
              </div>
            </div>
            
            <div className="form-summary">
              <div className="summary-item">
                <span>Your Amount:</span>
                <span className="amount-value">
                  {formData.userAmount ? formatCurrency(formData.userAmount) : formatCurrency(formData.amount || 0)}
                </span>
              </div>
              {formData.isShared && (
                <div className="summary-item">
                  <span>Others Pay:</span>
                  <span className="amount-value">
                    {formatCurrency((formData.amount || 0) - (formData.userAmount || 0))}
                  </span>
                </div>
              )}
            </div>
            
            <div className="form-actions">
              <button type="submit" className="submit-button" disabled={loading}>
                {loading ? 'Saving...' : editingBillId ? 'Update Bill' : 'Add Bill'}
              </button>
              <button type="button" className="cancel-button" onClick={resetForm} disabled={loading}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
      
      <div className="bills-filter-section">
        <div className="filter-group">
          <label>Status:</label>
          <select 
            name="status" 
            value={filters.status} 
            onChange={handleFilterChange}
          >
            <option value="all">All Bills</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        
        <div className="filter-group">
          <label>Month:</label>
          <select 
            name="month" 
            value={filters.month} 
            onChange={handleFilterChange}
          >
            {monthOptions.map(month => (
              <option key={month.value} value={month.value}>
                {month.label}
              </option>
            ))}
          </select>
        </div>
        
        <div className="filter-group">
          <label>Year:</label>
          <select 
            name="year" 
            value={filters.year} 
            onChange={handleFilterChange}
          >
            {[2023, 2024, 2025].map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>
      
      {upcomingBills && upcomingBills.length > 0 && (
        <div className="upcoming-bills-section">
          <h3>Upcoming Bills</h3>
          <div className="upcoming-bills-container">
            {upcomingBills.map(bill => (
              <div 
                key={bill.id} 
                className={`upcoming-bill-card ${new Date(bill.dueDate) <= new Date() ? 'overdue' : ''}`}
              >
                <div className="upcoming-bill-header">
                  <span className="bill-name">{bill.name}</span>
                  <span className="due-date">{getDueDays(bill.dueDate)}</span>
                </div>
                <div className="upcoming-bill-amount">
                  {formatCurrency(bill.userAmount || bill.amount)}
                </div>
                <button 
                  className="pay-now-button" 
                  onClick={() => handleMarkPaid(bill.id)}
                >
                  Mark as Paid
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      
      <div className="bills-list-section">
        <h3>
          {filters.status === 'all' 
            ? 'All Bills' 
            : filters.status === 'paid' 
              ? 'Paid Bills' 
              : 'Pending Bills'} 
          ({filteredBills.length})
        </h3>
        
        {filteredBills.length === 0 ? (
          <div className="no-bills-message">
            <p>No bills found for the selected filters</p>
          </div>
        ) : (
          <div className="bills-list">
            {filteredBills.map(bill => (
              <div key={bill.id} className={`bill-card ${bill.isPaid ? 'paid' : 'pending'}`}>
                <div className="bill-header">
                  <div className="bill-title">
                    <h4>{bill.name}</h4>
                    {bill.isShared && (
                      <span className="shared-tag">
                        Shared ({bill.userPercentage}%)
                      </span>
                    )}
                  </div>
                  <div className="bill-actions">
                    <button 
                      className="action-button edit" 
                      onClick={() => handleEdit(bill)}
                      title="Edit"
                    >
                      <i className="fas fa-pencil-alt"></i>
                    </button>
                    <button 
                      className="action-button delete" 
                      onClick={() => handleDelete(bill.id)}
                      title="Delete"
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                </div>
                
                <div className="bill-details">
                  <div className="bill-info">
                    <div className="info-item">
                      <span className="label">Due Date:</span>
                      <span className="value">{formatDate(bill.dueDate)}</span>
                    </div>
                    <div className="info-item">
                      <span className="label">Total Amount:</span>
                      <span className="value">{formatCurrency(bill.amount)}</span>
                    </div>
                    {bill.isShared && (
                      <div className="info-item">
                        <span className="label">Your Share:</span>
                        <span className="value">{formatCurrency(bill.userAmount)}</span>
                      </div>
                    )}
                    {bill.notes && (
                      <div className="info-item notes">
                        <span className="label">Notes:</span>
                        <span className="value">{bill.notes}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="bill-status">
                    {bill.isPaid ? (
                      <div className="status-paid">
                        <span className="status-indicator">Paid</span>
                        <span className="paid-date">
                          on {formatDate(bill.paidAt)}
                        </span>
                      </div>
                    ) : (
                      <div className="status-pending">
                        <span className="status-indicator">Pending</span>
                        <button 
                          className="mark-paid-button" 
                          onClick={() => handleMarkPaid(bill.id)}
                        >
                          Mark as Paid
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Bills;