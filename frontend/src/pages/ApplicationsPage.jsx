import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import Layout from '../components/Layout';

const STATUS_TABS = ['All', 'Pending', 'Reviewed', 'Shortlisted', 'Rejected'];

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

function getStatusBadgeClass(status) {
  if (status === 'Shortlisted') return 'badge badge-success';
  if (status === 'Reviewed') return 'badge badge-warning';
  if (status === 'Rejected') return 'badge badge-error';
  return 'badge badge-muted';
}

export default function ApplicationsPage({ user, onLogout }) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [applications, setApplications] = useState([]);
  const [counts, setCounts] = useState({ All: 0, Pending: 0, Reviewed: 0, Shortlisted: 0, Rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());

      const data = await apiRequest(`/applications?${params.toString()}`);
      setApplications(data.applications || []);
      setCounts(data.counts || { All: 0, Pending: 0, Reviewed: 0, Shortlisted: 0, Rejected: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  return (
    <Layout
      user={user}
      onLogout={onLogout}
      counts={{ applications: counts.All }}
      onTopSearch={setSearch}
      searchPlaceholder="Search applications by job title or company..."
    >
      <div className="flex-between flex-wrap">
        <div>
          <h1 className="headline-lg">Applications</h1>
          <p className="body-md text-muted mt-xs">
            Track the status of every role you have applied to through CareerNest.
          </p>
        </div>
        <Link to="/find-jobs" className="btn btn-primary">Browse More Jobs</Link>
      </div>

      {/* Status Filter Tabs & Search */}
      <div className="flex-between flex-wrap">
        <div className="flex-row flex-wrap gap-sm" role="tablist" aria-label="Filter applications by status">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                className={`btn ${active ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setStatusFilter(tab)}
              >
                <span className="tabular-nums">
                  {tab} ({counts[tab] ?? 0})
                </span>
              </button>
            );
          })}
        </div>

        <input
          type="search"
          className="input"
          style={{ maxWidth: '280px' }}
          placeholder="Filter by title or company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search applications"
        />
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '24px' }}>Loading applications...</div>
        ) : applications.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center' }}>
            <p className="title-md">No applications found</p>
            <p className="body-sm text-muted mt-xs">
              {counts.All === 0
                ? 'You have not applied to any jobs yet.'
                : 'No applications match the selected status or search query.'}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Company</th>
                  <th>Location</th>
                  <th>Applied Date</th>
                  <th>Match</th>
                  <th style={{ textAlign: 'right' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id}>
                    <td className="title-md">{app.job_title}</td>
                    <td>{app.company}</td>
                    <td className="text-muted">{app.location}</td>
                    <td className="text-muted tabular-nums">{formatDate(app.applied_at)}</td>
                    <td className="label-md text-teal tabular-nums">{app.match_score}%</td>
                    <td style={{ textAlign: 'right' }}>
                      <span className={getStatusBadgeClass(app.status)}>{app.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Layout>
  );
}
