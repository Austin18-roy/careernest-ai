import React, { useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../services/api';
import Layout from '../components/Layout';

function getInitials(name) {
  if (!name) return 'CN';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getStatusBadgeClass(status) {
  if (status === 'Shortlisted') return 'badge badge-success';
  if (status === 'Reviewed') return 'badge badge-warning';
  if (status === 'Rejected') return 'badge badge-error';
  return 'badge badge-muted';
}

const EMPTY_JOB_FORM = {
  title: '',
  location: '',
  job_type: 'Internship',
  work_mode: 'On-site',
  industry: 'Software & IT',
  experience_level: 'Fresher',
  salary_range: '',
  required_skills: '',
  qualifications: '',
  responsibilities: '',
  benefits: '',
  description: '',
  total_openings: 1,
  positions_filled: 0,
  status: 'Active',
};

export default function EmployerDashboardPage({ user, onLogout }) {
  const [stats, setStats] = useState({});
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingApplicants, setLoadingApplicants] = useState(false);

  const [jobForm, setJobForm] = useState(EMPTY_JOB_FORM);
  const [editingJobId, setEditingJobId] = useState(null);
  const [submittingJob, setSubmittingJob] = useState(false);
  const [vacancyDrafts, setVacancyDrafts] = useState({});
  const [savingVacancyId, setSavingVacancyId] = useState(null);

  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewingCandidate, setViewingCandidate] = useState(null);

  const loadApplicants = useCallback(async (job) => {
    if (!job) {
      setApplicants([]);
      return;
    }
    setLoadingApplicants(true);
    try {
      const data = await apiRequest(`/employer/jobs/${job.id}/applicants`);
      setApplicants(data.applicants || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingApplicants(false);
    }
  }, []);

  const loadDashboard = useCallback(async (keepSelectedId = null) => {
    setLoading(true);
    try {
      const data = await apiRequest('/employer/dashboard');
      setStats(data.stats || {});
      const jobList = data.jobs || [];
      setJobs(jobList);

      const target = keepSelectedId
        ? jobList.find((j) => j.id === keepSelectedId) || jobList[0] || null
        : jobList[0] || null;
      setSelectedJob(target);
      if (target) {
        await loadApplicants(target);
      } else {
        setApplicants([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [loadApplicants]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSelectJob = async (job) => {
    setSelectedJob(job);
    await loadApplicants(job);
  };

  const handleJobFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    if (!jobForm.title.trim() || !jobForm.location.trim() || !jobForm.salary_range.trim() || !jobForm.required_skills.trim()) {
      setError('Job title, location, salary, and required skills are required.');
      return;
    }

    setSubmittingJob(true);
    try {
      if (editingJobId) {
        const res = await apiRequest(`/employer/jobs/${editingJobId}`, {
          method: 'PUT',
          body: JSON.stringify(jobForm),
        });
        setFeedback(res.message);
        setEditingJobId(null);
        setJobForm(EMPTY_JOB_FORM);
        await loadDashboard(editingJobId);
      } else {
        const res = await apiRequest('/employer/jobs', {
          method: 'POST',
          body: JSON.stringify(jobForm),
        });
        setFeedback(res.message);
        setJobForm(EMPTY_JOB_FORM);
        await loadDashboard(res.job.id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingJob(false);
    }
  };

  const startEditJob = (job) => {
    setEditingJobId(job.id);
    setJobForm({
      title: job.title || '',
      location: job.location || '',
      job_type: job.job_type || 'Internship',
      work_mode: job.work_mode || 'On-site',
      industry: job.industry || 'Software & IT',
      experience_level: job.experience_level || 'Fresher',
      salary_range: job.salary_range || '',
      required_skills: job.required_skills_raw || (job.required_skills || []).join(', '),
      qualifications: job.qualifications || '',
      responsibilities: job.responsibilities || '',
      benefits: job.benefits || '',
      description: job.description || '',
      total_openings: job.total_openings ?? 1,
      positions_filled: job.positions_filled ?? 0,
      status: job.status || 'Active',
    });
    setFeedback('');
    setError('');
  };

  const handleConfirmVacancies = async (job) => {
    const draftVal = vacancyDrafts[job.id] ?? job.positions_filled ?? 0;
    const filledNum = Number(draftVal);
    if (Number.isNaN(filledNum) || filledNum < 0 || filledNum > (job.total_openings ?? 1)) {
      setError(`Filled positions must be between 0 and ${job.total_openings ?? 1}.`);
      return;
    }
    setError('');
    setFeedback('');
    setSavingVacancyId(job.id);
    try {
      const res = await apiRequest(`/employer/jobs/${job.id}/vacancies`, {
        method: 'PATCH',
        body: JSON.stringify({ positions_filled: filledNum }),
      });
      setFeedback(res.message);
      await loadDashboard(selectedJob?.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingVacancyId(null);
    }
  };

  const cancelEdit = () => {
    setEditingJobId(null);
    setJobForm(EMPTY_JOB_FORM);
  };

  const handleDeleteJob = async (job) => {
    if (!window.confirm(`Delete "${job.title}"? This will also remove its applications.`)) return;
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/employer/jobs/${job.id}`, { method: 'DELETE' });
      setFeedback(`Deleted "${job.title}".`);
      if (editingJobId === job.id) cancelEdit();
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (applicationId, newStatus) => {
    setError('');
    setFeedback('');
    try {
      const res = await apiRequest(`/employer/applications/${applicationId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setFeedback(res.message);
      await loadDashboard(selectedJob?.id);
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredJobs = jobs.filter((job) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return `${job.title} ${job.location} ${job.required_skills_raw}`.toLowerCase().includes(q);
  });

  return (
    <Layout
      user={user}
      onLogout={onLogout}
      onTopSearch={setSearchQuery}
      searchPlaceholder="Search posted jobs or skills..."
    >
      <div>
        <h1 className="headline-lg">Employer Dashboard</h1>
        <p className="body-md text-muted mt-xs">
          Post roles, manage active listings, and review AI-ranked student applicants.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {/* Three Compact Employer Stats */}
      <section className="stats-grid" aria-label="Employer Statistics">
        <article className="card flex-col" style={{ justifyContent: 'space-between' }}>
          <div className="flex-between mb-sm">
            <span className="body-sm text-muted">Active Job Posts</span>
            <span className="material-symbols-outlined text-teal">work_outline</span>
          </div>
          <div className="flex-between" style={{ alignItems: 'baseline' }}>
            <p className="metric-lg tabular-nums">{stats.active_jobs || 0}</p>
            <span className="label-sm text-muted tabular-nums">
              {stats.closing_soon || 0} closing soon
            </span>
          </div>
        </article>

        <article className="card flex-col" style={{ justifyContent: 'space-between' }}>
          <div className="flex-between mb-sm">
            <span className="body-sm text-muted">Total Applicants</span>
            <span className="material-symbols-outlined text-teal">group</span>
          </div>
          <div className="flex-between" style={{ alignItems: 'baseline' }}>
            <p className="metric-lg tabular-nums">{stats.total_applicants || 0}</p>
            <span className="label-sm text-teal tabular-nums">
              {stats.high_match_applicants || 0} above 80% match
            </span>
          </div>
        </article>

        <article className="card flex-col" style={{ justifyContent: 'space-between' }}>
          <div className="flex-between mb-sm">
            <span className="body-sm text-muted">Shortlisted</span>
            <span className="material-symbols-outlined text-muted">check_circle</span>
          </div>
          <div className="flex-between" style={{ alignItems: 'baseline' }}>
            <p className="metric-lg tabular-nums">{stats.shortlisted || 0}</p>
            <span className="label-sm text-muted">Ready for interview</span>
          </div>
        </article>
      </section>

      <div className="two-col-grid employer-split">
        {/* Left Column: Manage Posted Jobs + Ranked Applicants */}
        <div className="flex-col gap-lg">
          <section className="card">
            <div className="card-header-row">
              <h2 className="headline-sm">Manage Posted Jobs</h2>
              <span className="label-sm text-muted tabular-nums">{filteredJobs.length} listings</span>
            </div>

            {loading ? (
              <p className="body-sm text-muted">Loading job postings...</p>
            ) : filteredJobs.length === 0 ? (
              <p className="body-sm text-muted">
                No job postings yet. Use the form on the right to publish your first role.
              </p>
            ) : (
              <ul className="list-divided">
                {filteredJobs.map((job) => {
                  const isSelected = selectedJob?.id === job.id;
                  const draftFilled = vacancyDrafts[job.id] ?? job.positions_filled ?? 0;
                  return (
                    <li key={job.id} className="flex-col gap-sm">
                      <div className="flex-between flex-wrap" style={{ gap: '10px' }}>
                        <div>
                          <p className="title-md">
                            {job.title}{' '}
                            {isSelected && (
                              <span className="badge badge-sm badge-match" style={{ marginLeft: '6px' }}>
                                Viewing
                              </span>
                            )}
                          </p>
                          <p className="body-sm text-muted">
                            {job.location} ({job.work_mode || 'On-site'}) · {job.salary_range} ·{' '}
                            {job.applicant_count} applicant{job.applicant_count === 1 ? '' : 's'}
                          </p>
                          <p className="label-sm text-muted tabular-nums mt-xs">
                            Openings: {job.total_openings ?? 1} total · {job.positions_filled ?? 0} filled ·{' '}
                            <span className="text-teal">{job.remaining_openings ?? 1} remaining</span>
                          </p>
                        </div>

                        <div className="flex-row flex-wrap gap-sm">
                          <span
                            className={`badge badge-sm ${
                              job.status === 'Active'
                                ? 'badge-success'
                                : job.status === 'Closed'
                                ? 'badge-error'
                                : 'badge-muted'
                            }`}
                          >
                            {job.status}
                          </span>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleSelectJob(job)}
                          >
                            View Applicants
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => startEditJob(job)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteJob(job)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="flex-row flex-wrap gap-sm" style={{ alignItems: 'center' }}>
                        <label htmlFor={`filled-${job.id}`} className="label-sm text-muted">
                          Confirm filled positions:
                        </label>
                        <input
                          id={`filled-${job.id}`}
                          type="number"
                          min={0}
                          max={job.total_openings ?? 1}
                          className="input tabular-nums"
                          style={{ width: '74px', padding: '4px 8px', fontSize: '12px' }}
                          value={draftFilled}
                          onChange={(e) =>
                            setVacancyDrafts({ ...vacancyDrafts, [job.id]: e.target.value })
                          }
                        />
                        <span className="label-sm text-muted tabular-nums">
                          / {job.total_openings ?? 1}
                        </span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={savingVacancyId === job.id}
                          onClick={() => handleConfirmVacancies(job)}
                        >
                          {savingVacancyId === job.id ? 'Saving...' : 'Confirm'}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Ranked Applicants */}
          <section className="card">
            <div className="card-header-row">
              <div>
                <h2 className="headline-sm">
                  {selectedJob
                    ? `Ranked Applicants — ${selectedJob.title}`
                    : 'Ranked Applicants'}
                </h2>
                <p className="body-sm text-muted mt-xs">
                  {selectedJob
                    ? `Ordered by TF-IDF & skill match against ${(selectedJob.required_skills || []).join(', ')}`
                    : 'Select a job above to review applicants.'}
                </p>
              </div>
            </div>

            {loadingApplicants ? (
              <p className="body-sm text-muted">Calculating candidate match scores...</p>
            ) : !selectedJob ? (
              <p className="body-sm text-muted">No job selected.</p>
            ) : applicants.length === 0 ? (
              <p className="body-sm text-muted">
                No candidates have applied for this role yet.
              </p>
            ) : (
              <ul className="list-divided">
                {applicants.map((item) => (
                  <li key={item.application_id} className="flex-between flex-wrap" style={{ gap: '12px' }}>
                    <div className="flex-row gap-sm" style={{ alignItems: 'flex-start' }}>
                      <div className="avatar avatar-muted" aria-hidden="true">
                        {getInitials(item.candidate.name)}
                      </div>
                      <div>
                        <div className="flex-row flex-wrap gap-sm">
                          <span className="title-md">{item.candidate.name}</span>
                          <span className="badge badge-sm badge-match tabular-nums">
                            {item.match_score}% Match
                          </span>
                          <span className={getStatusBadgeClass(item.status)}>{item.status}</span>
                        </div>
                        <p className="body-sm text-muted mt-xs">
                          {item.candidate.headline || 'Candidate'} · Matched:{' '}
                          {item.matching_skills.length > 0
                            ? item.matching_skills.join(', ')
                            : 'None'}
                        </p>
                      </div>
                    </div>

                    <div className="flex-row flex-wrap gap-sm">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setViewingCandidate(item)}
                      >
                        View Profile
                      </button>

                      <select
                        className="select"
                        style={{ width: '130px', padding: '5px 8px', fontSize: '12px' }}
                        value={item.status}
                        aria-label={`Update status for ${item.candidate.name}`}
                        onChange={(e) => handleStatusChange(item.application_id, e.target.value)}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Reviewed">Reviewed</option>
                        <option value="Shortlisted">Shortlisted</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right Column: Post / Edit Job Form */}
        <section className="card">
          <div className="card-header-row">
            <div>
              <h2 className="headline-sm">
                {editingJobId ? 'Edit Job Posting' : 'Post a New Job'}
              </h2>
              <p className="body-sm text-muted mt-xs">
                {editingJobId
                  ? 'Update role details and save changes.'
                  : 'Publish a listing to automatically match eligible students.'}
              </p>
            </div>
            {editingJobId && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleJobFormSubmit} className="flex-col gap-md">
            <div>
              <label htmlFor="emp-title" className="field-label">Job Title *</label>
              <input
                id="emp-title"
                type="text"
                className="input"
                placeholder="e.g. Junior Python Developer"
                value={jobForm.title}
                onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                required
              />
            </div>

            <div className="form-grid-2">
              <div>
                <label htmlFor="emp-loc" className="field-label">Location *</label>
                <input
                  id="emp-loc"
                  type="text"
                  className="input"
                  placeholder="e.g. Chennai, India"
                  value={jobForm.location}
                  onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                  required
                />
              </div>

              <div>
                <label htmlFor="emp-type" className="field-label">Job Type</label>
                <select
                  id="emp-type"
                  className="select"
                  value={jobForm.job_type}
                  onChange={(e) => setJobForm({ ...jobForm, job_type: e.target.value })}
                >
                  <option value="Internship">Internship</option>
                  <option value="Full-time">Full-time</option>
                </select>
              </div>

              <div>
                <label htmlFor="emp-work-mode" className="field-label">Work Mode</label>
                <select
                  id="emp-work-mode"
                  className="select"
                  value={jobForm.work_mode}
                  onChange={(e) => setJobForm({ ...jobForm, work_mode: e.target.value })}
                >
                  <option value="On-site">On-site</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>

              <div>
                <label htmlFor="emp-openings" className="field-label">Total Openings *</label>
                <input
                  id="emp-openings"
                  type="number"
                  min={1}
                  className="input tabular-nums"
                  value={jobForm.total_openings}
                  onChange={(e) => setJobForm({ ...jobForm, total_openings: Number(e.target.value) || 1 })}
                  required
                />
              </div>

              <div>
                <label htmlFor="emp-exp" className="field-label">Experience Level</label>
                <select
                  id="emp-exp"
                  className="select"
                  value={jobForm.experience_level}
                  onChange={(e) => setJobForm({ ...jobForm, experience_level: e.target.value })}
                >
                  <option value="Fresher">Fresher</option>
                  <option value="0-1 yrs">0-1 yrs</option>
                </select>
              </div>

              <div>
                <label htmlFor="emp-status" className="field-label">Status</label>
                <select
                  id="emp-status"
                  className="select"
                  value={jobForm.status}
                  onChange={(e) => setJobForm({ ...jobForm, status: e.target.value })}
                >
                  <option value="Active">Active</option>
                  <option value="Closing Soon">Closing Soon</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="emp-industry" className="field-label">Industry</label>
              <input
                id="emp-industry"
                type="text"
                className="input"
                placeholder="e.g. Software & IT"
                value={jobForm.industry}
                onChange={(e) => setJobForm({ ...jobForm, industry: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="emp-salary" className="field-label">Salary / Stipend *</label>
              <input
                id="emp-salary"
                type="text"
                className="input"
                placeholder="e.g. ₹15,000–₹25,000/month or ₹4.5–₹6.0 LPA"
                value={jobForm.salary_range}
                onChange={(e) => setJobForm({ ...jobForm, salary_range: e.target.value })}
                required
              />
            </div>

            <div>
              <label htmlFor="emp-skills" className="field-label">Required Skills (comma-separated) *</label>
              <input
                id="emp-skills"
                type="text"
                className="input"
                placeholder="e.g. Python, React, SQL"
                value={jobForm.required_skills}
                onChange={(e) => setJobForm({ ...jobForm, required_skills: e.target.value })}
                required
              />
            </div>

            <div>
              <label htmlFor="emp-qual" className="field-label">Qualifications</label>
              <input
                id="emp-qual"
                type="text"
                className="input"
                placeholder="e.g. B.Tech / B.E. in CS or IT"
                value={jobForm.qualifications}
                onChange={(e) => setJobForm({ ...jobForm, qualifications: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="emp-desc" className="field-label">Description</label>
              <textarea
                id="emp-desc"
                rows={3}
                className="textarea"
                placeholder="Brief summary of the role..."
                value={jobForm.description}
                onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="emp-resp" className="field-label">Responsibilities</label>
              <textarea
                id="emp-resp"
                rows={2}
                className="textarea"
                placeholder="Key day-to-day responsibilities..."
                value={jobForm.responsibilities}
                onChange={(e) => setJobForm({ ...jobForm, responsibilities: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="emp-ben" className="field-label">Benefits</label>
              <input
                id="emp-ben"
                type="text"
                className="input"
                placeholder="e.g. Flexible hours, Mentorship, PPO opportunity"
                value={jobForm.benefits}
                onChange={(e) => setJobForm({ ...jobForm, benefits: e.target.value })}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submittingJob}
              style={{ width: '100%', padding: '10px' }}
            >
              {submittingJob
                ? 'Saving...'
                : editingJobId
                ? 'Save Job Changes'
                : 'Publish Job Posting'}
            </button>
          </form>
        </section>
      </div>

      {/* Candidate Profile Modal */}
      {viewingCandidate && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Candidate Profile"
          onClick={() => setViewingCandidate(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-header-row">
              <div className="flex-row gap-sm">
                <div className="avatar" aria-hidden="true">
                  {getInitials(viewingCandidate.candidate.name)}
                </div>
                <div>
                  <h2 className="headline-md">{viewingCandidate.candidate.name}</h2>
                  <p className="body-sm text-muted">
                    {viewingCandidate.candidate.email} · {viewingCandidate.candidate.headline}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setViewingCandidate(null)}
              >
                Close
              </button>
            </div>

            <div className="flex-row flex-wrap gap-sm mb-md">
              <span className="badge badge-match tabular-nums">
                {viewingCandidate.match_score}% Match
              </span>
              <span className={getStatusBadgeClass(viewingCandidate.status)}>
                {viewingCandidate.status}
              </span>
              {viewingCandidate.candidate.profile?.location && (
                <span className="badge badge-muted">
                  {viewingCandidate.candidate.profile.location}
                </span>
              )}
            </div>

            {viewingCandidate.candidate.profile?.summary && (
              <div className="mb-md">
                <p className="label-md mb-xs">Summary</p>
                <p className="body-sm text-muted">
                  {viewingCandidate.candidate.profile.summary}
                </p>
              </div>
            )}

            <div className="mb-md">
              <p className="label-md mb-xs">Candidate Skills</p>
              <div className="flex-row flex-wrap gap-xs">
                {(viewingCandidate.candidate.skills || []).map((sk) => (
                  <span key={sk.id} className="skill-chip skill-chip-match">
                    {sk.name}
                  </span>
                ))}
              </div>
            </div>

            {(viewingCandidate.candidate.education || []).length > 0 && (
              <div className="mb-md">
                <p className="label-md mb-xs">Education</p>
                <div className="flex-col gap-sm">
                  {viewingCandidate.candidate.education.map((edu) => (
                    <div key={edu.id} className="subtle-box">
                      <p className="title-md">{edu.degree}</p>
                      <p className="body-sm text-muted">
                        {edu.institution} · {edu.year_range} · {edu.score}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(viewingCandidate.candidate.experience || []).length > 0 && (
              <div className="mb-md">
                <p className="label-md mb-xs">Experience &amp; Projects</p>
                <div className="flex-col gap-sm">
                  {viewingCandidate.candidate.experience.map((exp) => (
                    <div key={exp.id} className="subtle-box">
                      <p className="title-md">
                        {exp.title}{exp.organization ? ` · ${exp.organization}` : ''}
                      </p>
                      <p className="body-sm text-muted">{exp.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {viewingCandidate.candidate.profile?.resume_filename && (
              <div className="mb-md">
                <p className="label-md mb-xs">
                  Resume ({viewingCandidate.candidate.profile.resume_filename})
                </p>
                {viewingCandidate.candidate.profile.resume_text_preview && (
                  <p className="body-sm text-muted subtle-box" style={{ whiteSpace: 'pre-wrap' }}>
                    {viewingCandidate.candidate.profile.resume_text_preview}
                  </p>
                )}
              </div>
            )}

            <div className="flex-between" style={{ paddingTop: '12px', borderTop: '1px solid var(--color-outline)' }}>
              <div className="flex-row gap-sm">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={async () => {
                    await handleStatusChange(viewingCandidate.application_id, 'Shortlisted');
                    setViewingCandidate(null);
                  }}
                >
                  Shortlist Candidate
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={async () => {
                    await handleStatusChange(viewingCandidate.application_id, 'Rejected');
                    setViewingCandidate(null);
                  }}
                >
                  Reject
                </button>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setViewingCandidate(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
