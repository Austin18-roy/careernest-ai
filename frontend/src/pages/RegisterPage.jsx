import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../services/api';

export default function RegisterPage({ onAuthSuccess }) {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'employer' ? 'employer' : 'job_seeker';
  const [role, setRole] = useState(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [headline, setHeadline] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || password.length < 6) {
      setError('Please enter your name, a valid email, and a password of at least 6 characters.');
      return;
    }
    if (role === 'employer' && !companyName.trim()) {
      setError('Please enter your company name.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          company_name: companyName.trim(),
          headline: headline.trim(),
        }),
      });
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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
              <p className="body-sm text-muted">Create your portal account</p>
            </div>
          </div>

          <h2 className="headline-lg mb-sm">Register</h2>

          {error && <div className="alert alert-error mb-md">{error}</div>}

          <form onSubmit={handleSubmit} className="flex-col gap-md">
            <div>
              <span className="field-label">Account Type</span>
              <div className="flex-row gap-sm">
                <button
                  type="button"
                  className={`btn ${role === 'job_seeker' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => setRole('job_seeker')}
                >
                  Job Seeker
                </button>
                <button
                  type="button"
                  className={`btn ${role === 'employer' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => setRole('employer')}
                >
                  Employer
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reg-name" className="field-label">Full Name</label>
              <input
                id="reg-name"
                type="text"
                className="input"
                placeholder="e.g. Ananya Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="field-label">Email Address</label>
              <input
                id="reg-email"
                type="email"
                className="input"
                placeholder="you@college.edu.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {role === 'employer' ? (
              <div>
                <label htmlFor="reg-company" className="field-label">Company Name</label>
                <input
                  id="reg-company"
                  type="text"
                  className="input"
                  placeholder="e.g. TechNova Solutions"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                />
              </div>
            ) : (
              <div>
                <label htmlFor="reg-headline" className="field-label">Academic / Role Headline (Optional)</label>
                <input
                  id="reg-headline"
                  type="text"
                  className="input"
                  placeholder="e.g. B.Tech CS · Sem 7"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                />
              </div>
            )}

            <div>
              <label htmlFor="reg-password" className="field-label">Password (min 6 characters)</label>
              <input
                id="reg-password"
                type="password"
                className="input"
                placeholder="Create a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '10px' }}>
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="body-sm text-muted mt-md" style={{ textAlign: 'center' }}>
            Already have an account?{' '}
            <Link to="/login" className="link-action">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
