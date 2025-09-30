import React from 'react';
import { useLocation } from 'react-router-dom';
import { auth } from '../firebase/firebase';
import '../CSS/Header.css';

const Header = () => {
  const location = useLocation();
  
  const getPageTitle = () => {
    const path = location.pathname.split('/')[1];
    if (!path) return 'Dashboard';
    return path.charAt(0).toUpperCase() + path.slice(1).replace(/-/g, ' ');
  };
  
  const user = auth.currentUser || JSON.parse(localStorage.getItem('billBuddyUser'));
  const userInitial = user?.displayName ? user.displayName[0] : user?.email?.[0] || 'U';
  
  return (
    <header className="app-header">
      <div className="header-title">
        <h1>{getPageTitle()}</h1>
      </div>
      
      <div className="header-controls">
        <div className="profile-container">
          <div className="profile-display">
            <div className="user-avatar">{userInitial}</div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;