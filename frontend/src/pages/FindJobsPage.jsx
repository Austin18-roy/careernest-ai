import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest } from '../services/api';
import Layout from '../components/Layout';
import JobCard from '../components/JobCard';

export default function FindJobsPage({ user, onLogout }) {
  const [searchParams] = useSearchParams();
  const [keyword, setKeyword] = useState(searchParams.get('q') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [jobType, setJobType] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [experience, setExperience] = useState('');
  const [salary, setSalary] = useState('');
  const [sortBy, setSortBy] = useState('relevance');

  const [jobs, setJobs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [counts, setCounts] = useState({ jobs: 0, saved: 0, applications: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyJobId, setBusyJobId] = useState(null);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (keyword.trim()) params.set('keyword', keyword.trim());
      if (location) params.set('location', location);
      if (jobType) params.set('job_type', jobType);
      if (workMode) params.set('work_mode', workMode);
      if (experience) params.set('experience', experience);
      if (salary) params.set('salary', salary);
      if (sortBy) params.set('sort', sortBy);
      params.set('page', String(page));
      params.set('per_page', '10');

      const data = await apiRequest(`/jobs?${params.toString()}`);
      setJobs(data.jobs || []);
      setTotalResults(data.total ?? (data.jobs || []).length);
      setTotalPages(data.total_pages || 1);
      setCounts({
        jobs: data.total_available || 0,
        saved: data.saved_count || 0,
        applications: data.applications_count || 0,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [keyword, location, jobType, workMode, experience, salary, sortBy, page]);

  // Reset to page 1 when search or filters change
  useEffect(() => {
    setPage(1);
  }, [keyword, location, jobType, workMode, experience, salary, sortBy]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleSaveToggle = async (job) => {
    setBusyJobId(job.id);
    setFeedback('');
    try {
      if (job.is_saved) {
        await apiRequest(`/jobs/${job.id}/save`, { method: 'DELETE' });
        setFeedback(`Removed "${job.title}" from saved jobs.`);
      } else {
        await apiRequest(`/jobs/${job.id}/save`, { method: 'POST' });
        setFeedback(`Saved "${job.title}".`);
      }
      await fetchJobs();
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
      await fetchJobs();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyJobId(null);
    }
  };

  const resetFilters = () => {
    setKeyword('');
    setLocation('');
    setJobType('');
    setWorkMode('');
    setExperience('');
    setSalary('');
    setSortBy('relevance');
  };

  return (
    <Layout
      user={user}
      onLogout={onLogout}
      counts={counts}
      onTopSearch={setKeyword}
    >
      <div className="flex-between flex-wrap">
        <div>
          <h1 className="headline-lg">Find Jobs</h1>
          <p className="body-md text-muted mt-xs">
            Browse internships and entry-level roles ranked by your TF-IDF skill match score.
          </p>
        </div>
        <p className="label-md text-muted tabular-nums">
          Showing {jobs.length} of {totalResults} matching job{totalResults === 1 ? '' : 's'}
        </p>
      </div>

      <section className="card flex-col gap-md" aria-label="Search and Filters">
        <div className="search-primary-row">
          <div style={{ position: 'relative' }}>
            <span
              className="material-symbols-outlined"
              style={{
                position: 'absolute',
                left: '11px',
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: '18px',
                color: 'var(--color-on-surface-muted)',
              }}
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              className="input"
              style={{ paddingLeft: '36px', paddingTop: '10px', paddingBottom: '10px', fontSize: '14px' }}
              placeholder="Job title, skills, or company (e.g. Web Developer, Python, React)"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              aria-label="Search by title, company, or skill"
            />
          </div>

          <select
            className="select"
            style={{ paddingTop: '10px', paddingBottom: '10px', fontSize: '14px' }}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            aria-label="Filter by location"
          >
            <option value="">All Locations (Chennai, Bengaluru, Hyderabad...)</option>
            <option value="Chennai">Chennai</option>
            <option value="Bengaluru">Bengaluru</option>
            <option value="Hyderabad">Hyderabad</option>
            <option value="Coimbatore">Coimbatore</option>
            <option value="Remote">Remote</option>
          </select>
        </div>

        <div className="filter-selects-compact">
          <select
            className="select"
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
            aria-label="Filter by employment type"
          >
            <option value="">All Job Types</option>
            <option value="Internship">Internship</option>
            <option value="Full-time">Full-time</option>
          </select>

          <select
            className="select"
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value)}
            aria-label="Filter by work mode"
          >
            <option value="">All Work Modes</option>
            <option value="On-site">On-site</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Remote">Remote</option>
          </select>

          <select
            className="select"
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            aria-label="Filter by experience"
          >
            <option value="">All Experience</option>
            <option value="Fresher">Fresher</option>
            <option value="0-1 yrs">0–1 Years</option>
          </select>

          <select
            className="select"
            value={salary}
            onChange={(e) => setSalary(e.target.value)}
            aria-label="Filter by salary"
          >
            <option value="">All Salaries</option>
            <option value="stipend">Stipend (/month)</option>
            <option value="lpa">Annual (LPA)</option>
          </select>
        </div>

        <div
          className="flex-between flex-wrap"
          style={{ paddingTop: '10px', borderTop: '1px solid var(--color-outline)' }}
        >
          <div className="flex-row gap-sm">
            <label htmlFor="sort-jobs-select" className="label-sm text-muted">Sort by:</label>
            <select
              id="sort-jobs-select"
              className="select"
              style={{ width: 'auto', padding: '4px 10px', fontSize: '12px' }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="relevance">Relevance &amp; Match %</option>
              <option value="newest">Newest First</option>
              <option value="salary">Highest Salary</option>
            </select>
          </div>
          <button type="button" className="link-action" onClick={resetFilters}>
            Reset filters
          </button>
        </div>
      </section>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {loading ? (
        <div className="card">Loading jobs...</div>
      ) : jobs.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '32px' }}>
          <p className="title-md">No jobs match your current filters</p>
          <p className="body-sm text-muted mt-xs">
            Try adjusting your search keywords or resetting the filters.
          </p>
          <button type="button" className="btn btn-secondary mt-md" onClick={resetFilters}>
            Reset all filters
          </button>
        </div>
      ) : (
        <section className="flex-col gap-md" aria-label="Job Listings">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onSaveToggle={handleSaveToggle}
              onApply={handleApply}
              busyJobId={busyJobId}
            />
          ))}

          {totalPages > 1 && (
            <div className="card flex-between flex-wrap" style={{ padding: '12px 16px' }}>
              <span className="body-sm text-muted tabular-nums">
                Page {page} of {totalPages} ({totalResults} total)
              </span>
              <div className="flex-row gap-sm">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </Layout>
  );
}
