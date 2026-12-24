import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  GitBranch,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { formatShortDate } from '../utils/formatters';
import ProjectModal, { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../components/ProjectModal';

const STATUS_BADGE_MAP = {
  Planning: 'badge-proj-planning',
  'In Progress': 'badge-proj-progress',
  'On Hold': 'badge-proj-hold',
  Completed: 'badge-proj-completed',
};

const FILTER_TABS = ['All', ...PROJECT_STATUSES];

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusTab, setStatusTab] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);

  const [modalState, setModalState] = useState({
    open: false,
    mode: 'create',
    project: null,
  });

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2800);
  }, []);

  const fetchProjects = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get('/projects');
      setProjects(data.projects || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load projects.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const countsByStatus = useMemo(() => {
    const counts = { All: projects.length, Planning: 0, 'In Progress': 0, 'On Hold': 0, Completed: 0 };
    for (const p of projects) {
      if (counts[p.status] !== undefined) counts[p.status] += 1;
    }
    return counts;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusTab !== 'All' && p.status !== statusTab) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (q) {
        const hay = [
          p.name,
          p.description,
          ...(Array.isArray(p.technologies) ? p.technologies : []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, statusTab, categoryFilter, searchQuery]);

  const handleSave = async (payload) => {
    try {
      if (modalState.mode === 'edit' && modalState.project?._id) {
        const { data } = await api.put(`/projects/${modalState.project._id}`, payload);
        setProjects((prev) =>
          prev.map((item) => (item._id === modalState.project._id ? data.project : item)),
        );
        showToast('Project updated');
      } else {
        const { data } = await api.post('/projects', payload);
        setProjects((prev) => [data.project, ...prev]);
        showToast('Project created');
      }
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Could not save project.'));
    }
  };

  const handleDelete = async (projectId) => {
    try {
      await api.delete(`/projects/${projectId}`);
      setProjects((prev) => prev.filter((item) => item._id !== projectId));
      showToast('Project deleted');
    } catch (err) {
      const msg = getErrorMessage(err, 'Could not delete project.');
      showToast(msg, 'error');
      throw new Error(msg);
    }
  };

  const confirmDelete = (project) => {
    if (window.confirm(`Delete project "${project.name}"?`)) {
      handleDelete(project._id).catch(() => {});
    }
  };

  const openCreateModal = () => setModalState({ open: true, mode: 'create', project: null });
  const openEditModal = (project) => setModalState({ open: true, mode: 'edit', project });
  const closeModal = () => setModalState((prev) => ({ ...prev, open: false }));

  return (
    <div>
      <section className="page-hero">
        <div>
          <h2>Project Workspace</h2>
          <p>
            Track personal, academic, hackathon, and open-source builds from planning to launch.
          </p>
        </div>
        <div className="page-hero-actions">
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            New project
          </button>
        </div>
      </section>

      {/* Filter Tabs + Search */}
      <div className="tasks-toolbar">
        <div className="status-tabs" role="tablist" aria-label="Filter projects by status">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={statusTab === tab}
              className={`status-tab ${statusTab === tab ? 'active' : ''}`}
              onClick={() => setStatusTab(tab)}
            >
              <span>{tab}</span>
              <span className="tabular" style={{ opacity: 0.78 }}>
                {countsByStatus[tab] ?? 0}
              </span>
            </button>
          ))}
        </div>

        <div className="tasks-controls-right" style={{ flexWrap: 'wrap' }}>
          <div className="search-box" style={{ minWidth: 210 }}>
            <Search size={15} className="search-icon" />
            <input
              type="search"
              className="input"
              placeholder="Search name or tech…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select
            className="filter-select"
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All categories</option>
            {PROJECT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 18 }} role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="projects-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="card project-card">
              <div className="skeleton" style={{ width: '55%', height: 22 }} />
              <div className="skeleton" style={{ width: '100%', height: 42 }} />
              <div className="skeleton" style={{ width: '100%', height: 10 }} />
              <div className="skeleton" style={{ width: '70%', height: 26 }} />
            </div>
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">
              <FolderKanban size={22} />
            </div>
            <h4>{projects.length === 0 ? 'No projects added yet' : 'No matching projects'}</h4>
            <p>
              {projects.length === 0
                ? 'Showcase your portfolio builds with progress bars, tech stacks, GitHub links, and live demos.'
                : 'Try switching status tabs or clearing your search filter.'}
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
              <Plus size={14} />
              Create project
            </button>
          </div>
        </div>
      ) : (
        <div className="projects-grid">
          {filteredProjects.map((project) => (
            <article key={project._id} className="card project-card">
              <div className="project-card-top">
                <div className="project-badges">
                  <span className={`badge ${STATUS_BADGE_MAP[project.status] || 'badge-neutral'}`}>
                    {project.status}
                  </span>
                  <span className="badge badge-neutral">{project.category}</span>
                </div>
                <div style={{ display: 'inline-flex', gap: 2 }}>
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => openEditModal(project)}
                    title="Edit project"
                    aria-label={`Edit ${project.name}`}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn-icon btn-icon--danger"
                    onClick={() => confirmDelete(project)}
                    title="Delete project"
                    aria-label={`Delete ${project.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div>
                <h3>{project.name}</h3>
                {project.description ? (
                  <p className="project-desc">{project.description}</p>
                ) : (
                  <p className="project-desc" style={{ color: 'var(--text-subtle)' }}>
                    No description provided yet.
                  </p>
                )}
              </div>

              <div className="project-progress-block">
                <div className="project-progress-top">
                  <span>Completion</span>
                  <span className="tabular">{project.progress}%</span>
                </div>
                <div className="progress-track" style={{ height: 7 }}>
                  <div
                    className={`progress-fill ${
                      project.progress >= 100 ? 'progress-fill--success' : ''
                    }`}
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>

              {project.technologies?.length > 0 && (
                <div className="tech-chips">
                  {project.technologies.slice(0, 6).map((tech) => (
                    <span key={tech} className="tech-chip">
                      {tech}
                    </span>
                  ))}
                  {project.technologies.length > 6 && (
                    <span className="tech-chip">+{project.technologies.length - 6}</span>
                  )}
                </div>
              )}

              <div className="project-card-footer">
                <div className="project-links">
                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-link-pill"
                    >
                      <GitBranch size={13} />
                      Code
                    </a>
                  )}
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-link-pill"
                    >
                      <ExternalLink size={13} />
                      Live
                    </a>
                  )}
                  {!project.githubUrl && !project.liveUrl && (
                    <span style={{ fontSize: 12, color: 'var(--text-subtle)' }}>No links</span>
                  )}
                </div>

                {project.targetDate && (
                  <span className="deadline-chip">
                    <Calendar size={12} />
                    {formatShortDate(project.targetDate)}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <ProjectModal
        isOpen={modalState.open}
        mode={modalState.mode}
        initialProject={modalState.project}
        onClose={closeModal}
        onSave={handleSave}
        onDelete={handleDelete}
      />

      {toast && (
        <div className={`toast toast--${toast.type}`} role="status">
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
