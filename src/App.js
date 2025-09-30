import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import StartPage from './Pages/StartPage';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import ResetPassword from './components/Auth/ResetPassword';
import Dashboard from './Pages/Dashboard';
import ExpenseHistory from './Pages/ExpenseHistory';
import AllocateBudget from './Pages/AllocateBudget';
import NewExpense from './Pages/NewExpense';
import Bills from './Pages/Bills';
import Borrowing from './Pages/Borrowing';
import Analyse from './Pages/Analyse';
import DashboardLayout from './components/DashboardLayout';
import './App.css';

const ProtectedRoute = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('billBuddyUser'));
    
    if (user) {
      setIsAuthenticated(true);
    }
    setIsLoading(false);
  }, []);

  if (isLoading) {
    return <div className="loading-container">Loading...</div>;
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }
  
  return children;
};

function App() {
  return (
    <div className="app-container">
      <Routes>
        <Route path="/" element={<StartPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        
        <Route path="/" element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="/expense-history" element={<ExpenseHistory />} />
          <Route path="/new-expense" element={<NewExpense />} />
          <Route path="/allocate-budget" element={<AllocateBudget />} />
          <Route path="/bills" element={<Bills />} />
          <Route path="/borrowing" element={<Borrowing />} />
          <Route path="/analyse" element={<Analyse />} />
        </Route>
      </Routes>
    </div>
  );
}

export default App;