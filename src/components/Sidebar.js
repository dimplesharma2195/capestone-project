import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase/firebase';
import '../CSS/Sidebar.css';

const Sidebar = () => {
  const navigate = useNavigate();
  
  React.useEffect(() => {
    const user = auth.currentUser;
    if (user) {
      localStorage.setItem('billBuddyUser', JSON.stringify({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
      }));
    }
  }, []);
  
  const handleLogout = async () => {
    try {
      await signOut(auth);
      localStorage.removeItem('billBuddyUser');
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };
  
  return (
    <div className="sidebar">
      <div className="logo">
        <h2>$BillBuddy</h2>
      </div>
      <nav className="sidebar-menu">
        <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>
          <i className="fas fa-home"></i>
          <span>Dashboard</span>
        </NavLink>
        <NavLink to="/expense-history" className={({ isActive }) => isActive ? 'active' : ''}>
          <i className="fas fa-history"></i>
          <span>Expense History</span>
        </NavLink>
        <NavLink to="/new-expense" className={({ isActive }) => isActive ? 'active' : ''}>
          <i className="fas fa-plus-circle"></i>
          <span>New Expense</span>
        </NavLink>
        <NavLink to="/allocate-budget" className={({ isActive }) => isActive ? 'active' : ''}>
          <i className="fas fa-wallet"></i>
          <span>Allocate Budget</span>
        </NavLink>
        <NavLink to="/bills" className={({ isActive }) => isActive ? 'active' : ''}>
          <i className="fas fa-file-invoice-dollar"></i>
          <span>Bills</span>
        </NavLink>
        <NavLink to="/borrowing" className={({ isActive }) => isActive ? 'active' : ''}>
          <i className="fas fa-hand-holding-usd"></i>
          <span>Borrowing</span>
        </NavLink>
        <NavLink to="/analyse" className={({ isActive }) => isActive ? 'active' : ''}>
          <i className="fas fa-chart-pie"></i>
          <span>Analyse</span>
        </NavLink>
      </nav>
      <div className="logout-container">
        <button onClick={handleLogout} className="logout-button">
          <i className="fas fa-sign-out-alt"></i>
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;