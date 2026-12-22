import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';

export default function LoginPage({ onAuthSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
    setError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="card card-lg">
          <div className="flex-row gap-sm mb-md">
            <svg width="32" height="32" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect width="28" height="28" rx="6" fill="#2563EB" />
              <path
                d="M8 15.5C8 11.9101 10.9101 9 14.5 9H19.5V12H14.5C12.567 12 11 13.567 11 15.5C11 17.433 12.567 19 14.5 19H19.5V22H14.5C10.9101 22 8 19.0899 8 15.5Z"
                fill="#FFFFFF"
              />
              <circle cx="18.5" cy="15.5" r="2.5" fill="#7C3AED" />
            </svg>
            <div>
              <h1 className="headline-md">CareerNest AI</h1>
              <p className="body-sm text-muted">AI-Based Job Recommendation Portal</p>
            </div>
          </div>

          <h2 className="headline-lg mb-sm">Sign in to your account</h2>
          <p className="body-sm text-muted mb-md">
            Access personalized job matches or manage your company job postings.
          </p>

          {error && <div className="alert alert-error mb-md">{error}</div>}

          <form onSubmit={handleSubmit} className="flex-col gap-md">
            <div>
              <label htmlFor="login-email" className="field-label">Email Address</label>
              <input
                id="login-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="field-label">Password</label>
              <input
                id="login-password"
                type="password"
                className="input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '10px' }}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="body-sm text-muted mt-md" style={{ textAlign: 'center' }}>
            New to CareerNest?{' '}
            <Link to="/register" className="link-action">Create an account</Link>
          </p>
        </div>

        <div className="demo-box">
          <p className="label-md mb-sm">Demo Accounts (Password: password123)</p>
          <div className="flex-col gap-sm">
            <div className="flex-between">
              <span className="body-sm text-muted">Job Seeker: alex@careernest.in</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemo('alex@careernest.in')}>
                Use
              </button>
            </div>
            <div className="flex-between">
              <span className="body-sm text-muted">Employer: priya@technova.in</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemo('priya@technova.in')}>
                Use
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
