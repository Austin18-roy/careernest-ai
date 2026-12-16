import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import Layout from '../components/Layout';
import JobCard from '../components/JobCard';

function formatShortDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-IN', { month: 'short', day: '2-digit' });
}

function getStatusBadgeClass(status) {
  if (status === 'Shortlisted') return 'badge badge-success';
  if (status === 'Reviewed') return 'badge badge-warning';
  if (status === 'Rejected') return 'badge badge-error';
  return 'badge badge-muted';
}

function proficiencyWidth(prof) {
  if (prof === 'Advanced') return '90%';
  if (prof === 'Intermediate') return '75%';
  return '55%';
}

export default function OverviewDashboard({ user, onLogout }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyJobId, setBusyJobId] = useState(null);
  const [searchFilter, setSearchFilter] = useState('');

  const loadDashboard = async () => {
    try {
      const res = await apiRequest('/jobs/dashboard');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleSaveToggle = async (job) => {
    setBusyJobId(job.id);
    setFeedback('');
    try {
      if (job.is_saved) {
        await apiRequest(`/jobs/${job.id}/save`, { method: 'DELETE' });
      } else {
        await apiRequest(`/jobs/${job.id}/save`, { method: 'POST' });
      }
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyJobId(null);
    }
  };

  const handleApply = async (job) => {
    setBusyJobId(job.id);
    setFeedback('');
    setError('');
    try {
      const res = await apiRequest(`/jobs/${job.id}/apply`, { method: 'POST' });
      setFeedback(res.message);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyJobId(null);
    }
  };

  const stats = data?.stats || {};
  const completion = data?.completion || { percentage: 0, next_tip: '' };
  const recommendedJobs = (data?.recommended_jobs || []).filter((job) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return `${job.title} ${job.company} ${(job.required_skills || []).join(' ')} ${job.location}`
      .toLowerCase()
      .includes(q);
  });

  const firstName = (user?.name || 'there').split(' ')[0];
  const topSkillNames = (data?.skills || []).slice(0, 3).map((s) => s.name).join(', ');

  return (
    <Layout
      user={user}
      onLogout={onLogout}
      counts={{
        jobs: stats.recommended_count,
        applications: stats.applications_count,
        saved: stats.saved_count,
      }}
      resumeFilename={data?.profile?.resume_filename || ''}
      onTopSearch={setSearchFilter}
    >
      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {loading ? (
        <div className="card">Loading your dashboard...</div>
      ) : (
        <>
          {/* Welcome Row + Profile Completion */}
          <section className="card card-lg flex-between flex-wrap" style={{ gap: '20px' }}>
            <div style={{ flex: '1 1 320px' }}>
              <h1 className="headline-lg">Welcome back, {firstName}</h1>
              <p className="body-md text-muted mt-xs">
                {topSkillNames
                  ? `Here are your top job matches based on your ${topSkillNames} profile.`
                  : 'Add your skills or upload your PDF resume in My Profile to get personalized job matches.'}
              </p>
            </div>

            <div className="subtle-box" style={{ width: '100%', maxWidth: '320px' }}>
              <div className="flex-between mb-sm">
                <span className="label-md">Profile Completion</span>
                <span className="label-md text-teal tabular-nums">{completion.percentage}%</span>
              </div>
              <div
                className="progress-track"
                role="progressbar"
                aria-valuenow={completion.percentage}
                aria-valuemin="0"
                aria-valuemax="100"
              >
                <div className="progress-fill" style={{ width: `${completion.percentage}%` }} />
              </div>
              <div className="flex-between mt-sm">
                <span className="body-sm text-muted">{completion.next_tip}</span>
                <Link to="/profile" className="link-action" style={{ flexShrink: 0 }}>
                  {completion.percentage < 100 ? 'Complete' : 'View'}
                </Link>
              </div>
            </div>
          </section>

          {/* Three Compact Statistics */}
          <section className="stats-grid" aria-label="Key Statistics">
            <article className="card flex-col" style={{ justifyContent: 'space-between' }}>
              <div className="flex-between mb-sm">
                <span className="body-sm text-muted">Available Jobs</span>
                <span className="material-symbols-outlined text-teal">auto_awesome</span>
              </div>
              <div className="flex-between" style={{ alignItems: 'baseline' }}>
                <p className="metric-lg tabular-nums">{stats.recommended_count || 0}</p>
                <span className="label-sm text-teal">Ranked by TF-IDF</span>
              </div>
            </article>

            <article className="card flex-col" style={{ justifyContent: 'space-between' }}>
              <div className="flex-between mb-sm">
                <span className="body-sm text-muted">Applications</span>
                <span className="material-symbols-outlined text-muted">send</span>
              </div>
              <div className="flex-between" style={{ alignItems: 'baseline' }}>
                <p className="metric-lg tabular-nums">{stats.applications_count || 0}</p>
                <span className="label-sm text-muted tabular-nums">
                  {stats.in_review_count || 0} active
                </span>
              </div>
            </article>

            <article className="card flex-col" style={{ justifyContent: 'space-between' }}>
              <div className="flex-between mb-sm">
                <span className="body-sm text-muted">Saved Jobs</span>
                <span className="material-symbols-outlined text-muted">bookmark_border</span>
              </div>
              <div className="flex-between" style={{ alignItems: 'baseline' }}>
                <p className="metric-lg tabular-nums">{stats.saved_count || 0}</p>
                <Link to="/saved-jobs" className="link-action">View saved</Link>
              </div>
            </article>
          </section>

          {/* Two-Column Body */}
          <div className="two-col-grid">
            <div className="flex-col gap-lg">
              <section className="flex-col gap-md">
                <div className="flex-between">
                  <h2 className="headline-md">Recommended for you</h2>
                  <Link to="/find-jobs" className="link-action">
                    View all {stats.recommended_count || 0} matches
                  </Link>
                </div>

                {recommendedJobs.length === 0 ? (
                  <div className="card" style={{ textAlign: 'center', padding: '24px' }}>
                    <p className="title-md">No matching roles found</p>
                    <p className="body-sm text-muted mt-xs">
                      Try clearing your search or browsing all available jobs.
                    </p>
                  </div>
                ) : (
                  recommendedJobs.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      onSaveToggle={handleSaveToggle}
                      onApply={handleApply}
                      busyJobId={busyJobId}
                      showDescription={false}
                    />
                  ))
                )}
              </section>

              <section className="card">
                <div className="card-header-row">
                  <h2 className="headline-sm">Recent Application Activity</h2>
                  <Link to="/applications" className="link-action">View all</Link>
                </div>

                {(data?.recent_applications || []).length === 0 ? (
                  <p className="body-sm text-muted">
                    You have not applied to any jobs yet. Browse Find Jobs to submit your first application.
                  </p>
                ) : (
                  <ul className="list-divided">
                    {data.recent_applications.map((app) => (
                      <li key={app.id} className="flex-between flex-wrap">
                        <div>
                          <p className="title-md">{app.job_title}</p>
                          <p className="body-sm text-muted">
                            {app.company} · {app.location} · Applied {formatShortDate(app.applied_at)}
                          </p>
                        </div>
                        <span className={getStatusBadgeClass(app.status)}>{app.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            {/* Right Sidebar Panel: Top Skills */}
            <aside className="card">
              <div className="card-header-row">
                <h2 className="headline-sm">Your Top Skills</h2>
                <Link to="/profile" className="link-action">Edit</Link>
              </div>
              <p className="body-sm text-muted mb-md">
                Used by the TF-IDF recommendation engine to rank job matches.
              </p>

              {(data?.skills || []).length === 0 ? (
                <p className="body-sm text-muted">
                  No skills added yet. <Link to="/profile" className="link-action">Add skills</Link>
                </p>
              ) : (
                <ul className="flex-col gap-md" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {data.skills.map((skill) => (
                    <li key={skill.id}>
                      <div className="flex-between" style={{ marginBottom: '4px' }}>
                        <span className="label-md">{skill.name}</span>
                        <span className="label-sm text-muted">{skill.proficiency}</span>
                      </div>
                      <div className="progress-track progress-track-sm">
                        <div
                          className="progress-fill"
                          style={{ width: proficiencyWidth(skill.proficiency) }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {(data?.missing_skills || []).length > 0 && (
                <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--color-outline)' }}>
                  <p className="label-sm text-muted mb-sm">Missing from top matches</p>
                  <div className="flex-row flex-wrap gap-xs">
                    {data.missing_skills.map((ms) => (
                      <span key={ms} className="skill-chip skill-chip-missing">{ms}</span>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </>
      )}
    </Layout>
  );
}
