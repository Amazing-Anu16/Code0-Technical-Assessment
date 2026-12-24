import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Columns3,
  List,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import {
  formatShortDate,
  getTodayDateKey,
  isTaskDueToday,
  isTaskOverdue,
} from '../utils/formatters';
import TaskModal from '../components/TaskModal';

const COLUMNS = [
  { key: 'todo', label: 'To Do', dotClass: 'col-dot--todo' },
  { key: 'in-progress', label: 'In Progress', dotClass: 'col-dot--in-progress' },
  { key: 'completed', label: 'Completed', dotClass: 'col-dot--completed' },
];

const STATUS_ORDER = ['todo', 'in-progress', 'completed'];

export default function TasksPage() {
  const { setDailyGoalSnapshot } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalState, setModalState] = useState({
    open: false,
    mode: 'create',
    task: null,
    defaultStatus: 'todo',
  });

  const [draggingId, setDraggingId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);
  const [busyIds, setBusyIds] = useState({});
  const [toast, setToast] = useState(null);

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
      // Non-critical background sync
    }
  }, [setDailyGoalSnapshot]);

  const fetchTasks = useCallback(async () => {
    setError('');
    try {
      const params = {};
      if (priorityFilter !== 'all') params.priority = priorityFilter;
      if (viewMode === 'list' && statusFilter !== 'all') params.status = statusFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const { data } = await api.get('/tasks', { params });
      setTasks(data.tasks || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load tasks.'));
    } finally {
      setLoading(false);
    }
  }, [priorityFilter, statusFilter, viewMode, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTasks();
    }, searchQuery ? 200 : 0);
    return () => clearTimeout(timer);
  }, [fetchTasks, searchQuery]);

  const openCreateModal = (defaultStatus = 'todo') => {
    setModalState({ open: true, mode: 'create', task: null, defaultStatus });
  };

  const openEditModal = (task) => {
    setModalState({ open: true, mode: 'edit', task, defaultStatus: task.status });
  };

  const closeModal = () => {
    setModalState((prev) => ({ ...prev, open: false }));
  };

  const handleSaveTask = async (payload) => {
    try {
      if (modalState.mode === 'edit' && modalState.task?._id) {
        const { data } = await api.put(`/tasks/${modalState.task._id}`, {
          ...payload,
          clientDate: getTodayDateKey(),
        });
        setTasks((prev) =>
          prev.map((item) => (item._id === modalState.task._id ? data.task : item)),
        );
        showToast('Task updated');
      } else {
        const { data } = await api.post('/tasks', {
          ...payload,
          clientDate: getTodayDateKey(),
        });
        setTasks((prev) => [data.task, ...prev]);
        showToast('Task created');
      }
      syncHeaderGoal();
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Could not save task.'));
    }
  };

  const handleDeleteTask = async (taskId) => {
    setBusyIds((prev) => ({ ...prev, [taskId]: true }));
    try {
      await api.delete(`/tasks/${taskId}`, { params: { date: getTodayDateKey() } });
      setTasks((prev) => prev.filter((item) => item._id !== taskId));
      showToast('Task deleted');
      syncHeaderGoal();
    } catch (err) {
      const msg = getErrorMessage(err, 'Could not delete task.');
      showToast(msg, 'error');
      throw new Error(msg);
    } finally {
      setBusyIds((prev) => ({ ...prev, [taskId]: false }));
    }
  };

  const handleStatusChange = async (taskId, nextStatus) => {
    const existing = tasks.find((t) => t._id === taskId);
    if (!existing || existing.status === nextStatus) return;

    const prevTasks = tasks;
    setBusyIds((prev) => ({ ...prev, [taskId]: true }));
    setTasks((prev) =>
      prev.map((t) =>
        t._id === taskId
          ? {
              ...t,
              status: nextStatus,
              completedAt: nextStatus === 'completed' ? new Date().toISOString() : null,
            }
          : t,
      ),
    );

    try {
      const { data } = await api.put(`/tasks/${taskId}`, {
        status: nextStatus,
        clientDate: getTodayDateKey(),
      });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? data.task : t)));
      showToast(
        `Moved to ${COLUMNS.find((c) => c.key === nextStatus)?.label || nextStatus}`,
      );
      syncHeaderGoal();
    } catch (err) {
      setTasks(prevTasks);
      showToast(getErrorMessage(err, 'Could not update task status.'), 'error');
    } finally {
      setBusyIds((prev) => ({ ...prev, [taskId]: false }));
    }
  };

  // Drag & Drop handlers
  const handleDragStart = (e, taskId) => {
    setDraggingId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverCol(null);
  };

  const handleColumnDragOver = (e, colKey) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCol !== colKey) setDragOverCol(colKey);
  };

  const handleColumnDrop = (e, colKey) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggingId;
    setDragOverCol(null);
    setDraggingId(null);
    if (taskId) {
      handleStatusChange(taskId, colKey);
    }
  };

  const groupedTasks = useMemo(() => {
    const groups = { todo: [], 'in-progress': [], completed: [] };
    for (const task of tasks) {
      if (groups[task.status]) groups[task.status].push(task);
      else groups.todo.push(task);
    }
    return groups;
  }, [tasks]);

  const overdueCount = useMemo(() => tasks.filter(isTaskOverdue).length, [tasks]);

  const confirmAndDeleteInline = (task) => {
    if (window.confirm(`Delete "${task.title}"? This action cannot be undone.`)) {
      handleDeleteTask(task._id).catch(() => {});
    }
  };

  return (
    <div>
      <section className="page-hero">
        <div>
          <h2>Task Board</h2>
          <p>
            <span className="tabular">{tasks.length}</span> shown
            {overdueCount > 0 && (
              <>
                {' · '}
                <span className="text-danger tabular">{overdueCount} overdue</span>
              </>
            )}
            {' · '}Drag cards between columns or use quick actions.
          </p>
        </div>
        <div className="page-hero-actions">
          <button type="button" className="btn btn-primary" onClick={() => openCreateModal('todo')}>
            <Plus size={16} />
            New task
          </button>
        </div>
      </section>

      {/* Toolbar */}
      <div className="tasks-toolbar">
        <div className="tasks-filters">
          <div className="search-box">
            <Search size={15} className="search-icon" />
            <input
              type="search"
              className="input"
              placeholder="Search tasks…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="filter-select"
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="all">All priorities</option>
            <option value="high">High priority</option>
            <option value="medium">Medium priority</option>
            <option value="low">Low priority</option>
          </select>

          {viewMode === 'list' && (
            <select
              className="filter-select"
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          )}
        </div>

        <div className="tasks-controls-right">
          <div className="segmented" role="tablist" aria-label="Task view mode">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'kanban'}
              className={`segmented-btn ${viewMode === 'kanban' ? 'active' : ''}`}
              onClick={() => setViewMode('kanban')}
            >
              <Columns3 size={15} />
              Board
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'list'}
              className={`segmented-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <List size={15} />
              List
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
        <div className="kanban-board">
          {[1, 2, 3].map((n) => (
            <div key={n} className="kanban-column">
              <div className="kanban-col-header">
                <div className="skeleton" style={{ width: 90, height: 18 }} />
              </div>
              <div className="kanban-col-body">
                <div className="skeleton" style={{ width: '100%', height: 110 }} />
                <div className="skeleton" style={{ width: '100%', height: 96 }} />
              </div>
            </div>
          ))}
        </div>
      ) : viewMode === 'kanban' ? (
        <div className="kanban-board">
          {COLUMNS.map((column) => {
            const colTasks = groupedTasks[column.key] || [];
            const isOver = dragOverCol === column.key;
            const colIndex = STATUS_ORDER.indexOf(column.key);

            return (
              <div
                key={column.key}
                className={`kanban-column ${isOver ? 'kanban-column--dragover' : ''}`}
                onDragOver={(e) => handleColumnDragOver(e, column.key)}
                onDragLeave={() => {
                  if (dragOverCol === column.key) setDragOverCol(null);
                }}
                onDrop={(e) => handleColumnDrop(e, column.key)}
              >
                <div className="kanban-col-header">
                  <div className="kanban-col-title">
                    <span className={`col-dot ${column.dotClass}`} />
                    <span>{column.label}</span>
                    <span className="kanban-count tabular">{colTasks.length}</span>
                  </div>
                  <button
                    type="button"
                    className="btn-icon"
                    title={`Add task to ${column.label}`}
                    aria-label={`Add task to ${column.label}`}
                    onClick={() => openCreateModal(column.key)}
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <div className="kanban-col-body">
                  {colTasks.length === 0 ? (
                    <div className="kanban-empty">
                      No tasks in {column.label}. Drag a card here or click + to add one.
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const overdue = isTaskOverdue(task);
                      const dueToday = isTaskDueToday(task);
                      const done = task.status === 'completed';
                      const isBusy = Boolean(busyIds[task._id]);

                      return (
                        <article
                          key={task._id}
                          draggable={!isBusy}
                          onDragStart={(e) => handleDragStart(e, task._id)}
                          onDragEnd={handleDragEnd}
                          className={`kanban-card ${overdue ? 'kanban-card--overdue' : ''} ${
                            draggingId === task._id ? 'kanban-card--dragging' : ''
                          }`}
                        >
                          <div className="kanban-card-top">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                              {overdue && (
                                <span className="badge badge-overdue">
                                  <AlertTriangle size={11} />
                                  Overdue
                                </span>
                              )}
                            </div>

                            <div className="kanban-card-actions">
                              <button
                                type="button"
                                className="btn-icon"
                                title="Edit task"
                                aria-label={`Edit ${task.title}`}
                                onClick={() => openEditModal(task)}
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn-icon btn-icon--danger"
                                title="Delete task"
                                aria-label={`Delete ${task.title}`}
                                disabled={isBusy}
                                onClick={() => confirmAndDeleteInline(task)}
                              >
                                {isBusy ? <Loader2 size={14} className="spin" /> : <Trash2 size={14} />}
                              </button>
                            </div>
                          </div>

                          <h4
                            className={`kanban-card-title ${done ? 'kanban-card-title--done' : ''}`}
                          >
                            {task.title}
                          </h4>

                          {task.description && (
                            <p className="kanban-card-desc">{task.description}</p>
                          )}

                          <div className="kanban-card-footer">
                            <span
                              className={`deadline-chip ${
                                overdue
                                  ? 'deadline-chip--overdue'
                                  : dueToday
                                  ? 'deadline-chip--today'
                                  : ''
                              }`}
                            >
                              <Calendar size={12} />
                              {dueToday ? 'Today' : formatShortDate(task.deadline)}
                            </span>

                            <div className="quick-move-btns">
                              {colIndex > 0 && (
                                <button
                                  type="button"
                                  className="btn-icon"
                                  style={{ width: 26, height: 26 }}
                                  disabled={isBusy}
                                  title={`Move to ${COLUMNS[colIndex - 1].label}`}
                                  aria-label={`Move ${task.title} to ${COLUMNS[colIndex - 1].label}`}
                                  onClick={() =>
                                    handleStatusChange(task._id, STATUS_ORDER[colIndex - 1])
                                  }
                                >
                                  <ArrowLeft size={14} />
                                </button>
                              )}
                              {colIndex < STATUS_ORDER.length - 1 && (
                                <button
                                  type="button"
                                  className="btn-icon"
                                  style={{ width: 26, height: 26 }}
                                  disabled={isBusy}
                                  title={`Move to ${COLUMNS[colIndex + 1].label}`}
                                  aria-label={`Move ${task.title} to ${COLUMNS[colIndex + 1].label}`}
                                  onClick={() =>
                                    handleStatusChange(task._id, STATUS_ORDER[colIndex + 1])
                                  }
                                >
                                  <ArrowRight size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          {tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <List size={20} />
              </div>
              <h4>No tasks match your filters</h4>
              <p>Try adjusting your search or priority filter, or create a brand new task.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => openCreateModal('todo')}
              >
                <Plus size={14} />
                Create task
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="task-table">
                <thead>
                  <tr>
                    <th style={{ width: 42 }} aria-label="Complete" />
                    <th>Task</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Deadline</th>
                    <th style={{ width: 92, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => {
                    const overdue = isTaskOverdue(task);
                    const dueToday = isTaskDueToday(task);
                    const done = task.status === 'completed';
                    const isBusy = Boolean(busyIds[task._id]);

                    return (
                      <tr key={task._id} className={overdue ? 'row-overdue' : ''}>
                        <td>
                          <button
                            type="button"
                            className={`task-check-btn ${done ? 'task-check-btn--done' : ''}`}
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusChange(task._id, done ? 'todo' : 'completed')
                            }
                            aria-label={
                              done ? `Reopen ${task.title}` : `Complete ${task.title}`
                            }
                          >
                            {isBusy ? <Loader2 size={12} className="spin" /> : <Check size={13} />}
                          </button>
                        </td>
                        <td>
                          <div
                            className={`table-task-title ${done ? 'table-task-title--done' : ''}`}
                          >
                            {task.title}
                          </div>
                          {task.description && (
                            <div className="table-task-desc">{task.description}</div>
                          )}
                        </td>
                        <td>
                          <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                        </td>
                        <td>
                          <select
                            className="inline-status-select"
                            value={task.status}
                            disabled={isBusy}
                            onChange={(e) => handleStatusChange(task._id, e.target.value)}
                            aria-label={`Change status for ${task.title}`}
                          >
                            <option value="todo">To Do</option>
                            <option value="in-progress">In Progress</option>
                            <option value="completed">Completed</option>
                          </select>
                        </td>
                        <td>
                          <span
                            className={`deadline-chip ${
                              overdue
                                ? 'deadline-chip--overdue'
                                : dueToday
                                ? 'deadline-chip--today'
                                : ''
                            }`}
                          >
                            {overdue ? <AlertTriangle size={13} /> : <Calendar size={13} />}
                            {overdue
                              ? `Overdue · ${formatShortDate(task.deadline)}`
                              : dueToday
                              ? 'Due today'
                              : formatShortDate(task.deadline)}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                            <button
                              type="button"
                              className="btn-icon"
                              title="Edit task"
                              aria-label={`Edit ${task.title}`}
                              onClick={() => openEditModal(task)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn-icon btn-icon--danger"
                              title="Delete task"
                              aria-label={`Delete ${task.title}`}
                              disabled={isBusy}
                              onClick={() => confirmAndDeleteInline(task)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <TaskModal
        isOpen={modalState.open}
        mode={modalState.mode}
        initialTask={modalState.task}
        defaultStatus={modalState.defaultStatus}
        onClose={closeModal}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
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
