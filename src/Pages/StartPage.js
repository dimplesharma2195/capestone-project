import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../CSS/StartPage.css';

export default function StartPage() {
  const nav = useNavigate();
  return (
    <div className="landing">
      <div className="overlay" />
      <div className="content">
        <h1>Meet financial freedom with BillBuddy</h1>
        <p>The application designed to revolutionize how you manage your expenses and split bills with friends.</p>
        <div className="buttons">
          <button onClick={() => nav('/login')}>Log in</button>
          <button onClick={() => nav('/register')}>Create Account</button>
        </div>
      </div>
    </div>
  );
}
