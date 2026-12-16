import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import Layout from '../components/Layout';
import JobCard from '../components/JobCard';

export default function SavedJobsPage({ user, onLogout }) {
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyJobId, setBusyJobId] = useState(null);

  const loadSaved = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/jobs/saved');
      setSavedJobs(data.saved_jobs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSaved();
  }, []);

  const handleUnsave = async (job) => {
    setBusyJobId(job.id);
    setFeedback('');
    try {
      await apiRequest(`/jobs/${job.id}/save`, { method: 'DELETE' });
      setFeedback(`Removed "${job.title}" from saved jobs.`);
      await loadSaved();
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
      await loadSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyJobId(null);
    }
  };

  return (
    <Layout user={user} onLogout={onLogout} counts={{ saved: savedJobs.length }}>
      <div className="flex-between flex-wrap">
        <div>
          <h1 className="headline-lg">Saved Jobs</h1>
          <p className="body-md text-muted mt-xs">
            Review bookmarked roles and apply when you are ready.
          </p>
        </div>
        <Link to="/find-jobs" className="btn btn-primary">Browse More Jobs</Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {loading ? (
        <div className="card">Loading saved jobs...</div>
      ) : savedJobs.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '32px' }}>
          <p className="title-md">No saved jobs yet</p>
          <p className="body-sm text-muted mt-xs">
            Click Save on any job card in Find Jobs to bookmark it here.
          </p>
          <Link to="/find-jobs" className="btn btn-primary mt-md">Explore Jobs</Link>
        </div>
      ) : (
        <section className="flex-col gap-md">
          {savedJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onSaveToggle={handleUnsave}
              onApply={handleApply}
              busyJobId={busyJobId}
            />
          ))}
        </section>
      )}
    </Layout>
  );
}
