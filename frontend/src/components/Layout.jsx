import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';

function getInitials(name) {
  if (!name) return 'CN';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Layout({
  user,
  onLogout,
  children,
  counts = {},
  resumeFilename = '',
  onTopSearch,
  searchPlaceholder = 'Search roles, skills, or companies...',
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [meta, setMeta] = useState({ jobs: undefined, applications: undefined, saved: undefined, resume_filename: '' });
  const navigate = useNavigate();

  const isEmployer = user?.role === 'employer';

  useEffect(() => {
    if (isEmployer) return;
    if (
      typeof counts.jobs === 'number' &&
      typeof counts.applications === 'number' &&
      typeof counts.saved === 'number' &&
      resumeFilename
    ) {
      return;
    }
    let active = true;
    apiRequest('/jobs/sidebar-meta')
      .then((res) => {
        if (active) setMeta(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isEmployer, counts.jobs, counts.applications, counts.saved, resumeFilename]);

  const effectiveCounts = {
    jobs: typeof counts.jobs === 'number' ? counts.jobs : meta.jobs,
    applications: typeof counts.applications === 'number' ? counts.applications : meta.applications,
    saved: typeof counts.saved === 'number' ? counts.saved : meta.saved,
  };
  const effectiveResume = resumeFilename || meta.resume_filename || '';

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onTopSearch) {
      onTopSearch(searchText);
    } else if (!isEmployer) {
      navigate(`/find-jobs?q=${encodeURIComponent(searchText.trim())}`);
    }
  };

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Primary Sidebar">
        <div>
          <div className="sidebar-brand">
            <Link to={isEmployer ? '/employer' : '/dashboard'} className="brand-link">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <rect width="28" height="28" rx="6" fill="#2563EB" />
                <path
                  d="M8 15.5C8 11.9101 10.9101 9 14.5 9H19.5V12H14.5C12.567 12 11 13.567 11 15.5C11 17.433 12.567 19 14.5 19H19.5V22H14.5C10.9101 22 8 19.0899 8 15.5Z"
                  fill="#FFFFFF"
                />
                <circle cx="18.5" cy="15.5" r="2.5" fill="#7C3AED" />
              </svg>
              <div className="brand-text">
                <span className="headline-sm" style={{ lineHeight: 1 }}>CareerNest AI</span>
                <span className="brand-subtitle">
                  {isEmployer ? 'Employer Portal' : 'Job Portal'}
                </span>
              </div>
            </Link>

            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Toggle navigation"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
          </div>

          <nav className={`sidebar-nav ${menuOpen ? 'open' : ''}`} aria-label="Main Navigation">
            {isEmployer ? (
              <>
                <NavLink
                  to="/employer"
                  end
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="nav-item-left">
                    <span className="material-symbols-outlined">dashboard</span>
                    <span>Employer Dashboard</span>
                  </span>
                </NavLink>
              </>
            ) : (
              <>
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="nav-item-left">
                    <span className="material-symbols-outlined">dashboard</span>
                    <span>Overview</span>
                  </span>
                </NavLink>

                <NavLink
                  to="/find-jobs"
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="nav-item-left">
                    <span className="material-symbols-outlined">work_outline</span>
                    <span>Find Jobs</span>
                  </span>
                  {typeof effectiveCounts.jobs === 'number' && (
                    <span className="nav-badge tabular-nums">{effectiveCounts.jobs}</span>
                  )}
                </NavLink>

                <NavLink
                  to="/applications"
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="nav-item-left">
                    <span className="material-symbols-outlined">description</span>
                    <span>Applications</span>
                  </span>
                  {typeof effectiveCounts.applications === 'number' && (
                    <span className="nav-count tabular-nums">{effectiveCounts.applications}</span>
                  )}
                </NavLink>

                <NavLink
                  to="/saved-jobs"
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="nav-item-left">
                    <span className="material-symbols-outlined">bookmark_border</span>
                    <span>Saved Jobs</span>
                  </span>
                  {typeof effectiveCounts.saved === 'number' && (
                    <span className="nav-count tabular-nums">{effectiveCounts.saved}</span>
                  )}
                </NavLink>

                <NavLink
                  to="/profile"
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="nav-item-left">
                    <span className="material-symbols-outlined">person_outline</span>
                    <span>My Profile</span>
                  </span>
                </NavLink>
              </>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="nav-item"
              style={{
                background: 'transparent',
                border: 'none',
                width: '100%',
                textAlign: 'left',
                cursor: 'pointer',
                marginTop: '8px',
              }}
            >
              <span className="nav-item-left">
                <span className="material-symbols-outlined">logout</span>
                <span>Log out</span>
              </span>
            </button>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-status-box">
            {isEmployer ? (
              <>
                <p className="label-md" style={{ margin: 0 }}>TF-IDF Matching Active</p>
                <p className="body-sm text-muted mt-xs">
                  Applicants are ranked automatically by skill and resume similarity.
                </p>
              </>
            ) : (
              <>
                <p className="label-md" style={{ margin: 0 }}>
                  {effectiveResume ? 'Resume Sync Active' : 'No Resume Uploaded'}
                </p>
                <p className="body-sm text-muted mt-xs">
                  {effectiveResume
                    ? `Matches updated from ${effectiveResume}`
                    : 'Upload a PDF resume in My Profile to improve match scores.'}
                </p>
              </>
            )}
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <form className="topbar-search" role="search" onSubmit={handleSearchSubmit}>
            <span className="material-symbols-outlined search-icon" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                if (onTopSearch) onTopSearch(e.target.value);
              }}
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
            />
          </form>

          <div className="topbar-right">
            <div className="divider-v" aria-hidden="true" />
            <Link to={isEmployer ? '/employer' : '/profile'} className="user-pill">
              <div className="avatar" aria-hidden="true">
                {getInitials(user?.name)}
              </div>
              <div className="user-meta">
                <span className="title-md" style={{ lineHeight: 1.2 }}>{user?.name}</span>
                <span className="label-sm text-muted" style={{ lineHeight: 1.2 }}>
                  {isEmployer ? user?.company_name || 'Employer' : user?.headline || 'Job Seeker'}
                </span>
              </div>
            </Link>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
