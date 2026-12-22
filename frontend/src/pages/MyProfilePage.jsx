import React, { useEffect, useState } from 'react';
import { apiRequest, getToken, setToken } from '../services/api';
import Layout from '../components/Layout';

const MAX_RESUME_BYTES = 5 * 1024 * 1024;

function getInitials(name) {
  if (!name) return 'CN';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function MyProfilePage({ user, onUserUpdate, onLogout }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [personal, setPersonal] = useState({
    name: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    github_url: '',
    summary: '',
  });
  const [profileMeta, setProfileMeta] = useState({});
  const [skills, setSkills] = useState([]);
  const [education, setEducation] = useState([]);
  const [experience, setExperience] = useState([]);
  const [completion, setCompletion] = useState({ percentage: 0, next_tip: '' });

  // Add Skill
  const [newSkill, setNewSkill] = useState('');
  const [newSkillProf, setNewSkillProf] = useState('Intermediate');

  // Add Education toggle & form
  const [showEduForm, setShowEduForm] = useState(false);
  const [eduForm, setEduForm] = useState({
    degree: '',
    institution: '',
    location: '',
    year_range: '',
    score: '',
  });

  // Add Experience toggle & form
  const [showExpForm, setShowExpForm] = useState(false);
  const [expForm, setExpForm] = useState({
    title: '',
    organization: '',
    duration: '',
    description: '',
  });

  // Resume upload
  const [uploading, setUploading] = useState(false);
  const [extractedInfo, setExtractedInfo] = useState(null);
  const [savingPersonal, setSavingPersonal] = useState(false);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/profile');
      setPersonal({
        name: data.user.name || '',
        headline: data.user.headline || '',
        email: data.user.email || '',
        phone: data.profile.phone || '',
        location: data.profile.location || '',
        github_url: data.profile.github_url || '',
        summary: data.profile.summary || '',
      });
      setProfileMeta(data.profile || {});
      setSkills(data.skills || []);
      setEducation(data.education || []);
      setExperience(data.experience || []);
      setCompletion(data.completion || { percentage: 0, next_tip: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSavePersonal = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (!personal.name.trim()) {
      setError('Full name is required.');
      return;
    }
    setSavingPersonal(true);
    try {
      const res = await apiRequest('/profile', {
        method: 'PUT',
        body: JSON.stringify(personal),
      });
      setCompletion(res.completion);
      setProfileMeta(res.profile);
      if (onUserUpdate) onUserUpdate(res.user);
      setFeedback('Personal information saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPersonal(false);
    }
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    try {
      const res = await apiRequest('/profile/skills', {
        method: 'POST',
        body: JSON.stringify({ name: trimmed, proficiency: newSkillProf }),
      });
      setSkills((prev) => [...prev, res.skill]);
      setCompletion(res.completion);
      setNewSkill('');
      setFeedback(`Added skill "${res.skill.name}".`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteSkill = async (skillId) => {
    setError('');
    setFeedback('');
    try {
      const res = await apiRequest(`/profile/skills/${skillId}`, { method: 'DELETE' });
      setSkills((prev) => prev.filter((s) => s.id !== skillId));
      setCompletion(res.completion);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddEducation = async (e) => {
    e.preventDefault();
    setError('');
    if (!eduForm.degree.trim() || !eduForm.institution.trim()) {
      setError('Degree and institution are required.');
      return;
    }
    try {
      const res = await apiRequest('/profile/education', {
        method: 'POST',
        body: JSON.stringify(eduForm),
      });
      setEducation((prev) => [...prev, res.education]);
      setCompletion(res.completion);
      setEduForm({ degree: '', institution: '', location: '', year_range: '', score: '' });
      setShowEduForm(false);
      setFeedback('Education entry added.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteEducation = async (id) => {
    if (!window.confirm('Remove this education entry?')) return;
    try {
      const res = await apiRequest(`/profile/education/${id}`, { method: 'DELETE' });
      setEducation((prev) => prev.filter((item) => item.id !== id));
      setCompletion(res.completion);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddExperience = async (e) => {
    e.preventDefault();
    setError('');
    if (!expForm.title.trim()) {
      setError('Role or project title is required.');
      return;
    }
    try {
      const res = await apiRequest('/profile/experience', {
        method: 'POST',
        body: JSON.stringify(expForm),
      });
      setExperience((prev) => [...prev, res.experience]);
      setCompletion(res.completion);
      setExpForm({ title: '', organization: '', duration: '', description: '' });
      setShowExpForm(false);
      setFeedback('Experience entry added.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteExperience = async (id) => {
    if (!window.confirm('Remove this experience entry?')) return;
    try {
      const res = await apiRequest(`/profile/experience/${id}`, { method: 'DELETE' });
      setExperience((prev) => prev.filter((item) => item.id !== id));
      setCompletion(res.completion);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setFeedback('');

    const hasPdfExt = file.name.toLowerCase().endsWith('.pdf');
    const hasValidMime = !file.type || file.type === 'application/pdf';
    if (!hasPdfExt || !hasValidMime) {
      setError('Please upload a valid PDF (.pdf) file.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_RESUME_BYTES) {
      setError('File is too large. Maximum allowed size is 5 MB.');
      e.target.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);
    setUploading(true);
    try {
      const res = await apiRequest('/profile/resume', {
        method: 'POST',
        body: formData,
      });
      setProfileMeta(res.profile);
      setSkills(res.skills || []);
      setCompletion(res.completion);
      setExtractedInfo({
        extracted: res.extracted_skills || [],
        newlyAdded: res.newly_added_skills || [],
      });
      setFeedback(
        `Resume parsed! Identified ${(res.extracted_skills || []).length} skills (${(res.newly_added_skills || []).length} newly added).`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDownloadResume = async () => {
    setError('');
    try {
      const base = import.meta.env.VITE_API_URL || '/api';
      const token = getToken();
      const res = await fetch(`${base}/profile/resume/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        if (res.status === 401) {
          setToken(null);
          window.dispatchEvent(new Event('careernest:unauthorized'));
        }
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Download failed (${res.status})`);
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = profileMeta.resume_filename || 'resume.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Layout
      user={user}
      onLogout={onLogout}
      resumeFilename={profileMeta.resume_filename || ''}
    >
      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {loading ? (
        <div className="card">Loading profile...</div>
      ) : (
        <>
          {/* Profile Header + Completion */}
          <section className="card card-lg flex-between flex-wrap" style={{ gap: '20px' }}>
            <div className="flex-row gap-md">
              <div className="avatar avatar-lg" aria-hidden="true">
                {getInitials(personal.name)}
              </div>
              <div>
                <h1 className="headline-lg">My Profile</h1>
                <p className="body-sm text-muted mt-xs">
                  Keep your qualifications, skills, and resume updated for accurate job matching.
                </p>
              </div>
            </div>

            <div className="subtle-box" style={{ width: '100%', maxWidth: '320px' }}>
              <div className="flex-between mb-sm">
                <span className="label-md">Profile Completion</span>
                <span className="label-md text-teal tabular-nums">{completion.percentage}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${completion.percentage}%` }} />
              </div>
              <p className="body-sm text-muted mt-sm">{completion.next_tip}</p>
            </div>
          </section>

          <div className="two-col-grid">
            {/* Left Column: Personal Info, Education, Experience */}
            <div className="flex-col gap-lg">
              <form onSubmit={handleSavePersonal} className="card card-lg">
                <div className="card-header-row">
                  <h2 className="headline-sm">Personal Information</h2>
                  <button type="submit" className="btn btn-primary" disabled={savingPersonal}>
                    {savingPersonal ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>

                <div className="form-grid-2">
                  <div>
                    <label htmlFor="prof-name" className="field-label">Full Name</label>
                    <input
                      id="prof-name"
                      type="text"
                      className="input"
                      value={personal.name}
                      onChange={(e) => setPersonal({ ...personal, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-email" className="field-label">Email Address</label>
                    <input
                      id="prof-email"
                      type="email"
                      className="input"
                      value={personal.email}
                      disabled
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-phone" className="field-label">Phone</label>
                    <input
                      id="prof-phone"
                      type="tel"
                      className="input tabular-nums"
                      placeholder="+91 98401 23456"
                      value={personal.phone}
                      onChange={(e) => setPersonal({ ...personal, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-location" className="field-label">Preferred Location</label>
                    <input
                      id="prof-location"
                      type="text"
                      className="input"
                      placeholder="Chennai, India"
                      value={personal.location}
                      onChange={(e) => setPersonal({ ...personal, location: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-headline" className="field-label">Academic / Role Headline</label>
                    <input
                      id="prof-headline"
                      type="text"
                      className="input"
                      placeholder="B.Tech CS · Sem 7"
                      value={personal.headline}
                      onChange={(e) => setPersonal({ ...personal, headline: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-github" className="field-label">GitHub Profile URL</label>
                    <input
                      id="prof-github"
                      type="url"
                      className="input"
                      placeholder="https://github.com/username"
                      value={personal.github_url}
                      onChange={(e) => setPersonal({ ...personal, github_url: e.target.value })}
                    />
                  </div>
                  <div className="col-span-2">
                    <label htmlFor="prof-summary" className="field-label">Profile Summary</label>
                    <textarea
                      id="prof-summary"
                      rows={2}
                      className="textarea"
                      placeholder="Brief summary of your interests and coursework..."
                      value={personal.summary}
                      onChange={(e) => setPersonal({ ...personal, summary: e.target.value })}
                    />
                  </div>
                </div>
              </form>

              {/* Education */}
              <section className="card card-lg">
                <div className="card-header-row">
                  <h2 className="headline-sm">Education &amp; Qualifications</h2>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowEduForm((prev) => !prev)}
                  >
                    {showEduForm ? 'Cancel' : '+ Add'}
                  </button>
                </div>

                {showEduForm && (
                  <form onSubmit={handleAddEducation} className="subtle-box mb-md flex-col gap-sm">
                    <div className="form-grid-2">
                      <div>
                        <label className="field-label">Degree / Qualification *</label>
                        <input
                          type="text"
                          className="input"
                          placeholder="e.g. B.Tech in Computer Science"
                          value={eduForm.degree}
                          onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })}
                          required
                        />
                      </div>
                      <div>
                        <label className="field-label">Institution *</label>
                        <input
                          type="text"
                          className="input"
                          placeholder="e.g. Anna University"
                          value={eduForm.institution}
                          onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
                          required
                        />
                      </div>
                      <div>
                        <label className="field-label">Year Range</label>
                        <input
                          type="text"
                          className="input"
                          placeholder="e.g. 2023 – 2027"
                          value={eduForm.year_range}
                          onChange={(e) => setEduForm({ ...eduForm, year_range: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="field-label">CGPA / Percentage</label>
                        <input
                          type="text"
                          className="input"
                          placeholder="e.g. CGPA: 8.5 / 10"
                          value={eduForm.score}
                          onChange={(e) => setEduForm({ ...eduForm, score: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="flex-row" style={{ justifyContent: 'flex-end' }}>
                      <button type="submit" className="btn btn-primary">Save Education</button>
                    </div>
                  </form>
                )}

                {education.length === 0 ? (
                  <p className="body-sm text-muted">No education entries added yet.</p>
                ) : (
                  <div className="flex-col gap-md">
                    {education.map((edu) => (
                      <div key={edu.id} className="subtle-box flex-between flex-wrap">
                        <div>
                          <p className="title-md">{edu.degree}</p>
                          <p className="body-sm text-muted">
                            {edu.institution}{edu.location ? ` · ${edu.location}` : ''}
                          </p>
                        </div>
                        <div className="flex-row gap-md">
                          <div style={{ textAlign: 'right' }}>
                            <p className="label-md tabular-nums" style={{ margin: 0 }}>{edu.year_range}</p>
                            <p className="label-sm text-teal tabular-nums" style={{ margin: 0 }}>{edu.score}</p>
                          </div>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteEducation(edu.id)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Experience & Projects */}
              <section className="card card-lg">
                <div className="card-header-row">
                  <h2 className="headline-sm">Experience &amp; Projects</h2>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowExpForm((prev) => !prev)}
                  >
                    {showExpForm ? 'Cancel' : '+ Add'}
                  </button>
                </div>

                {showExpForm && (
                  <form onSubmit={handleAddExperience} className="subtle-box mb-md flex-col gap-sm">
                    <div className="form-grid-2">
                      <div>
                        <label className="field-label">Role / Project Title *</label>
                        <input
                          type="text"
                          className="input"
                          placeholder="e.g. Python Backend Intern"
                          value={expForm.title}
                          onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                          required
                        />
                      </div>
                      <div>
                        <label className="field-label">Organization / Course</label>
                        <input
                          type="text"
                          className="input"
                          placeholder="e.g. PixelCraft Digital"
                          value={expForm.organization}
                          onChange={(e) => setExpForm({ ...expForm, organization: e.target.value })}
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="field-label">Duration</label>
                        <input
                          type="text"
                          className="input"
                          placeholder="e.g. May 2026 – Jul 2026"
                          value={expForm.duration}
                          onChange={(e) => setExpForm({ ...expForm, duration: e.target.value })}
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="field-label">Description</label>
                        <textarea
                          rows={2}
                          className="textarea"
                          placeholder="Describe technologies used and work accomplished..."
                          value={expForm.description}
                          onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="flex-row" style={{ justifyContent: 'flex-end' }}>
                      <button type="submit" className="btn btn-primary">Save Experience</button>
                    </div>
                  </form>
                )}

                {experience.length === 0 ? (
                  <p className="body-sm text-muted">No internships or projects added yet.</p>
                ) : (
                  <div className="flex-col gap-md">
                    {experience.map((exp) => (
                      <article key={exp.id} className="subtle-box">
                        <div className="flex-between flex-wrap" style={{ marginBottom: '4px' }}>
                          <p className="title-md">
                            {exp.title}{exp.organization ? ` · ${exp.organization}` : ''}
                          </p>
                          <div className="flex-row gap-sm">
                            {exp.duration && (
                              <span className="label-sm text-muted tabular-nums">{exp.duration}</span>
                            )}
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteExperience(exp.id)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        {exp.description && (
                          <p className="body-sm text-muted">{exp.description}</p>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Right Column: Skills + Resume Upload */}
            <aside className="flex-col gap-lg">
              <section className="card">
                <div className="card-header-row">
                  <div>
                    <h2 className="headline-sm">Skills</h2>
                    <p className="body-sm text-muted mt-xs">
                      Add or remove skills to update your job match scores.
                    </p>
                  </div>
                </div>

                <div className="flex-row flex-wrap gap-sm mb-md">
                  {skills.length === 0 ? (
                    <p className="body-sm text-muted">No skills added yet.</p>
                  ) : (
                    skills.map((skill) => (
                      <span key={skill.id} className="skill-chip skill-chip-match">
                        <span>{skill.name}</span>
                        <button
                          type="button"
                          className="skill-remove-btn"
                          aria-label={`Remove ${skill.name}`}
                          onClick={() => handleDeleteSkill(skill.id)}
                        >
                          ×
                        </button>
                      </span>
                    ))
                  )}
                </div>

                <form onSubmit={handleAddSkill} className="flex-col gap-sm">
                  <div className="flex-row gap-sm">
                    <input
                      type="text"
                      className="input"
                      placeholder="Add skill (e.g. Docker)"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                    />
                    <select
                      className="select"
                      style={{ width: '130px', flexShrink: 0 }}
                      value={newSkillProf}
                      onChange={(e) => setNewSkillProf(e.target.value)}
                      aria-label="Skill proficiency"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                    Add Skill
                  </button>
                </form>
              </section>

              <section className="card">
                <div className="card-header-row">
                  <div>
                    <h2 className="headline-sm">Resume (PDF)</h2>
                    <p className="body-sm text-muted mt-xs">
                      PDF up to 5 MB. Text and skills are extracted automatically.
                    </p>
                  </div>
                </div>

                {profileMeta.resume_filename && (
                  <div className="subtle-box flex-between flex-wrap mb-md" style={{ gap: '8px' }}>
                    <div className="flex-row gap-sm" style={{ minWidth: 0, flex: '1 1 160px' }}>
                      <span className="material-symbols-outlined text-teal" aria-hidden="true">
                        picture_as_pdf
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <p className="title-md" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {profileMeta.resume_filename}
                        </p>
                        <p className="label-sm text-muted tabular-nums">
                          {profileMeta.resume_size_kb} KB
                        </p>
                      </div>
                    </div>
                    <div className="flex-row gap-sm">
                      <span className="badge badge-sm badge-success">Parsed</span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={handleDownloadResume}
                      >
                        Download
                      </button>
                    </div>
                  </div>
                )}

                <label
                  htmlFor="resume-upload-input"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '16px',
                    border: '1px dashed var(--color-outline-strong)',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--color-surface-subtle)',
                    cursor: uploading ? 'wait' : 'pointer',
                    textAlign: 'center',
                  }}
                >
                  <span className="material-symbols-outlined text-teal" style={{ fontSize: '22px' }}>
                    upload_file
                  </span>
                  <span className="label-md">
                    {uploading ? 'Extracting text & skills...' : 'Upload PDF resume'}
                  </span>
                  <span className="label-sm text-muted">Click to browse local .pdf file</span>
                  <input
                    id="resume-upload-input"
                    type="file"
                    accept=".pdf"
                    disabled={uploading}
                    onChange={handleResumeUpload}
                    style={{ display: 'none' }}
                  />
                </label>

                {extractedInfo && (
                  <div className="subtle-box mt-md">
                    <p className="label-md mb-sm">Extracted Skills from Resume</p>
                    {extractedInfo.extracted.length === 0 ? (
                      <p className="body-sm text-muted">No known technical keywords found in PDF.</p>
                    ) : (
                      <div className="flex-row flex-wrap gap-xs">
                        {extractedInfo.extracted.map((sk) => (
                          <span key={sk} className="skill-chip skill-chip-match">{sk}</span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {profileMeta.has_resume && profileMeta.resume_text_preview && (
                  <div className="mt-md">
                    <p className="label-sm text-muted mb-xs">Extracted Resume Text Preview</p>
                    <p
                      className="body-sm text-muted"
                      style={{
                        background: 'var(--color-surface-subtle)',
                        border: '1px solid var(--color-outline)',
                        borderRadius: 'var(--radius-md)',
                        padding: '10px',
                        maxHeight: '140px',
                        overflowY: 'auto',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {profileMeta.resume_text_preview}
                    </p>
                  </div>
                )}
              </section>
            </aside>
          </div>
        </>
      )}
    </Layout>
  );
}
