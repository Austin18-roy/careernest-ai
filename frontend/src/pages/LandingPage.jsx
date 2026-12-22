import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/landing.css';

const POPULAR_SEARCHES = [
  'Frontend Developer',
  'Data Analyst',
  'UI/UX Designer',
  'Software Engineer',
  'Digital Marketing',
];

const SUPPORTED_LOCATIONS = ['Chennai', 'Bengaluru', 'Hyderabad', 'Coimbatore', 'Remote'];

export default function LandingPage({ user, onLogout }) {
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const buildFindJobsTarget = (q, loc) => {
    const params = new URLSearchParams();
    if (q && q.trim()) params.set('q', q.trim());
    if (loc && loc.trim()) params.set('location', loc.trim());
    const qs = params.toString();
    return qs ? `/find-jobs?${qs}` : '/find-jobs';
  };

  const goToProtectedOrLogin = (targetPath) => {
    if (user?.role === 'job_seeker') {
      navigate(targetPath);
    } else if (user?.role === 'employer') {
      navigate('/employer');
    } else {
      navigate(`/login?next=${encodeURIComponent(targetPath)}`);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    goToProtectedOrLogin(buildFindJobsTarget(keyword, location));
  };

  const handlePopularClick = (term) => {
    setKeyword(term);
    goToProtectedOrLogin(buildFindJobsTarget(term, location));
  };

  const isJobSeeker = user?.role === 'job_seeker';
  const isEmployer = user?.role === 'employer';

  return (
    <div className="landing-page">
      {/* Top Navigation */}
      <header className="lp-header">
        <div className="lp-nav-inner">
          <Link to="/" className="lp-brand">
            <svg width="30" height="30" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect width="28" height="28" rx="6" fill="#2563EB" />
              <path
                d="M8 15.5C8 11.9101 10.9101 9 14.5 9H19.5V12H14.5C12.567 12 11 13.567 11 15.5C11 17.433 12.567 19 14.5 19H19.5V22H14.5C10.9101 22 8 19.0899 8 15.5Z"
                fill="#FFFFFF"
              />
              <circle cx="18.5" cy="15.5" r="2.5" fill="#7C3AED" />
            </svg>
            <span>CareerNest AI</span>
          </Link>

          <nav className="lp-nav-links" aria-label="Primary Navigation">
            <Link to="/" className="lp-nav-link active">Home</Link>
            <button
              type="button"
              className="lp-nav-link"
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              onClick={() => goToProtectedOrLogin('/find-jobs')}
            >
              Find Jobs
            </button>
          </nav>

          <div className="lp-nav-actions">
            {isJobSeeker ? (
              <>
                <Link to="/dashboard" className="lp-btn lp-btn-outline">Dashboard</Link>
                <Link to="/profile" className="lp-btn lp-btn-primary">Upload Resume</Link>
                <button type="button" className="lp-btn lp-btn-ghost" onClick={onLogout}>
                  Log out
                </button>
              </>
            ) : isEmployer ? (
              <>
                <Link to="/employer" className="lp-btn lp-btn-primary">Employer Dashboard</Link>
                <button type="button" className="lp-btn lp-btn-ghost" onClick={onLogout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="lp-btn lp-btn-ghost">Login</Link>
                <Link to="/register" className="lp-btn lp-btn-outline">Sign Up</Link>
                <Link to="/register?role=employer" className="lp-btn lp-btn-primary">
                  Post a Job
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="lp-mobile-toggle"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            <span className="material-symbols-outlined">menu</span>
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="lp-mobile-menu">
            <Link to="/" className="lp-nav-link active" onClick={() => setMobileMenuOpen(false)}>
              Home
            </Link>
            <button
              type="button"
              className="lp-nav-link"
              style={{ background: 'none', border: 'none', textAlign: 'left', padding: '4px 0', cursor: 'pointer' }}
              onClick={() => {
                setMobileMenuOpen(false);
                goToProtectedOrLogin('/find-jobs');
              }}
            >
              Find Jobs
            </button>
            {isJobSeeker ? (
              <>
                <Link to="/dashboard" className="lp-btn lp-btn-outline" onClick={() => setMobileMenuOpen(false)}>
                  Dashboard
                </Link>
                <Link to="/profile" className="lp-btn lp-btn-primary" onClick={() => setMobileMenuOpen(false)}>
                  Upload Resume
                </Link>
                <button type="button" className="lp-btn lp-btn-ghost" onClick={onLogout}>
                  Log out
                </button>
              </>
            ) : isEmployer ? (
              <>
                <Link to="/employer" className="lp-btn lp-btn-primary" onClick={() => setMobileMenuOpen(false)}>
                  Employer Dashboard
                </Link>
                <button type="button" className="lp-btn lp-btn-ghost" onClick={onLogout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="lp-btn lp-btn-outline" onClick={() => setMobileMenuOpen(false)}>
                  Login
                </Link>
                <Link to="/register" className="lp-btn lp-btn-outline" onClick={() => setMobileMenuOpen(false)}>
                  Sign Up
                </Link>
                <Link to="/register?role=employer" className="lp-btn lp-btn-primary" onClick={() => setMobileMenuOpen(false)}>
                  Post a Job
                </Link>
              </>
            )}
          </div>
        )}
      </header>

      {/* Hero Section */}
      <main>
        <section className="lp-hero">
          <div>
            <span className="lp-eyebrow">TF-IDF &amp; Skill-Based Matching</span>
            <h1 className="lp-hero-title">
              Discover Your Dream Career with AI-Powered Job Matching
            </h1>
            <p className="lp-hero-subtitle">
              Connect your skills, experience and ambitions with the right career opportunities.
            </p>

            {/* Search Component */}
            <form className="lp-search-box" onSubmit={handleSearchSubmit} role="search">
              <div className="lp-search-field">
                <span className="material-symbols-outlined" aria-hidden="true">search</span>
                <input
                  type="search"
                  className="lp-search-input"
                  placeholder="Job title, skills or company"
                  aria-label="Job title, skills or company"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>

              <div className="lp-search-divider" aria-hidden="true" />

              <div className="lp-search-field">
                <span className="material-symbols-outlined" aria-hidden="true">location_on</span>
                <select
                  className="lp-search-select"
                  aria-label="City, state or remote"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                >
                  <option value="">City, state or remote</option>
                  {SUPPORTED_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </div>

              <button type="submit" className="lp-btn lp-btn-primary">
                Search Jobs
              </button>
            </form>

            {/* Popular Searches */}
            <div className="lp-popular-row">
              <span className="lp-popular-label">Popular searches:</span>
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  className="lp-popular-chip"
                  onClick={() => handlePopularClick(term)}
                >
                  {term}
                </button>
              ))}
            </div>

            {/* Main Action Buttons */}
            <div className="lp-hero-ctas">
              <button
                type="button"
                className="lp-btn lp-btn-primary"
                onClick={() => goToProtectedOrLogin('/find-jobs')}
              >
                Explore Jobs
              </button>
              <button
                type="button"
                className="lp-btn lp-btn-outline"
                onClick={() => goToProtectedOrLogin('/profile')}
              >
                Upload Resume
              </button>
            </div>
          </div>

          {/* Right-Side Illustrative Panel */}
          <aside className="lp-preview-card" aria-label="Example AI Job Match Preview">
            <div className="lp-preview-header">
              <div>
                <p style={{ margin: 0, fontWeight: 600, fontSize: '14px', color: '#0F172A' }}>
                  Explainable Skill Match
                </p>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#627188' }}>
                  How CareerNest ranks openings for your profile
                </p>
              </div>
              <span className="lp-example-tag">Example Preview</span>
            </div>

            <div className="lp-preview-item">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <strong style={{ fontSize: '14px', color: '#0F172A' }}>Sample Role: Web Developer</strong>
                <span className="lp-match-pill">Example: 88% Match</span>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#627188' }}>
                Combines PDF resume text, profile skills, and TF-IDF similarity.
              </p>
              <div className="lp-skill-row">
                <span className="lp-skill-pill">Python ✓</span>
                <span className="lp-skill-pill">React ✓</span>
                <span className="lp-skill-pill">SQL ✓</span>
                <span className="lp-skill-pill missing">Docker (Missing)</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#627188' }}>
              <span>1. Upload PDF resume</span>
              <span>2. Extract skills</span>
              <span>3. Track applications</span>
            </div>
          </aside>
        </section>

        {/* Grounded How It Works Section */}
        <section className="lp-section">
          <div className="lp-section-inner">
            <h2 className="lp-section-title">How CareerNest AI Works</h2>
            <p style={{ margin: 0, fontSize: '14px', color: '#627188' }}>
              Practical tools for students, freshers, and hiring teams.
            </p>

            <div className="lp-steps-grid">
              <div className="lp-step-card">
                <span className="lp-step-num">1</span>
                <h3 style={{ margin: '0 0 6px', fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                  Upload Your PDF Resume
                </h3>
                <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.55, color: '#627188' }}>
                  CareerNest extracts text from your PDF resume and automatically detects technical skills to complete your profile.
                </p>
              </div>

              <div className="lp-step-card">
                <span className="lp-step-num">2</span>
                <h3 style={{ margin: '0 0 6px', fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                  Compare Skills Transparently
                </h3>
                <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.55, color: '#627188' }}>
                  See your job match score alongside matched skills and missing skills using TF-IDF and cosine similarity.
                </p>
              </div>

              <div className="lp-step-card">
                <span className="lp-step-num">3</span>
                <h3 style={{ margin: '0 0 6px', fontSize: '15px', fontWeight: 600, color: '#0F172A' }}>
                  Apply &amp; Track Vacancies
                </h3>
                <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.55, color: '#627188' }}>
                  Apply to active openings, save roles for later, and track employer status updates from Pending to Shortlisted.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <span>CareerNest AI — Job Recommendation &amp; Recruitment Portal</span>
          <div style={{ display: 'flex', gap: '16px' }}>
            <Link to="/login" className="lp-nav-link">Login</Link>
            <Link to="/register" className="lp-nav-link">Sign Up</Link>
            <Link to="/register?role=employer" className="lp-nav-link">Post a Job</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
