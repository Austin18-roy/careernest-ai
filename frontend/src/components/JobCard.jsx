import React from 'react';
import { Link } from 'react-router-dom';

function formatRelativeDate(isoString) {
  if (!isoString) return 'Recently';
  const date = new Date(isoString);
  const diffDays = Math.max(0, Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24)));
  if (diffDays === 0) return 'Posted today';
  if (diffDays === 1) return 'Posted 1 day ago';
  return `Posted ${diffDays} days ago`;
}

export default function JobCard({
  job,
  onSaveToggle,
  onApply,
  busyJobId,
  showDescription = true,
  showMissingSkills = true,
}) {
  const isBusy = busyJobId === job.id;
  const isClosedOrFilled = job.status === 'Closed' || (job.remaining_openings ?? 1) <= 0;
  const matchedSet = new Set((job.matching_skills || []).map((s) => s.toLowerCase()));

  return (
    <article className="card card-hover">
      <header className="flex-between" style={{ alignItems: 'flex-start', marginBottom: '8px' }}>
        <div>
          <h3 className="headline-sm">
            <Link to={`/jobs/${job.id}`} className="link-action" style={{ color: 'var(--color-on-surface)', fontSize: 'inherit', fontWeight: 'inherit' }}>
              {job.title}
            </Link>
          </h3>
          <p className="body-sm text-muted mt-xs">
            {job.company} · {job.location} ({job.work_mode || 'On-site'}) · {job.job_type} · {job.experience_level}
          </p>
        </div>
        <span className="badge badge-match tabular-nums">{job.match_score}% Match</span>
      </header>

      {showDescription && job.description && (
        <p className="body-sm text-muted" style={{ maxWidth: '72ch', marginBottom: '12px' }}>
          {job.description}
        </p>
      )}

      <div className="flex-between flex-wrap" style={{ paddingTop: '4px' }}>
        <div className="flex-row flex-wrap gap-sm">
          {(job.required_skills || []).map((skill) => {
            const isMatched = matchedSet.has(skill.toLowerCase());
            return (
              <span
                key={skill}
                className={`skill-chip ${isMatched ? 'skill-chip-match' : ''}`}
                title={isMatched ? 'Matches your profile' : 'Not yet in your profile'}
              >
                {skill}
              </span>
            );
          })}
        </div>
        <p className="title-md tabular-nums">{job.salary_range}</p>
      </div>

      {job.match_explanation ? (
        <p className="label-sm text-muted mt-sm">{job.match_explanation}</p>
      ) : (
        showMissingSkills &&
        job.missing_skills &&
        job.missing_skills.length > 0 && (
          <p className="label-sm text-muted mt-sm">
            Missing skills: {job.missing_skills.join(', ')}
          </p>
        )
      )}

      <footer className="job-card-footer">
        <span className="body-sm text-muted">
          {formatRelativeDate(job.created_at)} · {(job.matching_skills || []).length} of{' '}
          {(job.required_skills || []).length} skills matched ·{' '}
          <span className="tabular-nums">
            {isClosedOrFilled ? 'Positions filled' : `${job.remaining_openings ?? 1} opening${(job.remaining_openings ?? 1) === 1 ? '' : 's'} left`}
          </span>
        </span>

        <div className="flex-row flex-wrap gap-sm">
          <Link to={`/jobs/${job.id}`} className="btn btn-secondary">
            View Details
          </Link>

          <button
            type="button"
            disabled={isBusy}
            aria-pressed={Boolean(job.is_saved)}
            className={`btn ${job.is_saved ? 'btn-saved' : 'btn-secondary'}`}
            onClick={() => onSaveToggle(job)}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '16px' }} aria-hidden="true">
              {job.is_saved ? 'bookmark' : 'bookmark_border'}
            </span>
            <span>{job.is_saved ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            disabled={isBusy || job.is_applied || isClosedOrFilled}
            className="btn btn-primary"
            onClick={() => onApply(job)}
          >
            <span>
              {job.is_applied
                ? `Applied${job.application_status ? ` (${job.application_status})` : ''}`
                : isClosedOrFilled
                ? 'Closed'
                : isBusy
                ? 'Applying...'
                : 'Apply Now'}
            </span>
          </button>
        </div>
      </footer>
    </article>
  );
}
