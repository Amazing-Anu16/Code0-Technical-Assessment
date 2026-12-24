import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  ExternalLink,
  Layers,
  List,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getTodayDateKey } from '../utils/formatters';
import DsaProblemModal, {
  DSA_DIFFICULTIES,
  DSA_SHEET_TAGS,
  DSA_STATUSES,
  DSA_TOPICS,
} from '../components/DsaProblemModal';

const DIFF_BADGE_CLASS = {
  Easy: 'badge-easy',
  Medium: 'badge-med',
  Hard: 'badge-hard',
};

export default function DsaPage() {
  const { setDailyGoalSnapshot } = useAuth();

  const [problems, setProblems] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState('accordion');
  const [searchQuery, setSearchQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sheetFilter, setSheetFilter] = useState('all');

  const [expandedTopics, setExpandedTopics] = useState({});
  const [busyIds, setBusyIds] = useState({});
  const [toast, setToast] = useState(null);
  const [modalState, setModalState] = useState({
    open: false,
    mode: 'create',
    problem: null,
    defaultTopic: 'Arrays',
  });

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2800);
  }, []);

  const syncHeaderGoal = useCallback(async () => {
    try {
      const { data } = await api.get('/dashboard/summary', {
        params: { date: getTodayDateKey() },
      });
      if (data?.dailyGoal) {
        setDailyGoalSnapshot(data.dailyGoal);
      }
    } catch {
      // Non-blocking sync
    }
  }, [setDailyGoalSnapshot]);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await api.get('/dsa/stats');
      setStats(data.stats);
    } catch {
      // Handled with main error state
    }
  }, []);

  const fetchProblems = useCallback(async () => {
    setError('');
    try {
      const params = {};
      if (topicFilter !== 'all') params.topic = topicFilter;
      if (difficultyFilter !== 'all') params.difficulty = difficultyFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (sheetFilter !== 'all') params.sheetTag = sheetFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const { data } = await api.get('/dsa', { params });
      setProblems(data.problems || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load DSA problems.'));
    } finally {
      setLoading(false);
    }
  }, [topicFilter, difficultyFilter, statusFilter, sheetFilter, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProblems();
    }, searchQuery ? 200 : 0);
    return () => clearTimeout(timer);
  }, [fetchProblems, searchQuery]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const groupedByTopic = useMemo(() => {
    const map = {};
    for (const problem of problems) {
      const key = problem.topic || 'Other';
      if (!map[key]) map[key] = [];
      map[key].push(problem);
    }
    return Object.entries(map)
      .map(([topic, items]) => {
        const solved = items.filter((p) => p.status === 'Solved').length;
        return {
          topic,
          items,
          solved,
          total: items.length,
          percent: items.length > 0 ? Math.round((solved / items.length) * 100) : 0,
        };
      })
      .sort((a, b) => b.total - a.total || a.topic.localeCompare(b.topic));
  }, [problems]);

  const isTopicExpanded = (topic, index) => {
    if (expandedTopics[topic] !== undefined) return expandedTopics[topic];
    return index < 3 || topicFilter !== 'all' || Boolean(searchQuery.trim());
  };

  const toggleTopic = (topic, currentState) => {
    setExpandedTopics((prev) => ({ ...prev, [topic]: !currentState }));
  };

  const openCreateModal = (defaultTopic = 'Arrays') => {
    setModalState({ open: true, mode: 'create', problem: null, defaultTopic });
  };

  const openEditModal = (problem) => {
    setModalState({ open: true, mode: 'edit', problem, defaultTopic: problem.topic });
  };

  const closeModal = () => setModalState((prev) => ({ ...prev, open: false }));

  const handleSave = async (payload) => {
    try {
      if (modalState.mode === 'edit' && modalState.problem?._id) {
        const { data } = await api.put(`/dsa/${modalState.problem._id}`, {
          ...payload,
          clientDate: getTodayDateKey(),
        });
        setProblems((prev) =>
          prev.map((p) => (p._id === modalState.problem._id ? data.problem : p)),
        );
        showToast('Problem updated');
      } else {
        const { data } = await api.post('/dsa', {
          ...payload,
          clientDate: getTodayDateKey(),
        });
        setProblems((prev) => [data.problem, ...prev]);
        setExpandedTopics((prev) => ({ ...prev, [data.problem.topic]: true }));
        showToast('Problem added to sheet');
      }
      fetchStats();
      syncHeaderGoal();
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Could not save problem.'));
    }
  };

  const handleStatusChange = async (problemId, nextStatus) => {
    const existing = problems.find((p) => p._id === problemId);
    if (!existing || existing.status === nextStatus) return;

    const prevProblems = problems;
    setBusyIds((prev) => ({ ...prev, [problemId]: true }));
    setProblems((prev) =>
      prev.map((p) =>
        p._id === problemId
          ? {
              ...p,
              status: nextStatus,
              solvedAt: nextStatus === 'Solved' ? new Date().toISOString() : null,
            }
          : p,
      ),
    );

    try {
      const { data } = await api.put(`/dsa/${problemId}`, {
        status: nextStatus,
        clientDate: getTodayDateKey(),
      });
      setProblems((prev) => prev.map((p) => (p._id === problemId ? data.problem : p)));
      fetchStats();
      syncHeaderGoal();
      showToast(nextStatus === 'Solved' ? 'Marked as Solved!' : `Status set to ${nextStatus}`);
    } catch (err) {
      setProblems(prevProblems);
      showToast(getErrorMessage(err, 'Failed to update status.'), 'error');
    } finally {
      setBusyIds((prev) => ({ ...prev, [problemId]: false }));
    }
  };

  const handleDelete = async (problemId) => {
    setBusyIds((prev) => ({ ...prev, [problemId]: true }));
    try {
      await api.delete(`/dsa/${problemId}`, { params: { date: getTodayDateKey() } });
      setProblems((prev) => prev.filter((p) => p._id !== problemId));
      fetchStats();
      syncHeaderGoal();
      showToast('Problem deleted');
    } catch (err) {
      const msg = getErrorMessage(err, 'Could not delete problem.');
      showToast(msg, 'error');
      throw new Error(msg);
    } finally {
      setBusyIds((prev) => ({ ...prev, [problemId]: false }));
    }
  };

  const confirmDelete = (problem) => {
    if (window.confirm(`Remove "${problem.title}" from your DSA sheet?`)) {
      handleDelete(problem._id).catch(() => {});
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setTopicFilter('all');
    setDifficultyFilter('all');
    setStatusFilter('all');
    setSheetFilter('all');
  };

  const hasFilters =
    Boolean(searchQuery.trim()) ||
    topicFilter !== 'all' ||
    difficultyFilter !== 'all' ||
    statusFilter !== 'all' ||
    sheetFilter !== 'all';

  const renderProblemRow = (problem) => {
    const isSolved = problem.status === 'Solved';
    const isBusy = Boolean(busyIds[problem._id]);

    return (
      <tr key={problem._id}>
        <td style={{ width: 42 }}>
          <button
            type="button"
            className={`task-check-btn ${isSolved ? 'task-check-btn--done' : ''}`}
            disabled={isBusy}
            onClick={() => handleStatusChange(problem._id, isSolved ? 'Todo' : 'Solved')}
            aria-label={isSolved ? `Mark ${problem.title} unsolved` : `Mark ${problem.title} solved`}
          >
            {isBusy ? <Loader2 size={12} className="spin" /> : <Check size={13} />}
          </button>
        </td>
        <td>
          <div className="dsa-problem-title-row">
            <span className={`table-task-title ${isSolved ? 'table-task-title--done' : ''}`}>
              {problem.title}
            </span>
            {problem.problemLink && (
              <a
                href={problem.problemLink}
                target="_blank"
                rel="noopener noreferrer"
                className="dsa-ext-link"
                title={`Open on ${problem.platform}`}
                aria-label={`Open ${problem.title} externally`}
              >
                <ExternalLink size={14} />
              </a>
            )}
          </div>
          {problem.notes && <div className="dsa-note-preview">{problem.notes}</div>}
        </td>
        {viewMode === 'table' && (
          <td>
            <span className="badge badge-neutral">{problem.topic}</span>
          </td>
        )}
        <td>
          <span className={`badge ${DIFF_BADGE_CLASS[problem.difficulty] || 'badge-neutral'}`}>
            {problem.difficulty}
          </span>
        </td>
        <td>
          <span className="badge badge-sheet">{problem.sheetTag}</span>
        </td>
        <td>
          <select
            className="inline-status-select"
            value={problem.status}
            disabled={isBusy}
            onChange={(e) => handleStatusChange(problem._id, e.target.value)}
            aria-label={`Status for ${problem.title}`}
          >
            {DSA_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </td>
        <td style={{ textAlign: 'right', width: 88 }}>
          <div style={{ display: 'inline-flex', gap: 3 }}>
            <button
              type="button"
              className="btn-icon"
              onClick={() => openEditModal(problem)}
              title="Edit problem"
              aria-label={`Edit ${problem.title}`}
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              className="btn-icon btn-icon--danger"
              onClick={() => confirmDelete(problem)}
              disabled={isBusy}
              title="Delete problem"
              aria-label={`Delete ${problem.title}`}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </td>
      </tr>
    );
  };

  const overallSolved = stats?.solved ?? 0;
  const overallTotal = stats?.total ?? 0;
  const overallPct = stats?.completionPercent ?? 0;

  return (
    <div>
      <section className="page-hero">
        <div>
          <h2>DSA Problem Tracker</h2>
          <p>
            SDE Sheet workspace for Striver, Blind 75 &amp; Love Babbar preparation. Solving updates
            your Dashboard &amp; streak automatically.
          </p>
        </div>
        <div className="page-hero-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openCreateModal(topicFilter !== 'all' ? topicFilter : 'Arrays')}
          >
            <Plus size={16} />
            Add problem
          </button>
        </div>
      </section>

      {/* Top Progress Header */}
      <section className="card dsa-overview-card" aria-label="DSA overall progress">
        <div className="dsa-overall-block">
          <div className="dsa-overall-top">
            <div>
              <div className="dsa-overall-title">Overall Sheet Progress</div>
              <div className="dsa-overall-count tabular">
                {overallSolved} <span>/ {overallTotal} solved</span>
              </div>
            </div>
            <span className="badge badge-in-progress tabular" style={{ fontSize: 13 }}>
              {overallPct}%
            </span>
          </div>
          <div className="progress-track" style={{ height: 10 }}>
            <div
              className={`progress-fill ${overallPct >= 100 ? 'progress-fill--success' : ''}`}
              style={{ width: `${overallPct}%` }}
            />
          </div>
          <div style={{ display: 'flex', gap: 14, fontSize: 12.5, color: 'var(--text-muted)', flexWrap: 'wrap' }}>
            <span className="tabular">{stats?.attempted ?? 0} Attempted</span>
            <span className="tabular">{stats?.revisit ?? 0} Revisit</span>
            <span className="tabular">{stats?.todo ?? 0} Todo</span>
          </div>
        </div>

        <div className="dsa-diff-grid">
          {DSA_DIFFICULTIES.map((level) => {
            const row = stats?.byDifficulty?.[level] || { solved: 0, total: 0 };
            const pct = row.total > 0 ? Math.round((row.solved / row.total) * 100) : 0;
            const lower = level.toLowerCase();

            return (
              <div key={level} className="dsa-diff-card">
                <div className="dsa-diff-top">
                  <span className={`dsa-diff-${lower}`}>{level}</span>
                  <span className="tabular" style={{ color: 'var(--text-muted)' }}>
                    {pct}%
                  </span>
                </div>
                <div className="dsa-diff-count tabular">
                  {row.solved} <span>/ {row.total}</span>
                </div>
                <div className="progress-track" style={{ height: 6 }}>
                  <div className={`progress-fill dsa-diff-fill--${lower}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="tasks-toolbar">
        <div className="tasks-filters">
          <div className="search-box">
            <Search size={15} className="search-icon" />
            <input
              type="search"
              className="input"
              placeholder="Search problem or notes…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="filter-select"
            aria-label="Filter by topic"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
          >
            <option value="all">All topics</option>
            {DSA_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            aria-label="Filter by difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
          >
            <option value="all">All difficulties</option>
            {DSA_DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            {DSA_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            aria-label="Filter by sheet tag"
            value={sheetFilter}
            onChange={(e) => setSheetFilter(e.target.value)}
          >
            <option value="all">All sheets</option>
            {DSA_SHEET_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              Clear
            </button>
          )}
        </div>

        <div className="tasks-controls-right">
          <div className="segmented" role="tablist" aria-label="DSA view mode">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'accordion'}
              className={`segmented-btn ${viewMode === 'accordion' ? 'active' : ''}`}
              onClick={() => setViewMode('accordion')}
            >
              <Layers size={15} />
              Topics
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'table'}
              className={`segmented-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
            >
              <List size={15} />
              Table
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 18 }} role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="topic-accordion-list">
          {[1, 2, 3].map((n) => (
            <div key={n} className="card" style={{ padding: 20 }}>
              <div className="skeleton" style={{ width: '40%', height: 22, marginBottom: 12 }} />
              <div className="skeleton" style={{ width: '100%', height: 48 }} />
            </div>
          ))}
        </div>
      ) : problems.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">
              <Code2 size={22} />
            </div>
            <h4>{hasFilters ? 'No matching problems' : 'Start your SDE Sheet'}</h4>
            <p>
              {hasFilters
                ? 'Try clearing or adjusting your active filters.'
                : 'Add LeetCode, GFG, or Codeforces problems by topic and track your solved progress.'}
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openCreateModal()}>
              <Plus size={14} />
              Add your first problem
            </button>
          </div>
        </div>
      ) : viewMode === 'accordion' ? (
        <div className="topic-accordion-list">
          {groupedByTopic.map(({ topic, items, solved, total, percent }, idx) => {
            const expanded = isTopicExpanded(topic, idx);
            return (
              <section key={topic} className="card topic-accordion">
                <button
                  type="button"
                  className="topic-accordion-trigger"
                  onClick={() => toggleTopic(topic, expanded)}
                  aria-expanded={expanded}
                >
                  <div className="topic-accordion-left">
                    {expanded ? (
                      <ChevronDown size={18} color="var(--text-muted)" />
                    ) : (
                      <ChevronRight size={18} color="var(--text-muted)" />
                    )}
                    <span className="topic-accordion-title">{topic}</span>
                    <span className="badge badge-neutral tabular">
                      {solved}/{total} solved
                    </span>
                  </div>

                  <div className="topic-accordion-right">
                    <div className="topic-progress-wrap">
                      <div className="progress-track" style={{ height: 7 }}>
                        <div
                          className={`progress-fill ${percent >= 100 ? 'progress-fill--success' : ''}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                    <span className="tabular" style={{ fontSize: 12.5, fontWeight: 700, minWidth: 36, textAlign: 'right' }}>
                      {percent}%
                    </span>
                  </div>
                </button>

                {expanded && (
                  <div className="topic-accordion-body table-wrap">
                    <table className="task-table">
                      <thead>
                        <tr>
                          <th style={{ width: 42 }} aria-label="Solved" />
                          <th>Problem</th>
                          <th>Difficulty</th>
                          <th>Sheet</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right', width: 88 }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>{items.map(renderProblemRow)}</tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="card table-wrap">
          <table className="task-table">
            <thead>
              <tr>
                <th style={{ width: 42 }} aria-label="Solved" />
                <th>Problem</th>
                <th>Topic</th>
                <th>Difficulty</th>
                <th>Sheet</th>
                <th>Status</th>
                <th style={{ textAlign: 'right', width: 88 }}>Actions</th>
              </tr>
            </thead>
            <tbody>{problems.map(renderProblemRow)}</tbody>
          </table>
        </div>
      )}

      <DsaProblemModal
        isOpen={modalState.open}
        mode={modalState.mode}
        initialProblem={modalState.problem}
        defaultTopic={modalState.defaultTopic}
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
