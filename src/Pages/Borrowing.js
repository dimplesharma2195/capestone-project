import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchBorrowings, 
  fetchLendings,
  addBorrowing,
  addLending,
  updateBorrowing,
  updateLending,
  deleteBorrowing,
  deleteLending,
  markBorrowingAsPaid,
  markLendingAsPaid,
  calculateBorrowStats
} from '../redux/slices/borrowSlice';
import '../CSS/Borrowing.css';

const Borrowing = () => {
  const dispatch = useDispatch();
  const { 
    borrowings, 
    lendings, 
    upcomingRepayments,
    loading, 
    error 
  } = useSelector(state => state.borrow);
  
  const [activeTab, setActiveTab] = useState('borrowed'); 
  const [showForm, setShowForm] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [formError, setFormError] = useState('');
  const [filters, setFilters] = useState({
    status: 'all', 
    month: new Date().getMonth() + 1, 
    year: new Date().getFullYear()
  });
  
  const initialBorrowingFormState = {
    lenderName: '',
    amount: '',
    description: '',
    borrowDate: new Date().toISOString().split('T')[0],
    dueDate: '',
    isPaidBack: false,
    paidBackDate: null,
    notes: ''
  };
  
  const initialLendingFormState = {
    personName: '',
    amount: '',
    description: '',
    lendDate: new Date().toISOString().split('T')[0],
    dueDate: '',
    isPaidBack: false,
    paidBackDate: null,
    notes: ''
  };
  
  const [borrowingFormData, setBorrowingFormData] = useState(initialBorrowingFormState);
  const [lendingFormData, setLendingFormData] = useState(initialLendingFormState);
  
  // Month options for dropdown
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
  
  // Fetch data on component mount
  useEffect(() => {
    dispatch(fetchBorrowings());
    dispatch(fetchLendings());
  }, [dispatch]);
  
  // Calculate stats when borrowings, lendings, or filters change
  useEffect(() => {
    dispatch(calculateBorrowStats({
      month: filters.month,
      year: filters.year
    }));
  }, [dispatch, borrowings, lendings, filters.month, filters.year]);
  
  const handleBorrowingFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (type === 'checkbox') {
      setBorrowingFormData(prev => ({
        ...prev,
        [name]: checked
      }));
      return;
    }
    
    if (name === 'amount') {
      const numValue = value === '' ? '' : Number(value);
      setBorrowingFormData(prev => ({
        ...prev,
        [name]: numValue
      }));
      return;
    }
    
    setBorrowingFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const handleLendingFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (type === 'checkbox') {
      setLendingFormData(prev => ({
        ...prev,
        [name]: checked
      }));
      return;
    }
    
    if (name === 'amount') {
      const numValue = value === '' ? '' : Number(value);
      setLendingFormData(prev => ({
        ...prev,
        [name]: numValue
      }));
      return;
    }
    
    setLendingFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const handleBorrowingSubmit = (e) => {
    e.preventDefault();
    
    if (!borrowingFormData.lenderName || !borrowingFormData.amount || !borrowingFormData.dueDate) {
      setFormError('Please fill out all required fields');
      return;
    }
    
    if (editingItemId) {
      dispatch(updateBorrowing({ 
        id: editingItemId, 
        borrowing: borrowingFormData 
      }))
        .unwrap()
        .then(() => {
          resetForm();
          setEditingItemId(null);
        })
        .catch(error => {
          setFormError(`Failed to update: ${error.message}`);
        });
    } else {
      dispatch(addBorrowing({
        ...borrowingFormData,
        createdAt: new Date().toISOString()
      }))
        .unwrap()
        .then(() => {
          resetForm();
        })
        .catch(error => {
          setFormError(`Failed to add: ${error.message}`);
        });
    }
  };
  
  const handleLendingSubmit = (e) => {
    e.preventDefault();
    
    if (!lendingFormData.personName || !lendingFormData.amount || !lendingFormData.dueDate) {
      setFormError('Please fill out all required fields');
      return;
    }
    
    if (editingItemId) {
      dispatch(updateLending({ 
        id: editingItemId, 
        lending: lendingFormData 
      }))
        .unwrap()
        .then(() => {
          resetForm();
          setEditingItemId(null);
        })
        .catch(error => {
          setFormError(`Failed to update: ${error.message}`);
        });
    } else {
      dispatch(addLending({
        ...lendingFormData,
        createdAt: new Date().toISOString()
      }))
        .unwrap()
        .then(() => {
          resetForm();
        })
        .catch(error => {
          setFormError(`Failed to add: ${error.message}`);
        });
    }
  };
  
  const resetForm = () => {
    setBorrowingFormData(initialBorrowingFormState);
    setLendingFormData(initialLendingFormState);
    setFormError('');
    setShowForm(false);
  };
  
  const handleEdit = (item, type) => {
    if (type === 'borrowed') {
      setBorrowingFormData({
        lenderName: item.lenderName,
        amount: item.amount,
        description: item.description,
        borrowDate: item.borrowDate.split('T')[0],
        dueDate: item.dueDate.split('T')[0],
        isPaidBack: item.isPaidBack,
        paidBackDate: item.paidBackDate ? item.paidBackDate.split('T')[0] : null,
        notes: item.notes || ''
      });
      setActiveTab('borrowed');
    } else {
      setLendingFormData({
        personName: item.personName,
        amount: item.amount,
        description: item.description,
        lendDate: item.lendDate.split('T')[0],
        dueDate: item.dueDate.split('T')[0],
        isPaidBack: item.isPaidBack,
        paidBackDate: item.paidBackDate ? item.paidBackDate.split('T')[0] : null,
        notes: item.notes || ''
      });
      setActiveTab('lent');
    }
    
    setEditingItemId(item.id);
    setShowForm(true);
    window.scrollTo(0, 0);
  };
  
  const handleDelete = (id, type) => {
    const message = type === 'borrowed' 
      ? 'Are you sure you want to delete this borrowing record?' 
      : 'Are you sure you want to delete this lending record?';
      
    if (window.confirm(message)) {
      if (type === 'borrowed') {
        dispatch(deleteBorrowing(id))
          .unwrap()
          .catch(error => {
            alert(`Failed to delete: ${error.message}`);
          });
      } else {
        dispatch(deleteLending(id))
          .unwrap()
          .catch(error => {
            alert(`Failed to delete: ${error.message}`);
          });
      }
    }
  };
  
  const handleMarkPaid = (id, type) => {
    const paymentDate = new Date().toISOString();
    
    if (type === 'borrowed') {
      dispatch(markBorrowingAsPaid({ id, paymentDate }))
        .unwrap()
        .catch(error => {
          alert(`Failed to mark as paid: ${error.message}`);
        });
    } else {
      dispatch(markLendingAsPaid({ id, paymentDate }))
        .unwrap()
        .catch(error => {
          alert(`Failed to mark as repaid: ${error.message}`);
        });
    }
  };
  
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: name === 'month' || name === 'year' ? Number(value) : value
    }));
  };
  
  const getFilteredItems = (items, type) => {
    return items.filter(item => {
      if (filters.status === 'paid' && !item.isPaidBack) return false;
      if (filters.status === 'pending' && item.isPaidBack) return false;
      
      const dateField = type === 'borrowed' ? 'borrowDate' : 'lendDate';
      const itemDate = new Date(item[dateField]);
      const itemMonth = itemDate.getMonth() + 1; 
      const itemYear = itemDate.getFullYear();
      
      return itemMonth === filters.month && itemYear === filters.year;
    });
  };
  
  const filteredBorrowings = getFilteredItems(borrowings, 'borrowed');
  const filteredLendings = getFilteredItems(lendings, 'lent');
  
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
  
  // Calculate due days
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
    <div className="borrowing-page">
      <div className="borrowing-header">
        <h2>Borrowings & Lendings</h2>
        <button 
          className="add-button" 
          onClick={() => {
            setShowForm(!showForm);
            setEditingItemId(null);
            if (!showForm) {
              if (activeTab === 'borrowed') {
                setBorrowingFormData(initialBorrowingFormState);
              } else {
                setLendingFormData(initialLendingFormState);
              }
            }
          }}
        >
          {showForm ? 'Cancel' : 'Add New'}
        </button>
      </div>
      
      {/* Tab navigation */}
      <div className="tab-navigation">
        <button 
          className={`tab-button ${activeTab === 'borrowed' ? 'active' : ''}`} 
          onClick={() => setActiveTab('borrowed')}
        >
          Money You Borrowed
        </button>
        <button 
          className={`tab-button ${activeTab === 'lent' ? 'active' : ''}`} 
          onClick={() => setActiveTab('lent')}
        >
          Money You Lent
        </button>
      </div>
      
      {showForm && (
        <div className="form-container">
          {activeTab === 'borrowed' ? (
            <form onSubmit={handleBorrowingSubmit} className="borrowing-form">
              <h3>{editingItemId ? 'Edit Borrowing' : 'Add New Borrowing'}</h3>
              
              {formError && <div className="form-error">{formError}</div>}
              
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="lenderName">Lender Name*</label>
                  <input
                    type="text"
                    id="lenderName"
                    name="lenderName"
                    value={borrowingFormData.lenderName}
                    onChange={handleBorrowingFormChange}
                    placeholder="Who lent you money"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="amount">Amount Borrowed*</label>
                  <input
                    type="number"
                    id="amount"
                    name="amount"
                    value={borrowingFormData.amount}
                    onChange={handleBorrowingFormChange}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="description">Description*</label>
                  <input
                    type="text"
                    id="description"
                    name="description"
                    value={borrowingFormData.description}
                    onChange={handleBorrowingFormChange}
                    placeholder="Purpose of borrowing"
                    required
                  />
                </div>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="borrowDate">Borrow Date*</label>
                  <input
                    type="date"
                    id="borrowDate"
                    name="borrowDate"
                    value={borrowingFormData.borrowDate}
                    onChange={handleBorrowingFormChange}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="dueDate">Due Date*</label>
                  <input
                    type="date"
                    id="dueDate"
                    name="dueDate"
                    value={borrowingFormData.dueDate}
                    onChange={handleBorrowingFormChange}
                    required
                  />
                </div>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="isPaidBack">Payment Status</label>
                  <div className="checkbox-container">
                    <input
                      type="checkbox"
                      id="isPaidBack"
                      name="isPaidBack"
                      checked={borrowingFormData.isPaidBack}
                      onChange={handleBorrowingFormChange}
                    />
                    <label htmlFor="isPaidBack" className="checkbox-label">Paid Back</label>
                  </div>
                </div>
                
                {borrowingFormData.isPaidBack && (
                  <div className="form-group">
                    <label htmlFor="paidBackDate">Payment Date</label>
                    <input
                      type="date"
                      id="paidBackDate"
                      name="paidBackDate"
                      value={borrowingFormData.paidBackDate || ''}
                      onChange={handleBorrowingFormChange}
                      required={borrowingFormData.isPaidBack}
                    />
                  </div>
                )}
              </div>
              
              <div className="form-row">
                <div className="form-group full-width">
                  <label htmlFor="notes">Notes (Optional)</label>
                  <textarea
                    id="notes"
                    name="notes"
                    value={borrowingFormData.notes}
                    onChange={handleBorrowingFormChange}
                    placeholder="Additional information"
                    rows="3"
                  />
                </div>
              </div>
              
              <div className="form-actions">
                <button type="submit" className="submit-button" disabled={loading}>
                  {loading ? 'Saving...' : editingItemId ? 'Update Borrowing' : 'Add Borrowing'}
                </button>
                <button type="button" className="cancel-button" onClick={resetForm} disabled={loading}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleLendingSubmit} className="lending-form">
              <h3>{editingItemId ? 'Edit Lending' : 'Add New Lending'}</h3>
              
              {formError && <div className="form-error">{formError}</div>}
              
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="personName">Borrower Name*</label>
                  <input
                    type="text"
                    id="personName"
                    name="personName"
                    value={lendingFormData.personName}
                    onChange={handleLendingFormChange}
                    placeholder="Who borrowed from you"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="amount">Amount Lent*</label>
                  <input
                    type="number"
                    id="amount"
                    name="amount"
                    value={lendingFormData.amount}
                    onChange={handleLendingFormChange}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="description">Description*</label>
                  <input
                    type="text"
                    id="description"
                    name="description"
                    value={lendingFormData.description}
                    onChange={handleLendingFormChange}
                    placeholder="Purpose of lending"
                    required
                  />
                </div>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="lendDate">Lend Date*</label>
                  <input
                    type="date"
                    id="lendDate"
                    name="lendDate"
                    value={lendingFormData.lendDate}
                    onChange={handleLendingFormChange}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="dueDate">Due Date*</label>
                  <input
                    type="date"
                    id="dueDate"
                    name="dueDate"
                    value={lendingFormData.dueDate}
                    onChange={handleLendingFormChange}
                    required
                  />
                </div>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="isPaidBack">Payment Status</label>
                  <div className="checkbox-container">
                    <input
                      type="checkbox"
                      id="isPaidBack"
                      name="isPaidBack"
                      checked={lendingFormData.isPaidBack}
                      onChange={handleLendingFormChange}
                    />
                    <label htmlFor="isPaidBack" className="checkbox-label">Paid Back</label>
                  </div>
                </div>
                
                {lendingFormData.isPaidBack && (
                  <div className="form-group">
                    <label htmlFor="paidBackDate">Payment Date</label>
                    <input
                      type="date"
                      id="paidBackDate"
                      name="paidBackDate"
                      value={lendingFormData.paidBackDate || ''}
                      onChange={handleLendingFormChange}
                      required={lendingFormData.isPaidBack}
                    />
                  </div>
                )}
              </div>
              
              <div className="form-row">
                <div className="form-group full-width">
                  <label htmlFor="notes">Notes (Optional)</label>
                  <textarea
                    id="notes"
                    name="notes"
                    value={lendingFormData.notes}
                    onChange={handleLendingFormChange}
                    placeholder="Additional information"
                    rows="3"
                  />
                </div>
              </div>
              
              <div className="form-actions">
                <button type="submit" className="submit-button" disabled={loading}>
                  {loading ? 'Saving...' : editingItemId ? 'Update Lending' : 'Add Lending'}
                </button>
                <button type="button" className="cancel-button" onClick={resetForm} disabled={loading}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}
      
      {/* Filters */}
      <div className="filters-section">
        <div className="filter-group">
          <label>Status:</label>
          <select 
            name="status" 
            value={filters.status} 
            onChange={handleFilterChange}
          >
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid Back</option>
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
      
      {/* Upcoming repayments */}
      {upcomingRepayments && upcomingRepayments.length > 0 && (
        <div className="upcoming-section">
          <h3>Upcoming Repayments</h3>
          <div className="upcoming-items">
            {upcomingRepayments.map(item => {
              const isBorrowing = borrowings.some(b => b.id === item.id);
              
              return (
                <div 
                  key={item.id} 
                  className={`upcoming-item ${new Date(item.dueDate) <= new Date() ? 'overdue' : ''}`}
                >
                  <div className="upcoming-header">
                    <div>
                      <span className="item-type">
                        {isBorrowing ? 'Borrowed from' : 'Lent to'}:
                      </span>
                      <span className="person-name">
                        {isBorrowing ? item.lenderName : item.personName}
                      </span>
                    </div>
                    <span className="due-date">{getDueDays(item.dueDate)}</span>
                  </div>
                  <div className="upcoming-details">
                    <span className="item-description">{item.description}</span>
                    <span className="item-amount">{formatCurrency(item.amount)}</span>
                  </div>
                  <button 
                    className="mark-paid-button" 
                    onClick={() => handleMarkPaid(item.id, isBorrowing ? 'borrowed' : 'lent')}
                  >
                    Mark as {isBorrowing ? 'Paid Back' : 'Received'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      
      <div className="tab-content">
        {activeTab === 'borrowed' ? (
          <div className="borrowed-section">
            <h3>
              {filters.status === 'all' 
                ? 'All Borrowings' 
                : filters.status === 'paid' 
                  ? 'Paid Borrowings' 
                  : 'Pending Borrowings'} 
              ({filteredBorrowings.length})
            </h3>
            
            {filteredBorrowings.length === 0 ? (
              <div className="no-items-message">
                <p>No borrowings found for the selected filters</p>
              </div>
            ) : (
              <div className="items-list">
                {filteredBorrowings.map(borrowing => (
                  <div key={borrowing.id} className={`item-card ${borrowing.isPaidBack ? 'paid' : 'pending'}`}>
                    <div className="item-header">
                      <div className="item-title">
                        <h4>{borrowing.description}</h4>
                        <span className="person-tag">
                          from: {borrowing.lenderName}
                        </span>
                      </div>
                      <div className="item-actions">
                        <button 
                          className="action-button edit" 
                          onClick={() => handleEdit(borrowing, 'borrowed')}
                          title="Edit"
                        >
                          <i className="fas fa-pencil-alt"></i>
                        </button>
                        <button 
                          className="action-button delete" 
                          onClick={() => handleDelete(borrowing.id, 'borrowed')}
                          title="Delete"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    </div>
                    
                    <div className="item-details">
                      <div className="item-info">
                        <div className="info-row">
                          <span className="label">Borrowed Date:</span>
                          <span className="value">{formatDate(borrowing.borrowDate)}</span>
                        </div>
                        <div className="info-row">
                          <span className="label">Due Date:</span>
                          <span className="value">{formatDate(borrowing.dueDate)}</span>
                        </div>
                        <div className="info-row">
                          <span className="label">Amount:</span>
                          <span className="value">{formatCurrency(borrowing.amount)}</span>
                        </div>
                        {borrowing.notes && (
                          <div className="info-row notes">
                            <span className="label">Notes:</span>
                            <span className="value">{borrowing.notes}</span>
                          </div>
                        )}
                      </div>
                      
                      <div className="item-status">
                        {borrowing.isPaidBack ? (
                          <div className="status-paid">
                            <span className="status-indicator">Paid Back</span>
                            <span className="paid-date">
                              on {formatDate(borrowing.paidBackDate)}
                            </span>
                          </div>
                        ) : (
                          <div className="status-pending">
                            <span className="status-indicator">Pending</span>
                            <button 
                              className="mark-paid-button" 
                              onClick={() => handleMarkPaid(borrowing.id, 'borrowed')}
                            >
                              Mark as Paid Back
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
        ) : (
          <div className="lent-section">
            <h3>
              {filters.status === 'all' 
                ? 'All Lendings' 
                : filters.status === 'paid' 
                  ? 'Repaid Lendings' 
                  : 'Pending Lendings'} 
              ({filteredLendings.length})
            </h3>
            
            {filteredLendings.length === 0 ? (
              <div className="no-items-message">
                <p>No lendings found for the selected filters</p>
              </div>
            ) : (
              <div className="items-list">
                {filteredLendings.map(lending => (
                  <div key={lending.id} className={`item-card ${lending.isPaidBack ? 'paid' : 'pending'}`}>
                    <div className="item-header">
                      <div className="item-title">
                        <h4>{lending.description}</h4>
                        <span className="person-tag">
                          to: {lending.personName}
                        </span>
                      </div>
                      <div className="item-actions">
                        <button 
                          className="action-button edit" 
                          onClick={() => handleEdit(lending, 'lent')}
                          title="Edit"
                        >
                          <i className="fas fa-pencil-alt"></i>
                        </button>
                        <button 
                          className="action-button delete" 
                          onClick={() => handleDelete(lending.id, 'lent')}
                          title="Delete"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    </div>
                    
                    <div className="item-details">
                      <div className="item-info">
                        <div className="info-row">
                          <span className="label">Lend Date:</span>
                          <span className="value">{formatDate(lending.lendDate)}</span>
                        </div>
                        <div className="info-row">
                          <span className="label">Due Date:</span>
                          <span className="value">{formatDate(lending.dueDate)}</span>
                        </div>
                        <div className="info-row">
                          <span className="label">Amount:</span>
                          <span className="value">{formatCurrency(lending.amount)}</span>
                        </div>
                        {lending.notes && (
                          <div className="info-row notes">
                            <span className="label">Notes:</span>
                            <span className="value">{lending.notes}</span>
                          </div>
                        )}
                      </div>
                      
                      <div className="item-status">
                        {lending.isPaidBack ? (
                          <div className="status-paid">
                            <span className="status-indicator">Repaid</span>
                            <span className="paid-date">
                              on {formatDate(lending.paidBackDate)}
                            </span>
                          </div>
                        ) : (
                          <div className="status-pending">
                            <span className="status-indicator">Pending</span>
                            <button 
                              className="mark-paid-button" 
                              onClick={() => handleMarkPaid(lending.id, 'lent')}
                            >
                              Mark as Received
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
        )}
      </div>
    </div>
  );
};

export default Borrowing;