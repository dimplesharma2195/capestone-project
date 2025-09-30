import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { addTransaction, deleteTransaction } from './transactionSlice';

const FIREBASE_URL = 'https://project-3-e7e0d-default-rtdb.firebaseio.com';

const initialState = {
  bills: [],
  loading: false,
  error: null,
  totalBillAmount: 0,
  totalPaidAmount: 0,
  totalPendingAmount: 0,
  upcomingBills: [],
  billTransactions: {}
};

export const fetchBills = createAsyncThunk(
  'bills/fetchBills',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${FIREBASE_URL}/bills.json`);
      const bills = [];
      
      if (response.data) {
        Object.keys(response.data).forEach(key => {
          bills.push({
            id: key,
            ...response.data[key]
          });
        });
      }
      
      return bills.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const addBill = createAsyncThunk(
  'bills/addBill',
  async (bill, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${FIREBASE_URL}/bills.json`, bill);
      return { id: response.data.name, ...bill };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateBill = createAsyncThunk(
  'bills/updateBill',
  async ({ id, bill }, { rejectWithValue, dispatch, getState }) => {
    try {
      const { bills, billTransactions } = getState().bills;
      const currentBill = bills.find(b => b.id === id);
      
      if (currentBill) {
        if (!currentBill.isPaid && bill.isPaid) {
          await axios.put(`${FIREBASE_URL}/bills/${id}.json`, bill);
          
          const transaction = {
            category: 'Bills',
            description: bill.name,
            amount: bill.userAmount,
            date: bill.paidAt.split('T')[0], 
            type: 'expense',
            relatedBillId: id 
          };
          
          const transactionResult = await dispatch(addTransaction(transaction)).unwrap();
          
          dispatch(trackBillTransaction({ 
            billId: id, 
            transactionId: transactionResult.id 
          }));
          
          return { id, ...bill };
        }
        
        if (currentBill.isPaid && !bill.isPaid) {
          const transactionId = billTransactions[id];
          
          if (transactionId) {
            await dispatch(deleteTransaction(transactionId)).unwrap();
            
            dispatch(removeBillTransaction(id));
          }
          
          await axios.put(`${FIREBASE_URL}/bills/${id}.json`, {
            ...bill,
            paidAt: null 
          });
          
          return { id, ...bill, paidAt: null };
        }
      }
      
      await axios.put(`${FIREBASE_URL}/bills/${id}.json`, bill);
      return { id, ...bill };
      
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteBill = createAsyncThunk(
  'bills/deleteBill',
  async (id, { rejectWithValue, dispatch, getState }) => {
    try {
      const { billTransactions } = getState().bills;
      const transactionId = billTransactions[id];
      
      if (transactionId) {
        await dispatch(deleteTransaction(transactionId)).unwrap();
      }
      
      await axios.delete(`${FIREBASE_URL}/bills/${id}.json`);
      return id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const markBillAsPaid = createAsyncThunk(
  'bills/markBillAsPaid',
  async ({ id, paidDate }, { getState, dispatch }) => {
    try {
      const { bills } = getState().bills;
      const bill = bills.find(b => b.id === id);
      
      if (!bill) {
        throw new Error('Bill not found');
      }
      
      const updatedBill = {
        ...bill,
        isPaid: true,
        paidAt: paidDate || new Date().toISOString()
      };
      
      await dispatch(updateBill({ id, bill: updatedBill })).unwrap();
      
      return { id, bill: updatedBill };
    } catch (error) {
      throw error;
    }
  }
);

export const markBillAsUnpaid = createAsyncThunk(
  'bills/markBillAsUnpaid',
  async (id, { getState, dispatch }) => {
    try {
      const { bills } = getState().bills;
      const bill = bills.find(b => b.id === id);
      
      if (!bill) {
        throw new Error('Bill not found');
      }
      
      const updatedBill = {
        ...bill,
        isPaid: false,
        paidAt: null
      };
      
      await dispatch(updateBill({ id, bill: updatedBill })).unwrap();
      
      return { id, bill: updatedBill };
    } catch (error) {
      throw error;
    }
  }
);

export const calculateBillStats = createAsyncThunk(
  'bills/calculateBillStats',
  async ({ month, year }, { getState }) => {
    const { bills } = getState().bills;
    const monthStr = String(month).padStart(2, '0');
    const datePrefix = `${year}-${monthStr}`;
    
    let totalAmount = 0;
    let paidAmount = 0;
    let pendingAmount = 0;
    
    const filtered = bills.filter(bill => {
      const billDueDate = bill.dueDate.substring(0, 7); 
      return billDueDate === `${year}-${monthStr}`;
    });
    
    filtered.forEach(bill => {
      totalAmount += Number(bill.userAmount);
      if (bill.isPaid) {
        paidAmount += Number(bill.userAmount);
      } else {
        pendingAmount += Number(bill.userAmount);
      }
    });
    
    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);
    
    const upcoming = bills.filter(bill => {
      if (bill.isPaid) return false;
      
      const dueDate = new Date(bill.dueDate);
      return dueDate >= today && dueDate <= nextWeek;
    });
    
    return {
      totalAmount,
      paidAmount,
      pendingAmount,
      upcomingBills: upcoming
    };
  }
);

const billSlice = createSlice({
  name: 'bills',
  initialState,
  reducers: {
    trackBillTransaction: (state, action) => {
      const { billId, transactionId } = action.payload;
      state.billTransactions[billId] = transactionId;
    },
    
    removeBillTransaction: (state, action) => {
      const billId = action.payload;
      delete state.billTransactions[billId];
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBills.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBills.fulfilled, (state, action) => {
        state.loading = false;
        state.bills = action.payload;
      })
      .addCase(fetchBills.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Add bill cases
      .addCase(addBill.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addBill.fulfilled, (state, action) => {
        state.loading = false;
        state.bills.push(action.payload);
      })
      .addCase(addBill.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Update bill cases
      .addCase(updateBill.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateBill.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.bills.findIndex(b => b.id === action.payload.id);
        if (index !== -1) {
          state.bills[index] = action.payload;
        }
      })
      .addCase(updateBill.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Delete bill cases
      .addCase(deleteBill.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteBill.fulfilled, (state, action) => {
        state.loading = false;
        state.bills = state.bills.filter(b => b.id !== action.payload);
        // Remove from billTransactions as well
        delete state.billTransactions[action.payload];
      })
      .addCase(deleteBill.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Calculate bill stats
      .addCase(calculateBillStats.fulfilled, (state, action) => {
        state.totalBillAmount = action.payload.totalAmount;
        state.totalPaidAmount = action.payload.paidAmount;
        state.totalPendingAmount = action.payload.pendingAmount;
        state.upcomingBills = action.payload.upcomingBills;
      });
  }
});

export const { trackBillTransaction, removeBillTransaction } = billSlice.actions;
export default billSlice.reducer;