import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../services/api';
import Layout from '../components/Layout';

function formatDate(iso) {
  if (!iso) return 'Recently';
  return new Date(iso).toLocaleDateString('en-IN', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

export default function JobDetailsPage({ user, onLogout }) {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadJob = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/jobs/${id}`);
      setJob(data.job);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJob();
  }, [id]);

  const handleSaveToggle = async () => {
    if (!job) return;
    setBusy(true);
    setFeedback('');
    setError('');
    try {
      if (job.is_saved) {
        await apiRequest(`/jobs/${job.id}/save`, { method: 'DELETE' });
        setFeedback('Removed from saved jobs.');
      } else {
        await apiRequest(`/jobs/${job.id}/save`, { method: 'POST' });
        setFeedback('Job saved.');
      }
      await loadJob();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleApply = async () => {
    if (!job) return;
    setBusy(true);
    setFeedback('');
    setError('');
    try {
      const res = await apiRequest(`/jobs/${job.id}/apply`, { method: 'POST' });
      setFeedback(res.message);
      await loadJob();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const isClosedOrFilled =
    job && (job.status === 'Closed' || (job.remaining_openings ?? 1) <= 0);
  const matchedSet = new Set((job?.matching_skills || []).map((s) => s.toLowerCase()));

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="flex-between flex-wrap">
        <Link to="/find-jobs" className="link-action">
          ← Back to Find Jobs
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {loading ? (
        <div className="card">Loading job details...</div>
      ) : !job ? (
        <div className="card">Job not found.</div>
      ) : (
        <article className="card card-lg flex-col gap-lg">
          {/* Header */}
          <header
            className="flex-between flex-wrap"
            style={{ alignItems: 'flex-start', paddingBottom: '16px', borderBottom: '1px solid var(--color-outline)' }}
          >
            <div>
              <div className="flex-row flex-wrap gap-sm">
                <h1 className="headline-lg">{job.title}</h1>
                <span className="badge badge-match tabular-nums">{job.match_score}% Match</span>
                {isClosedOrFilled && <span className="badge badge-error">Closed / Filled</span>}
              </div>
              <p className="body-md text-muted mt-xs">
                {job.company} · {job.location} ({job.work_mode || 'On-site'})
              </p>
              <p className="label-sm text-muted mt-xs">
                Posted {formatDate(job.created_at)} · Industry: {job.industry || 'Software & IT'}
              </p>
            </div>

            <div className="flex-row gap-sm">
              <button
                type="button"
                disabled={busy}
                className={`btn ${job.is_saved ? 'btn-saved' : 'btn-secondary'}`}
                onClick={handleSaveToggle}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '16px' }} aria-hidden="true">
                  {job.is_saved ? 'bookmark' : 'bookmark_border'}
                </span>
                <span>{job.is_saved ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                disabled={busy || job.is_applied || isClosedOrFilled}
                className="btn btn-primary"
                onClick={handleApply}
              >
                {job.is_applied
                  ? `Applied (${job.application_status || 'Pending'})`
                  : isClosedOrFilled
                  ? 'Positions Filled'
                  : busy
                  ? 'Applying...'
                  : 'Apply Now'}
              </button>
            </div>
          </header>

          {/* Key Details Grid */}
          <section className="form-grid-2 subtle-box" aria-label="Job Summary">
            <div>
              <span className="label-sm text-muted">Salary / Stipend</span>
              <p className="title-md tabular-nums mt-xs">{job.salary_range}</p>
            </div>
            <div>
              <span className="label-sm text-muted">Employment Type &amp; Work Mode</span>
              <p className="title-md mt-xs">
                {job.job_type} · {job.work_mode || 'On-site'}
              </p>
            </div>
            <div>
              <span className="label-sm text-muted">Experience Level</span>
              <p className="title-md mt-xs">{job.experience_level}</p>
            </div>
            <div>
              <span className="label-sm text-muted">Vacancies</span>
              <p className="title-md tabular-nums mt-xs">
                {isClosedOrFilled
                  ? `0 of ${job.total_openings ?? 1} remaining (Filled)`
                  : `${job.remaining_openings ?? 1} of ${job.total_openings ?? 1} openings remaining`}
              </p>
            </div>
          </section>

          {/* Required Skills */}
          <section>
            <h2 className="headline-sm mb-sm">Required Skills</h2>
            <div className="flex-row flex-wrap gap-sm">
              {(job.required_skills || []).map((skill) => {
                const isMatched = matchedSet.has(skill.toLowerCase());
                return (
                  <span
                    key={skill}
                    className={`skill-chip ${isMatched ? 'skill-chip-match' : ''}`}
                  >
                    {skill}
                  </span>
                );
              })}
            </div>
            {job.match_explanation && (
              <p className="body-sm text-muted mt-sm">{job.match_explanation}</p>
            )}
            {!job.match_explanation && job.missing_skills && job.missing_skills.length > 0 && (
              <p className="body-sm text-muted mt-sm">
                Missing from your profile: {job.missing_skills.join(', ')}
              </p>
            )}
          </section>

          {/* Description */}
          {job.description && (
            <section>
              <h2 className="headline-sm mb-sm">Job Description</h2>
              <p className="body-md text-muted" style={{ whiteSpace: 'pre-line' }}>
                {job.description}
              </p>
            </section>
          )}

          {/* Responsibilities */}
          {job.responsibilities && (
            <section>
              <h2 className="headline-sm mb-sm">Responsibilities</h2>
              <p className="body-md text-muted" style={{ whiteSpace: 'pre-line' }}>
                {job.responsibilities}
              </p>
            </section>
          )}

          {/* Qualifications */}
          {job.qualifications && (
            <section>
              <h2 className="headline-sm mb-sm">Qualifications</h2>
              <p className="body-md text-muted" style={{ whiteSpace: 'pre-line' }}>
                {job.qualifications}
              </p>
            </section>
          )}

          {/* Benefits */}
          {job.benefits && (
            <section>
              <h2 className="headline-sm mb-sm">Benefits</h2>
              <p className="body-md text-muted" style={{ whiteSpace: 'pre-line' }}>
                {job.benefits}
              </p>
            </section>
          )}

          {/* About the Company (shown only when actual company info is available) */}
          {job.company_info && (
            <section className="subtle-box">
              <h2 className="headline-sm mb-xs">About the Company</h2>
              <p className="title-md">{job.company_info.name}</p>
              <p className="body-sm text-muted mt-xs">
                {[
                  job.company_info.industry,
                  job.company_info.location,
                  job.company_info.contact_headline,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </section>
          )}
        </article>
      )}
    </Layout>
  );
}
