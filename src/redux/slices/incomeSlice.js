import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// Firebase API endpoint
const FIREBASE_URL = 'https://project-3-e7e0d-default-rtdb.firebaseio.com';

// Initial state
const initialState = {
  incomes: [],
  loading: false,
  error: null,
  totalIncome: 0
};

// Async thunks for income management
export const fetchIncomes = createAsyncThunk(
  'incomes/fetchIncomes',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${FIREBASE_URL}/incomes.json`);
      const incomes = [];
      
      if (response.data) {
        Object.keys(response.data).forEach(key => {
          incomes.push({
            id: key,
            ...response.data[key]
          });
        });
      }
      
      return incomes;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const addIncome = createAsyncThunk(
  'incomes/addIncome',
  async (income, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${FIREBASE_URL}/incomes.json`, income);
      return { id: response.data.name, ...income };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateIncome = createAsyncThunk(
  'incomes/updateIncome',
  async ({ id, income }, { rejectWithValue }) => {
    try {
      await axios.put(`${FIREBASE_URL}/incomes/${id}.json`, income);
      return { id, ...income };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteIncome = createAsyncThunk(
  'incomes/deleteIncome',
  async (id, { rejectWithValue }) => {
    try {
      await axios.delete(`${FIREBASE_URL}/incomes/${id}.json`);
      return id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Income slice
const incomeSlice = createSlice({
  name: 'incomes',
  initialState,
  reducers: {
    // Get total income for a specific month
    calculateMonthlyIncome: (state, action) => {
      const { month, year } = action.payload;
      const monthYear = `${year}-${month.toString().padStart(2, '0')}`;
      
      const monthlyIncome = state.incomes
        .filter(income => income.monthYear === monthYear)
        .reduce((sum, income) => sum + Number(income.amount), 0);
      
      state.totalIncome = monthlyIncome;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch incomes cases
      .addCase(fetchIncomes.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchIncomes.fulfilled, (state, action) => {
        state.loading = false;
        state.incomes = action.payload;
      })
      .addCase(fetchIncomes.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Add income cases
      .addCase(addIncome.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addIncome.fulfilled, (state, action) => {
        state.loading = false;
        state.incomes.push(action.payload);
      })
      .addCase(addIncome.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Update income cases
      .addCase(updateIncome.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateIncome.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.incomes.findIndex(i => i.id === action.payload.id);
        if (index !== -1) {
          state.incomes[index] = action.payload;
        }
      })
      .addCase(updateIncome.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Delete income cases
      .addCase(deleteIncome.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteIncome.fulfilled, (state, action) => {
        state.loading = false;
        state.incomes = state.incomes.filter(i => i.id !== action.payload);
      })
      .addCase(deleteIncome.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { calculateMonthlyIncome } = incomeSlice.actions;

export default incomeSlice.reducer;