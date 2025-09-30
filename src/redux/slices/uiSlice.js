import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  notifications: [],
  sidebarOpen: true,
  theme: localStorage.getItem('theme') || 'dark'
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    addNotification: (state, action) => {
      state.notifications.push({
        id: Date.now(),
        ...action.payload
      });
    },
    removeNotification: (state, action) => {
      state.notifications = state.notifications.filter(
        notification => notification.id !== action.payload
      );
    },
    clearNotifications: (state) => {
      state.notifications = [];
    },
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action) => {
      state.sidebarOpen = action.payload;
    },
    setTheme: (state, action) => {
      state.theme = action.payload;
      localStorage.setItem('theme', action.payload);
    }
  }
});

export const { 
  addNotification, 
  removeNotification, 
  clearNotifications,
  toggleSidebar,
  setSidebarOpen,
  setTheme
} = uiSlice.actions;

export default uiSlice.reducer;