import { useState } from 'react';
import { login } from '../services/authService';

export default function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState(() => localStorage.getItem('hse_remembered_username') || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(() => !!localStorage.getItem('hse_remembered_username'));

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    
    if(!username || !password) {
      setError('Please enter both username and password.');
      return;
    }

    const result = login(username, password);
    if (result.success) {
      if (rememberMe) {
        localStorage.setItem('hse_remembered_username', username);
      } else {
        localStorage.removeItem('hse_remembered_username');
      }
      onLoginSuccess(result.user);
    } else {
      setError(result.message);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <img src="/assets/laugfs-rubber-logo.webp" alt="LAUGFS Rubber Logo" className="login-logo" />
          <h1>HSE MASTER</h1>
          <p>HSE & ESG Performance Management System</p>
        </div>
        
        <form onSubmit={handleSubmit} className="login-form">
          {error && <div className="login-error">{error}</div>}
          
          <div className="field">
            <span>Username</span>
            <input 
              type="text" 
              value={username} 
              onChange={(e) => setUsername(e.target.value)} 
              placeholder="Enter username" 
              autoComplete="username"
            />
          </div>
          
          <div className="field">
            <span>Password</span>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              placeholder="Enter password" 
              autoComplete="current-password"
            />
          </div>

          <div className="login-actions">
            <label className="remember-me">
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} /> Remember username
            </label>
          </div>

          <button type="submit" className="primary-btn login-btn">Login to System</button>
        </form>

        <div className="login-footer">
          HSE V0.2.5 &copy; {new Date().getFullYear()} LAUGFS Corporation (Rubber) Limited
        </div>
      </div>
    </div>
  );
}
