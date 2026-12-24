import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Plus, Trash2, X } from 'lucide-react';
import { formatDeadlineInput } from '../utils/formatters';

export const PROJECT_CATEGORIES = ['Personal', 'Academic', 'Open Source', 'Hackathon'];
export const PROJECT_STATUSES = ['Planning', 'In Progress', 'On Hold', 'Completed'];

function ProjectModalContent({ mode, initialProject, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(() =>
    mode === 'edit' && initialProject
      ? {
          name: initialProject.name || '',
          description: initialProject.description || '',
          category: initialProject.category || 'Personal',
          status: initialProject.status || 'Planning',
          technologies: Array.isArray(initialProject.technologies)
            ? initialProject.technologies
            : [],
          githubUrl: initialProject.githubUrl || '',
          liveUrl: initialProject.liveUrl || '',
          startDate: formatDeadlineInput(initialProject.startDate),
          targetDate: formatDeadlineInput(initialProject.targetDate),
          progress: initialProject.progress ?? 0,
        }
      : {
          name: '',
          description: '',
          category: 'Personal',
          status: 'Planning',
          technologies: [],
          githubUrl: '',
          liveUrl: '',
          startDate: '',
          targetDate: '',
          progress: 0,
        },
  );
  const [techInput, setTechInput] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && !saving && !deleting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [saving, deleting, onClose]);

  const addTechChips = (raw) => {
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    setForm((prev) => {
      const existingLower = new Set(prev.technologies.map((t) => t.toLowerCase()));
      const next = [...prev.technologies];
      for (const p of parts) {
        if (!existingLower.has(p.toLowerCase()) && next.length < 20) {
          existingLower.add(p.toLowerCase());
          next.push(p.slice(0, 40));
        }
      }
      return { ...prev, technologies: next };
    });
    setTechInput('');
  };

  const removeTechChip = (tech) => {
    setForm((prev) => ({
      ...prev,
      technologies: prev.technologies.filter((t) => t !== tech),
    }));
  };

  const handleTechKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTechChips(techInput);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanName = form.name.trim();
    if (!cleanName) {
      setError('Please enter a project name.');
      return;
    }

    const cleanGithub = form.githubUrl.trim();
    const cleanLive = form.liveUrl.trim();
    if (cleanGithub && !/^https?:\/\//i.test(cleanGithub)) {
      setError('GitHub URL must start with http:// or https://');
      return;
    }
    if (cleanLive && !/^https?:\/\//i.test(cleanLive)) {
      setError('Live URL must start with http:// or https://');
      return;
    }

    // Flush any pending text in tech input box
    let finalTech = [...form.technologies];
    if (techInput.trim()) {
      const lower = new Set(finalTech.map((t) => t.toLowerCase()));
      for (const p of techInput.split(',').map((s) => s.trim()).filter(Boolean)) {
        if (!lower.has(p.toLowerCase())) {
          lower.add(p.toLowerCase());
          finalTech.push(p);
        }
      }
    }

    setSaving(true);
    try {
      await onSave({
        name: cleanName,
        description: form.description.trim(),
        category: form.category,
        status: form.status,
        technologies: finalTech,
        githubUrl: cleanGithub,
        liveUrl: cleanLive,
        startDate: form.startDate ? new Date(`${form.startDate}T00:00:00`).toISOString() : null,
        targetDate: form.targetDate ? new Date(`${form.targetDate}T23:59:59`).toISOString() : null,
        progress: Number(form.progress),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialProject?._id || !onDelete) return;
    setDeleting(true);
    setError('');
    try {
      await onDelete(initialProject._id);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not delete project.');
      setDeleting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving && !deleting) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 580, maxHeight: '92vh', overflowY: 'auto' }}>
        <div className="modal-header">
          <h3 id="project-modal-title">{mode === 'edit' ? 'Edit project' : 'Create new project'}</h3>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            disabled={saving || deleting}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}

            <div className="field">
              <label htmlFor="proj-name" className="field-label">
                Project name
              </label>
              <input
                id="proj-name"
                type="text"
                autoFocus
                maxLength={120}
                placeholder="e.g., AI Resume Screener"
                className="input"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>

            <div className="field">
              <label htmlFor="proj-desc" className="field-label">
                Description
                <span className="field-hint">Optional</span>
              </label>
              <textarea
                id="proj-desc"
                maxLength={2000}
                placeholder="Short summary of what it solves, architecture highlights, or key features…"
                className="textarea"
                style={{ minHeight: 76 }}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>

            <div className="modal-row">
              <div className="field">
                <label htmlFor="proj-category" className="field-label">
                  Category
                </label>
                <select
                  id="proj-category"
                  className="select"
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                >
                  {PROJECT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="proj-status" className="field-label">
                  Status
                </label>
                <select
                  id="proj-status"
                  className="select"
                  value={form.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value;
                    setForm((p) => ({
                      ...p,
                      status: nextStatus,
                      progress: nextStatus === 'Completed' ? 100 : p.progress,
                    }));
                  }}
                >
                  {PROJECT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="proj-progress" className="field-label">
                Progress
                <span className="tabular" style={{ color: 'var(--primary)' }}>
                  {form.progress}%
                </span>
              </label>
              <input
                id="proj-progress"
                type="range"
                min={0}
                max={100}
                step={5}
                className="progress-slider"
                value={form.progress}
                onChange={(e) => setForm((p) => ({ ...p, progress: Number(e.target.value) }))}
              />
            </div>

            <div className="field">
              <label htmlFor="proj-tech" className="field-label">
                Technologies
                <span className="field-hint">Press Enter or comma to add</span>
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  id="proj-tech"
                  type="text"
                  className="input"
                  placeholder="React, Node.js, MongoDB…"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={handleTechKeyDown}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => addTechChips(techInput)}
                  title="Add tech tag"
                >
                  <Plus size={15} />
                </button>
              </div>
              {form.technologies.length > 0 && (
                <div className="tech-chips" style={{ marginTop: 6 }}>
                  {form.technologies.map((tech) => (
                    <span key={tech} className="tech-chip">
                      {tech}
                      <button
                        type="button"
                        onClick={() => removeTechChip(tech)}
                        aria-label={`Remove ${tech}`}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-row">
              <div className="field">
                <label htmlFor="proj-github" className="field-label">
                  GitHub URL
                  <span className="field-hint">Optional</span>
                </label>
                <input
                  id="proj-github"
                  type="url"
                  className="input"
                  placeholder="https://github.com/..."
                  value={form.githubUrl}
                  onChange={(e) => setForm((p) => ({ ...p, githubUrl: e.target.value }))}
                />
              </div>

              <div className="field">
                <label htmlFor="proj-live" className="field-label">
                  Live Demo URL
                  <span className="field-hint">Optional</span>
                </label>
                <input
                  id="proj-live"
                  type="url"
                  className="input"
                  placeholder="https://yourapp.vercel.app"
                  value={form.liveUrl}
                  onChange={(e) => setForm((p) => ({ ...p, liveUrl: e.target.value }))}
                />
              </div>
            </div>

            <div className="modal-row">
              <div className="field">
                <label htmlFor="proj-start" className="field-label">
                  Start date
                  <span className="field-hint">Optional</span>
                </label>
                <input
                  id="proj-start"
                  type="date"
                  className="input"
                  value={form.startDate}
                  onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                />
              </div>

              <div className="field">
                <label htmlFor="proj-target" className="field-label">
                  Target date
                  <span className="field-hint">Optional</span>
                </label>
                <input
                  id="proj-target"
                  type="date"
                  className="input"
                  value={form.targetDate}
                  onChange={(e) => setForm((p) => ({ ...p, targetDate: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            {mode === 'edit' && onDelete && (
              confirmDelete ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    {deleting ? <Loader2 size={14} className="spin" /> : 'Confirm delete'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setConfirmDelete(false)}
                    disabled={deleting}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger-soft btn-sm"
                  onClick={() => setConfirmDelete(true)}
                  disabled={saving || deleting}
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              )
            )}

            <div className="modal-footer-right">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={saving || deleting}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving || deleting}>
                {saving ? (
                  <>
                    <Loader2 size={15} className="spin" />
                    Saving…
                  </>
                ) : mode === 'edit' ? (
                  'Save changes'
                ) : (
                  'Create project'
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ProjectModal(props) {
  if (!props.isOpen) return null;
  const resetKey = `${props.mode || 'create'}-${props.initialProject?._id || 'new'}`;
  return <ProjectModalContent key={resetKey} {...props} />;
}
