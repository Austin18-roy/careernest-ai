import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { apiRequest, getToken, setToken } from './services/api';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import OverviewDashboard from './pages/OverviewDashboard';
import FindJobsPage from './pages/FindJobsPage';
import JobDetailsPage from './pages/JobDetailsPage';
import MyProfilePage from './pages/MyProfilePage';
import ApplicationsPage from './pages/ApplicationsPage';
import SavedJobsPage from './pages/SavedJobsPage';
import EmployerDashboardPage from './pages/EmployerDashboardPage';

function ProtectedRoute({ user, requiredRole, children }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={user.role === 'employer' ? '/employer' : '/dashboard'} replace />;
  }
  return children;
}

function AuthRedirect({ user, defaultHome }) {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const next = params.get('next');
  if (user?.role === 'job_seeker' && next && next.startsWith('/')) {
    return <Navigate to={next} replace />;
  }
  return <Navigate to={defaultHome} replace />;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    apiRequest('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setToken(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('careernest:unauthorized', onUnauthorized);
    return () => window.removeEventListener('careernest:unauthorized', onUnauthorized);
  }, []);

  const handleAuthSuccess = (token, userData) => {
    setToken(token);
    setUser(userData);
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore logout network error and clear local token
    }
    setToken(null);
    setUser(null);
  };

  if (checkingAuth) {
    return (
      <div className="auth-page">
        <div className="card">Loading CareerNest...</div>
      </div>
    );
  }

  const defaultHome = user
    ? user.role === 'employer'
      ? '/employer'
      : '/dashboard'
    : '/login';

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage user={user} onLogout={handleLogout} />} />
        <Route
          path="/login"
          element={
            user ? (
              <AuthRedirect user={user} defaultHome={defaultHome} />
            ) : (
              <LoginPage onAuthSuccess={handleAuthSuccess} />
            )
          }
        />
        <Route
          path="/register"
          element={
            user ? (
              <AuthRedirect user={user} defaultHome={defaultHome} />
            ) : (
              <RegisterPage onAuthSuccess={handleAuthSuccess} />
            )
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute user={user} requiredRole="job_seeker">
              <OverviewDashboard user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/find-jobs"
          element={
            <ProtectedRoute user={user} requiredRole="job_seeker">
              <FindJobsPage user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/jobs/:id"
          element={
            <ProtectedRoute user={user} requiredRole="job_seeker">
              <JobDetailsPage user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute user={user} requiredRole="job_seeker">
              <MyProfilePage
                user={user}
                onUserUpdate={(updated) => setUser(updated)}
                onLogout={handleLogout}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/applications"
          element={
            <ProtectedRoute user={user} requiredRole="job_seeker">
              <ApplicationsPage user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/saved-jobs"
          element={
            <ProtectedRoute user={user} requiredRole="job_seeker">
              <SavedJobsPage user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/employer"
          element={
            <ProtectedRoute user={user} requiredRole="employer">
              <EmployerDashboardPage user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to={defaultHome} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
