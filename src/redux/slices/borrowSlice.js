import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { addTransaction, deleteTransaction } from './transactionSlice';

// Firebase API endpoint
const FIREBASE_URL = 'https://project-3-e7e0d-default-rtdb.firebaseio.com';

// Initial state
const initialState = {
  borrowings: [], // Money you borrowed from others
  lendings: [],   // Money you lent to others
  loading: false,
  error: null,
  borrowTransactions: {}, // Track transactions created from borrowing activities
  lendingTransactions: {}, // Track transactions created from lending activities
  upcomingRepayments: [], // Upcoming repayments due
  totalBorrowed: 0,
  totalLent: 0,
  totalPendingBorrowed: 0,
  totalPendingLent: 0
};

// Async thunks
export const fetchBorrowings = createAsyncThunk(
  'borrow/fetchBorrowings',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${FIREBASE_URL}/borrowings.json`);
      const borrowings = [];
      
      if (response.data) {
        Object.keys(response.data).forEach(key => {
          borrowings.push({
            id: key,
            ...response.data[key]
          });
        });
      }
      
      return borrowings.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchLendings = createAsyncThunk(
  'borrow/fetchLendings',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${FIREBASE_URL}/lendings.json`);
      const lendings = [];
      
      if (response.data) {
        Object.keys(response.data).forEach(key => {
          lendings.push({
            id: key,
            ...response.data[key]
          });
        });
      }
      
      return lendings.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const addBorrowing = createAsyncThunk(
  'borrow/addBorrowing',
  async (borrowing, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${FIREBASE_URL}/borrowings.json`, borrowing);
      return { id: response.data.name, ...borrowing };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const addLending = createAsyncThunk(
  'borrow/addLending',
  async (lending, { rejectWithValue, dispatch }) => {
    try {
      // When adding a new lending, create an expense transaction immediately
      // because you're giving money to someone else
      const lendingTransaction = {
        category: 'Lending',
        description: `Lent to ${lending.personName}`,
        amount: lending.amount,
        date: lending.lendDate.split('T')[0],
        type: 'expense'
      };
      
      // Add lending to database
      const response = await axios.post(`${FIREBASE_URL}/lendings.json`, lending);
      const lendingWithId = { id: response.data.name, ...lending };
      
      // Create the lending expense transaction
      const transactionResult = await dispatch(addTransaction(lendingTransaction)).unwrap();
      
      // Store the transaction ID for this lending
      dispatch(trackLendingTransaction({ 
        lendingId: lendingWithId.id, 
        transactionId: transactionResult.id 
      }));
      
      return lendingWithId;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateBorrowing = createAsyncThunk(
  'borrow/updateBorrowing',
  async ({ id, borrowing }, { rejectWithValue, dispatch, getState }) => {
    try {
      // Get the current borrowing state to compare changes
      const { borrowings, borrowTransactions } = getState().borrow;
      const currentBorrowing = borrowings.find(b => b.id === id);
      
      if (currentBorrowing) {
        // Case 1: Borrowing was NOT paid and is NOW being marked as paid
        if (!currentBorrowing.isPaidBack && borrowing.isPaidBack) {
          await axios.put(`${FIREBASE_URL}/borrowings/${id}.json`, borrowing);
          
          // Create an expense transaction for paying back the borrowed amount
          const paybackTransaction = {
            category: 'Debt Repayment',
            description: `Paid back to ${borrowing.lenderName}`,
            amount: borrowing.amount,
            date: borrowing.paidBackDate.split('T')[0],
            type: 'expense',
            relatedBorrowingId: id
          };
          
          // Add the transaction
          const transactionResult = await dispatch(addTransaction(paybackTransaction)).unwrap();
          
          // Store transaction ID for potential reversal
          dispatch(trackBorrowTransaction({ 
            borrowingId: id, 
            transactionId: transactionResult.id 
          }));
          
          return { id, ...borrowing };
        }
        
        // Case 2: Borrowing WAS paid and is NOW being marked as unpaid
        if (currentBorrowing.isPaidBack && !borrowing.isPaidBack) {
          // Find and delete the associated transaction
          const transactionId = borrowTransactions[id];
          
          if (transactionId) {
            await dispatch(deleteTransaction(transactionId)).unwrap();
            dispatch(removeBorrowTransaction(id));
          }
          
          // Update the borrowing to unpaid status
          await axios.put(`${FIREBASE_URL}/borrowings/${id}.json`, {
            ...borrowing,
            paidBackDate: null
          });
          
          return { id, ...borrowing, paidBackDate: null };
        }
      }
      
      // Default case: Just update without status change
      await axios.put(`${FIREBASE_URL}/borrowings/${id}.json`, borrowing);
      return { id, ...borrowing };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateLending = createAsyncThunk(
  'borrow/updateLending',
  async ({ id, lending }, { rejectWithValue, dispatch, getState }) => {
    try {
      // Get current lending state to compare changes
      const { lendings, lendingTransactions } = getState().borrow;
      const currentLending = lendings.find(l => l.id === id);
      
      if (currentLending) {
        // Case 1: Lending was NOT repaid and is NOW being marked as repaid
        if (!currentLending.isPaidBack && lending.isPaidBack) {
          await axios.put(`${FIREBASE_URL}/lendings/${id}.json`, lending);
          
          // Create an income transaction for receiving the lent money back
          const repaymentTransaction = {
            category: 'Debt Collection',
            description: `Received from ${lending.personName}`,
            amount: lending.amount,
            date: lending.paidBackDate.split('T')[0],
            type: 'income',
            relatedLendingId: id
          };
          
          // Add the income transaction
          const transactionResult = await dispatch(addTransaction(repaymentTransaction)).unwrap();
          
          // Store transaction ID for potential reversal
          dispatch(trackLendingRepaymentTransaction({ 
            lendingId: id, 
            repaymentTransactionId: transactionResult.id 
          }));
          
          return { id, ...lending };
        }
        
        // Case 2: Lending WAS repaid and is NOW being marked as unpaid
        if (currentLending.isPaidBack && !lending.isPaidBack) {
          // Find and delete the associated repayment transaction
          const repaymentTransactionId = lendingTransactions[id]?.repaymentTransactionId;
          
          if (repaymentTransactionId) {
            await dispatch(deleteTransaction(repaymentTransactionId)).unwrap();
            dispatch(removeLendingRepaymentTransaction(id));
          }
          
          // Update the lending to unpaid status
          await axios.put(`${FIREBASE_URL}/lendings/${id}.json`, {
            ...lending,
            paidBackDate: null
          });
          
          return { id, ...lending, paidBackDate: null };
        }
      }
      
      // Default case: Just update without status change
      await axios.put(`${FIREBASE_URL}/lendings/${id}.json`, lending);
      return { id, ...lending };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteBorrowing = createAsyncThunk(
  'borrow/deleteBorrowing',
  async (id, { rejectWithValue, dispatch, getState }) => {
    try {
      const { borrowTransactions } = getState().borrow;
      const transactionId = borrowTransactions[id];
      
      // Delete associated transaction if exists
      if (transactionId) {
        await dispatch(deleteTransaction(transactionId)).unwrap();
      }
      
      // Delete the borrowing
      await axios.delete(`${FIREBASE_URL}/borrowings/${id}.json`);
      return id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteLending = createAsyncThunk(
  'borrow/deleteLending',
  async (id, { rejectWithValue, dispatch, getState }) => {
    try {
      const { lendingTransactions } = getState().borrow;
      const lendingInfo = lendingTransactions[id];
      
      // Delete original lending transaction
      if (lendingInfo?.transactionId) {
        await dispatch(deleteTransaction(lendingInfo.transactionId)).unwrap();
      }
      
      // Delete repayment transaction if exists
      if (lendingInfo?.repaymentTransactionId) {
        await dispatch(deleteTransaction(lendingInfo.repaymentTransactionId)).unwrap();
      }
      
      // Delete the lending
      await axios.delete(`${FIREBASE_URL}/lendings/${id}.json`);
      return id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const markBorrowingAsPaid = createAsyncThunk(
  'borrow/markBorrowingAsPaid',
  async ({ id, paymentDate }, { getState, dispatch }) => {
    try {
      const { borrowings } = getState().borrow;
      const borrowing = borrowings.find(b => b.id === id);
      
      if (!borrowing) {
        throw new Error('Borrowing not found');
      }
      
      const updatedBorrowing = {
        ...borrowing,
        isPaidBack: true,
        paidBackDate: paymentDate || new Date().toISOString()
      };
      
      await dispatch(updateBorrowing({ id, borrowing: updatedBorrowing })).unwrap();
      
      return { id, borrowing: updatedBorrowing };
    } catch (error) {
      throw error;
    }
  }
);

export const markLendingAsPaid = createAsyncThunk(
  'borrow/markLendingAsPaid',
  async ({ id, paymentDate }, { getState, dispatch }) => {
    try {
      const { lendings } = getState().borrow;
      const lending = lendings.find(l => l.id === id);
      
      if (!lending) {
        throw new Error('Lending not found');
      }
      
      const updatedLending = {
        ...lending,
        isPaidBack: true,
        paidBackDate: paymentDate || new Date().toISOString()
      };
      
      await dispatch(updateLending({ id, lending: updatedLending })).unwrap();
      
      return { id, lending: updatedLending };
    } catch (error) {
      throw error;
    }
  }
);

export const calculateBorrowStats = createAsyncThunk(
  'borrow/calculateBorrowStats',
  async ({ month, year }, { getState }) => {
    const { borrowings, lendings } = getState().borrow;
    const monthStr = String(month).padStart(2, '0');
    const datePrefix = `${year}-${monthStr}`;
    
    // Calculate borrowing stats
    let totalBorrowed = 0;
    let totalPendingBorrowed = 0;
    
    borrowings.forEach(borrowing => {
      const borrowDate = borrowing.borrowDate.substring(0, 7); // YYYY-MM
      if (borrowDate === datePrefix) {
        totalBorrowed += Number(borrowing.amount);
        if (!borrowing.isPaidBack) {
          totalPendingBorrowed += Number(borrowing.amount);
        }
      }
    });
    
    // Calculate lending stats
    let totalLent = 0;
    let totalPendingLent = 0;
    
    lendings.forEach(lending => {
      const lendDate = lending.lendDate.substring(0, 7); // YYYY-MM
      if (lendDate === datePrefix) {
        totalLent += Number(lending.amount);
        if (!lending.isPaidBack) {
          totalPendingLent += Number(lending.amount);
        }
      }
    });
    
    // Find upcoming repayments (due in next 7 days)
    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);
    
    const upcomingBorrowRepayments = borrowings.filter(item => {
      if (item.isPaidBack) return false;
      
      const dueDate = new Date(item.dueDate);
      return dueDate >= today && dueDate <= nextWeek;
    });
    
    const upcomingLendRepayments = lendings.filter(item => {
      if (item.isPaidBack) return false;
      
      const dueDate = new Date(item.dueDate);
      return dueDate >= today && dueDate <= nextWeek;
    });
    
    return {
      totalBorrowed,
      totalLent,
      totalPendingBorrowed,
      totalPendingLent,
      upcomingRepayments: [...upcomingBorrowRepayments, ...upcomingLendRepayments]
    };
  }
);

// Borrow slice
const borrowSlice = createSlice({
  name: 'borrow',
  initialState,
  reducers: {
    // Track which transaction was created for which borrowing
    trackBorrowTransaction: (state, action) => {
      const { borrowingId, transactionId } = action.payload;
      state.borrowTransactions[borrowingId] = transactionId;
    },
    
    // Remove transaction tracking when a borrowing is unpaid or deleted
    removeBorrowTransaction: (state, action) => {
      const borrowingId = action.payload;
      delete state.borrowTransactions[borrowingId];
    },
    
    // Track lending transactions (both original and repayment)
    trackLendingTransaction: (state, action) => {
      const { lendingId, transactionId } = action.payload;
      if (!state.lendingTransactions[lendingId]) {
        state.lendingTransactions[lendingId] = {};
      }
      state.lendingTransactions[lendingId].transactionId = transactionId;
    },
    
    trackLendingRepaymentTransaction: (state, action) => {
      const { lendingId, repaymentTransactionId } = action.payload;
      if (!state.lendingTransactions[lendingId]) {
        state.lendingTransactions[lendingId] = {};
      }
      state.lendingTransactions[lendingId].repaymentTransactionId = repaymentTransactionId;
    },
    
    removeLendingTransaction: (state, action) => {
      const lendingId = action.payload;
      delete state.lendingTransactions[lendingId];
    },
    
    removeLendingRepaymentTransaction: (state, action) => {
      const lendingId = action.payload;
      if (state.lendingTransactions[lendingId]) {
        delete state.lendingTransactions[lendingId].repaymentTransactionId;
      }
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch borrowings cases
      .addCase(fetchBorrowings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBorrowings.fulfilled, (state, action) => {
        state.loading = false;
        state.borrowings = action.payload;
      })
      .addCase(fetchBorrowings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Fetch lendings cases
      .addCase(fetchLendings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLendings.fulfilled, (state, action) => {
        state.loading = false;
        state.lendings = action.payload;
      })
      .addCase(fetchLendings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Add borrowing cases
      .addCase(addBorrowing.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addBorrowing.fulfilled, (state, action) => {
        state.loading = false;
        state.borrowings.push(action.payload);
      })
      .addCase(addBorrowing.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Add lending cases
      .addCase(addLending.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addLending.fulfilled, (state, action) => {
        state.loading = false;
        state.lendings.push(action.payload);
      })
      .addCase(addLending.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Update borrowing cases
      .addCase(updateBorrowing.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateBorrowing.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.borrowings.findIndex(b => b.id === action.payload.id);
        if (index !== -1) {
          state.borrowings[index] = action.payload;
        }
      })
      .addCase(updateBorrowing.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Update lending cases
      .addCase(updateLending.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateLending.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.lendings.findIndex(l => l.id === action.payload.id);
        if (index !== -1) {
          state.lendings[index] = action.payload;
        }
      })
      .addCase(updateLending.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Delete borrowing cases
      .addCase(deleteBorrowing.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteBorrowing.fulfilled, (state, action) => {
        state.loading = false;
        state.borrowings = state.borrowings.filter(b => b.id !== action.payload);
        delete state.borrowTransactions[action.payload];
      })
      .addCase(deleteBorrowing.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Delete lending cases
      .addCase(deleteLending.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteLending.fulfilled, (state, action) => {
        state.loading = false;
        state.lendings = state.lendings.filter(l => l.id !== action.payload);
        delete state.lendingTransactions[action.payload];
      })
      .addCase(deleteLending.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Calculate borrow stats
      .addCase(calculateBorrowStats.fulfilled, (state, action) => {
        state.totalBorrowed = action.payload.totalBorrowed;
        state.totalLent = action.payload.totalLent;
        state.totalPendingBorrowed = action.payload.totalPendingBorrowed;
        state.totalPendingLent = action.payload.totalPendingLent;
        state.upcomingRepayments = action.payload.upcomingRepayments;
      });
  }
});

export const { 
  trackBorrowTransaction, 
  removeBorrowTransaction,
  trackLendingTransaction,
  trackLendingRepaymentTransaction,
  removeLendingTransaction,
  removeLendingRepaymentTransaction
} = borrowSlice.actions;

export default borrowSlice.reducer;