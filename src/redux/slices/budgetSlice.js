import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const FIREBASE_URL = 'https://project-3-e7e0d-default-rtdb.firebaseio.com';

const initialState = {
  budgets: [],
  loading: false,
  error: null,
  totalAllocated: 0,
  totalSpent: 0,
  selectedMonth: new Date().getMonth() + 1, // Current month (1-12)
  selectedYear: new Date().getFullYear()
};

export const fetchBudgets = createAsyncThunk(
  'budgets/fetchBudgets',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${FIREBASE_URL}/budgets.json`);
      const budgets = [];
      
      if (response.data) {
        Object.keys(response.data).forEach(key => {
          budgets.push({
            id: key,
            ...response.data[key]
          });
        });
      }
      
      return budgets;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const addBudget = createAsyncThunk(
  'budgets/addBudget',
  async (budget, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${FIREBASE_URL}/budgets.json`, budget);
      return { id: response.data.name, ...budget };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateBudget = createAsyncThunk(
  'budgets/updateBudget',
  async ({ id, budget }, { rejectWithValue }) => {
    try {
      await axios.put(`${FIREBASE_URL}/budgets/${id}.json`, budget);
      return { id, ...budget };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteBudget = createAsyncThunk(
  'budgets/deleteBudget',
  async (id, { rejectWithValue }) => {
    try {
      await axios.delete(`${FIREBASE_URL}/budgets/${id}.json`);
      return id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const calculateBudgetSummary = (budgets, month, year) => {
  const monthYear = `${year}-${month.toString().padStart(2, '0')}`;
  
  return budgets
    .filter(budget => budget.monthYear === monthYear)
    .reduce(
      (summary, budget) => {
        summary.totalAllocated += Number(budget.allocated) || 0;
        summary.totalSpent += Number(budget.spent) || 0;
        return summary;
      },
      { totalAllocated: 0, totalSpent: 0 }
    );
};

const budgetSlice = createSlice({
  name: 'budgets',
  initialState,
  reducers: {
    setSelectedMonth: (state, action) => {
      state.selectedMonth = action.payload;
      const summary = calculateBudgetSummary(
        state.budgets, 
        state.selectedMonth,
        state.selectedYear
      );
      state.totalAllocated = summary.totalAllocated;
      state.totalSpent = summary.totalSpent;
    },
    
    setSelectedYear: (state, action) => {
      state.selectedYear = action.payload;
      const summary = calculateBudgetSummary(
        state.budgets, 
        state.selectedMonth,
        state.selectedYear
      );
      state.totalAllocated = summary.totalAllocated;
      state.totalSpent = summary.totalSpent;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBudgets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBudgets.fulfilled, (state, action) => {
        state.loading = false;
        state.budgets = action.payload;
        const summary = calculateBudgetSummary(
          action.payload, 
          state.selectedMonth,
          state.selectedYear
        );
        state.totalAllocated = summary.totalAllocated;
        state.totalSpent = summary.totalSpent;
      })
      .addCase(fetchBudgets.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      .addCase(addBudget.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addBudget.fulfilled, (state, action) => {
        state.loading = false;
        state.budgets.push(action.payload);
        
        if (action.payload.monthYear === `${state.selectedYear}-${state.selectedMonth.toString().padStart(2, '0')}`) {
          state.totalAllocated += Number(action.payload.allocated) || 0;
          state.totalSpent += Number(action.payload.spent) || 0;
        }
      })
      .addCase(addBudget.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      .addCase(updateBudget.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateBudget.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.budgets.findIndex(b => b.id === action.payload.id);
        
        if (index !== -1) {
          const oldBudget = state.budgets[index];
          const newBudget = action.payload;
          
          if (newBudget.monthYear === `${state.selectedYear}-${state.selectedMonth.toString().padStart(2, '0')}`) {
            if (oldBudget.monthYear === newBudget.monthYear) {
              state.totalAllocated = state.totalAllocated - (Number(oldBudget.allocated) || 0) + (Number(newBudget.allocated) || 0);
              state.totalSpent = state.totalSpent - (Number(oldBudget.spent) || 0) + (Number(newBudget.spent) || 0);
            } 
            else {
              state.totalAllocated += Number(newBudget.allocated) || 0;
              state.totalSpent += Number(newBudget.spent) || 0;
            }
          } 
          else if (oldBudget.monthYear === `${state.selectedYear}-${state.selectedMonth.toString().padStart(2, '0')}`) {
            state.totalAllocated -= Number(oldBudget.allocated) || 0;
            state.totalSpent -= Number(oldBudget.spent) || 0;
          }
          
          state.budgets[index] = newBudget;
        }
      })
      .addCase(updateBudget.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      .addCase(deleteBudget.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteBudget.fulfilled, (state, action) => {
        state.loading = false;
        const budget = state.budgets.find(b => b.id === action.payload);
        
        if (budget && budget.monthYear === `${state.selectedYear}-${state.selectedMonth.toString().padStart(2, '0')}`) {
          state.totalAllocated -= Number(budget.allocated) || 0;
          state.totalSpent -= Number(budget.spent) || 0;
        }
        
        state.budgets = state.budgets.filter(b => b.id !== action.payload);
      })
      .addCase(deleteBudget.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { setSelectedMonth, setSelectedYear } = budgetSlice.actions;

export default budgetSlice.reducer;
