import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// Firebase API endpoint
const FIREBASE_URL = 'https://project-3-e7e0d-default-rtdb.firebaseio.com';

// Initial state
const initialState = {
  transactions: [],
  transaction: null,
  loading: false,
  error: null,
  groupedTransactions: [],
  categoryExpenses: {},
  totalMonthlyExpense: 0,
  transactionCount: 0
};

// Async thunks
export const fetchTransactions = createAsyncThunk(
  'transactions/fetchTransactions',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${FIREBASE_URL}/transactions.json`);
      const transactions = [];
      
      if (response.data) {
        Object.keys(response.data).forEach(key => {
          transactions.push({
            id: key,
            ...response.data[key]
          });
        });
      }
      
      // Sort by date (newest first)
      return transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const addTransaction = createAsyncThunk(
  'transactions/addTransaction',
  async (transaction, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${FIREBASE_URL}/transactions.json`, transaction);
      return { id: response.data.name, ...transaction };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateTransaction = createAsyncThunk(
  'transactions/updateTransaction',
  async ({ id, transaction }, { rejectWithValue }) => {
    try {
      await axios.put(`${FIREBASE_URL}/transactions/${id}.json`, transaction);
      return { id, ...transaction };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteTransaction = createAsyncThunk(
  'transactions/deleteTransaction',
  async (id, { rejectWithValue }) => {
    try {
      await axios.delete(`${FIREBASE_URL}/transactions/${id}.json`);
      return id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Calculate expense by category
export const calculateCategoryExpenses = createAsyncThunk(
  'transactions/calculateCategoryExpenses',
  async ({ month, year }, { getState }) => {
    const { transactions } = getState().transactions;
    const monthStr = String(month).padStart(2, '0');
    const datePrefix = `${year}-${monthStr}`;
    
    const filteredTransactions = transactions.filter(t => 
      t.date && t.date.startsWith(datePrefix)
    );
    
    const categories = {};
    let total = 0;
    
    filteredTransactions.forEach(t => {
      const category = t.category || 'Uncategorized';
      if (!categories[category]) {
        categories[category] = 0;
      }
      const amount = Number(t.amount) || 0;
      categories[category] += amount;
      total += amount;
    });
    
    return { categories, total, count: filteredTransactions.length };
  }
);

// Helper function to group transactions by date
const groupTransactionsByDate = (transactions) => {
  const groups = {};
  
  transactions.forEach(transaction => {
    const date = new Date(transaction.date);
    let dateLabel;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);
    
    if (date.toDateString() === today.toDateString()) {
      dateLabel = 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      dateLabel = 'Yesterday';
    } else {
      dateLabel = date.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    }
    
    if (!groups[dateLabel]) {
      groups[dateLabel] = [];
    }
    
    groups[dateLabel].push(transaction);
  });
  
  // Convert to array format
  return Object.keys(groups).map(date => ({
    date,
    items: groups[date]
  }));
};

// Calculate monthly trends
export const calculateMonthlyTrends = createAsyncThunk(
  'transactions/calculateMonthlyTrends',
  async (year, { getState }) => {
    const { transactions } = getState().transactions;
    
    // Initialize array for all 12 months
    const monthlyData = Array(12).fill(0);
    
    transactions.forEach(transaction => {
      if (transaction.date) {
        const transDate = new Date(transaction.date);
        const transYear = transDate.getFullYear();
        const transMonth = transDate.getMonth(); // 0-11
        
        // Only count transactions from selected year
        if (transYear === year) {
          monthlyData[transMonth] += Number(transaction.amount) || 0;
        }
      }
    });
    
    return monthlyData;
  }
);

// Transaction slice
const transactionSlice = createSlice({
  name: 'transactions',
  initialState,
  reducers: {
    setCurrentTransaction: (state, action) => {
      state.transaction = action.payload;
    },
    clearCurrentTransaction: (state) => {
      state.transaction = null;
    },
    filterTransactions: (state, action) => {
      const { searchTerm, categoryFilter, monthFilter } = action.payload;
      
      const filtered = state.transactions.filter(transaction => {
        // Check for category match
        const matchesCategory = categoryFilter === 'all' || 
          (transaction.category && 
           transaction.category.toLowerCase() === categoryFilter.toLowerCase());
        
        // Check for month match
        let matchesMonth = true;
        if (monthFilter !== 'all' && transaction.date) {
          const date = new Date(transaction.date);
          const transactionMonthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          matchesMonth = transactionMonthYear === monthFilter;
        }
        
        // Check for search term match
        const matchesSearch = searchTerm === '' || 
          (transaction.description && 
           transaction.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (transaction.category && 
           transaction.category.toLowerCase().includes(searchTerm.toLowerCase()));
        
        return matchesCategory && matchesMonth && matchesSearch;
      });
      
      state.groupedTransactions = groupTransactionsByDate(filtered);
    },
    calculateTotalExpense: (state, action) => {
      const { month, year } = action.payload;
      const monthStr = String(month).padStart(2, '0');
      const datePrefix = `${year}-${monthStr}`;
      
      let total = 0;
      let count = 0;
      
      state.transactions.forEach(transaction => {
        if (transaction.date && transaction.date.startsWith(datePrefix)) {
          total += Number(transaction.amount) || 0;
          count++;
        }
      });
      
      state.totalMonthlyExpense = total;
      state.transactionCount = count;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch transactions cases
      .addCase(fetchTransactions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTransactions.fulfilled, (state, action) => {
        state.loading = false;
        state.transactions = action.payload;
        state.groupedTransactions = groupTransactionsByDate(action.payload);
      })
      .addCase(fetchTransactions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Add transaction cases
      .addCase(addTransaction.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addTransaction.fulfilled, (state, action) => {
        state.loading = false;
        state.transactions.unshift(action.payload);
        state.groupedTransactions = groupTransactionsByDate(state.transactions);
      })
      .addCase(addTransaction.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Update transaction cases
      .addCase(updateTransaction.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateTransaction.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.transactions.findIndex(t => t.id === action.payload.id);
        if (index !== -1) {
          state.transactions[index] = action.payload;
        }
        state.groupedTransactions = groupTransactionsByDate(state.transactions);
      })
      .addCase(updateTransaction.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Delete transaction cases
      .addCase(deleteTransaction.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteTransaction.fulfilled, (state, action) => {
        state.loading = false;
        state.transactions = state.transactions.filter(t => t.id !== action.payload);
        state.groupedTransactions = groupTransactionsByDate(state.transactions);
      })
      .addCase(deleteTransaction.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Calculate category expenses
      .addCase(calculateCategoryExpenses.fulfilled, (state, action) => {
        state.categoryExpenses = action.payload.categories;
        state.totalMonthlyExpense = action.payload.total;
        state.transactionCount = action.payload.count;
      })
      
      // Calculate monthly trends
      .addCase(calculateMonthlyTrends.fulfilled, (state, action) => {
        state.monthlyTrends = action.payload;
      });
  }
});

export const { setCurrentTransaction, clearCurrentTransaction, filterTransactions, calculateTotalExpense } = transactionSlice.actions;

export default transactionSlice.reducer;