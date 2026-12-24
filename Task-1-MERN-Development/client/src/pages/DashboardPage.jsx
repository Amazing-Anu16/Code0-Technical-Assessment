import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Edit3,
  Flame,
  FolderKanban,
  Loader2,
  Plus,
  RefreshCw,
  Target,
  TrendingUp,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import {
  formatGreetingDate,
  formatShortDate,
  getTodayDateKey,
  isTaskDueToday,
  isTaskOverdue,
} from '../utils/formatters';
import TaskModal from '../components/TaskModal';

const STATUS_LABELS = {
  todo: 'To Do',
  'in-progress': 'In Progress',
  completed: 'Completed',
};

export default function DashboardPage() {
  const { user, setDailyGoalSnapshot, updateUserState } = useAuth();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalForm, setGoalForm] = useState({
    targetProblems: 3,
    targetTasks: 5,
    weeklyGoalTarget: 15,
  });
  const [savingGoal, setSavingGoal] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2800);
  }, []);

  const applySummary = useCallback(
    (data) => {
      setError('');
      setSummary(data);
      if (data?.dailyGoal) {
        setDailyGoalSnapshot(data.dailyGoal);
        setGoalForm({
          targetProblems: data.dailyGoal.targetProblems,
          targetTasks: data.dailyGoal.targetTasks,
          weeklyGoalTarget: data.goals?.weeklyGoalTarget ?? 15,
        });
      }
    },
    [setDailyGoalSnapshot],
  );

  const fetchSummary = useCallback(async () => {
    try {
      const { data } = await api.get('/dashboard/summary', {
        params: { date: getTodayDateKey() },
      });
      applySummary(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load dashboard summary.'));
    } finally {
      setLoading(false);
    }
  }, [applySummary]);

  useEffect(() => {
    let active = true;
    api
      .get('/dashboard/summary', {
        params: { date: getTodayDateKey() },
      })
      .then(({ data }) => {
        if (!active) return;
        applySummary(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err, 'Unable to load dashboard summary.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applySummary]);

  const handleUpdateGoal = async (payload, successMsg = 'Daily goal updated') => {
    setSavingGoal(true);
    try {
      const { data } = await api.put('/dashboard/daily-goal', {
        date: getTodayDateKey(),
        ...payload,
      });

      if (data?.dailyGoal) {
        setDailyGoalSnapshot(data.dailyGoal);
        setSummary((prev) =>
          prev
            ? {
                ...prev,
                dailyGoal: data.dailyGoal,
                goals: {
                  dailyGoalTarget: data.user?.dailyGoalTarget ?? prev.goals.dailyGoalTarget,
                  weeklyGoalTarget: data.user?.weeklyGoalTarget ?? prev.goals.weeklyGoalTarget,
                  dailyTaskTarget: data.user?.dailyTaskTarget ?? prev.goals.dailyTaskTarget,
                },
                dsa: {
                  ...prev.dsa,
                  targetDaily: data.dailyGoal.targetProblems,
                },
              }
            : prev,
        );
      }
      if (data?.user) {
        updateUserState(data.user);
      }
      setEditingGoal(false);
      showToast(successMsg);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update daily goal.'), 'error');
    } finally {
      setSavingGoal(false);
    }
  };

  const handleStepProblems = (delta) => {
    if (!summary?.dailyGoal || savingGoal) return;
    const next = Math.max(0, Math.min(100, summary.dailyGoal.completedProblems + delta));
    if (next === summary.dailyGoal.completedProblems) return;
    handleUpdateGoal(
      { completedProblems: next },
      delta > 0 ? 'Logged +1 problem for today' : 'Updated completed problems',
    );
  };

  const handleGoalFormSubmit = (e) => {
    e.preventDefault();
    handleUpdateGoal({
      targetProblems: Number(goalForm.targetProblems),
      targetTasks: Number(goalForm.targetTasks),
      weeklyGoalTarget: Number(goalForm.weeklyGoalTarget),
    });
  };

  const handleToggleTaskStatus = async (task) => {
    const nextStatus = task.status === 'completed' ? 'todo' : 'completed';
    setBusyTaskId(task._id);
    try {
      await api.put(`/tasks/${task._id}`, {
        status: nextStatus,
        clientDate: getTodayDateKey(),
      });
      await fetchSummary();
      showToast(nextStatus === 'completed' ? 'Task marked completed' : 'Task moved to To Do');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update task status.'), 'error');
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleCreateTask = async (payload) => {
    try {
      await api.post('/tasks', {
        ...payload,
        clientDate: getTodayDateKey(),
      });
      await fetchSummary();
      showToast('Task created');
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Failed to create task.'));
    }
  };

  const firstName = user?.name?.split(' ')[0] || 'Developer';

  if (loading) {
    return (
      <div>
        <div className="page-hero">
          <div>
            <div className="skeleton" style={{ width: 240, height: 28, marginBottom: 8 }} />
            <div className="skeleton" style={{ width: 180, height: 16 }} />
          </div>
        </div>
        <div className="kpi-grid">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="card kpi-card">
              <div className="skeleton" style={{ width: '55%', height: 14 }} />
              <div className="skeleton" style={{ width: '35%', height: 32 }} />
              <div className="skeleton" style={{ width: '80%', height: 12 }} />
            </div>
          ))}
        </div>
        <div className="dashboard-grid">
          <div className="card" style={{ height: 300 }}>
            <div className="card-body">
              <div className="skeleton" style={{ width: '100%', height: 240 }} />
            </div>
          </div>
          <div className="card" style={{ height: 300 }}>
            <div className="card-body">
              <div className="skeleton" style={{ width: '100%', height: 240 }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const dailyGoal = summary?.dailyGoal || {
    targetProblems: user?.dailyGoalTarget ?? 3,
    completedProblems: 0,
    targetTasks: user?.dailyTaskTarget ?? 5,
    completedTasks: 0,
    overallProgressPercent: 0,
  };
  const taskStats = summary?.tasks || {
    total: 0,
    pending: 0,
    todo: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
    completedToday: 0,
    upcoming: [],
    recent: [],
  };
  const streak = summary?.streak || { current: 0, longest: 0, activeDays: 0 };
  const weeklyActivity = summary?.weeklyActivity || [];

  const problemPct =
    dailyGoal.targetProblems > 0
      ? Math.min(100, Math.round((dailyGoal.completedProblems / dailyGoal.targetProblems) * 100))
      : 0;
  const taskGoalPct =
    dailyGoal.targetTasks > 0
      ? Math.min(100, Math.round((dailyGoal.completedTasks / dailyGoal.targetTasks) * 100))
      : 0;

  return (
    <div>
      <section className="page-hero">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2>Good to see you, {firstName}</h2>
            {streak.current > 0 && (
              <span className="streak-chip tabular">
                <Flame size={13} />
                {streak.current}-day streak
              </span>
            )}
          </div>
          <p>{formatGreetingDate()} · Live snapshot of your DSA, projects, and tasks.</p>
        </div>
        <div className="page-hero-actions">
          <button type="button" className="btn btn-secondary" onClick={fetchSummary}>
            <RefreshCw size={15} />
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setTaskModalOpen(true)}
          >
            <Plus size={16} />
            New task
          </button>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 20 }} role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Live KPI Summary Cards */}
      <section className="kpi-grid" aria-label="Key metrics">
        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">DSA Problems Solved</span>
            <div className="kpi-icon kpi-icon--indigo">
              <Code2 size={18} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value tabular">{summary?.dsa?.totalSolved ?? 0}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 13.5, fontWeight: 600 }}>
              / {summary?.dsa?.totalTracked ?? 0} tracked
            </span>
          </div>
          <div className="kpi-sub">
            <span className="tabular">{summary?.dsa?.solvedToday ?? 0} solved today</span>
            <Link to="/dsa" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              Open Sheet
            </Link>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active Projects</span>
            <div className="kpi-icon kpi-icon--sky">
              <FolderKanban size={18} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value tabular">{summary?.projects?.activeCount ?? 0}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 13.5, fontWeight: 600 }}>
              / {summary?.projects?.totalCount ?? 0} total
            </span>
          </div>
          <div className="kpi-sub">
            <span className="tabular">{summary?.projects?.completedCount ?? 0} completed</span>
            <Link to="/projects" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              View all
            </Link>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Pending vs Completed</span>
            <div className="kpi-icon kpi-icon--emerald">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value tabular">{taskStats.pending}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 14, fontWeight: 600 }}>
              / {taskStats.completed} done
            </span>
          </div>
          <div className="kpi-sub">
            <span>
              {taskStats.todo} To Do · {taskStats.inProgress} In Progress
            </span>
            {taskStats.overdue > 0 && (
              <span className="text-danger tabular">{taskStats.overdue} overdue</span>
            )}
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Daily Goal Progress</span>
            <div className="kpi-icon kpi-icon--amber">
              <Target size={18} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value tabular">{dailyGoal.overallProgressPercent}%</span>
            <span className="badge badge-in-progress">
              <TrendingUp size={12} />
              Today
            </span>
          </div>
          <div className="progress-track" aria-label="Daily goal progress bar">
            <div
              className={`progress-fill ${
                dailyGoal.overallProgressPercent >= 100 ? 'progress-fill--success' : ''
              }`}
              style={{ width: `${dailyGoal.overallProgressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="dashboard-grid">
        {/* Left Column: Daily Goals + Upcoming Deadlines */}
        <div className="dashboard-stack">
          <div className="card">
            <div className="card-header">
              <div>
                <h3>Daily Goals</h3>
                <p>
                  Weekly coding target:{' '}
                  <strong className="tabular">
                    {summary?.goals?.weeklyGoalTarget ?? user?.weeklyGoalTarget ?? 15}
                  </strong>{' '}
                  problems
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setEditingGoal((prev) => !prev)}
              >
                <Edit3 size={14} />
                {editingGoal ? 'Cancel' : 'Edit targets'}
              </button>
            </div>

            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {editingGoal && (
                <form
                  onSubmit={handleGoalFormSubmit}
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: 'var(--primary-soft)',
                    border: '1px solid var(--primary-border)',
                  }}
                >
                  <div className="goal-edit-grid">
                    <div className="field">
                      <label htmlFor="goal-problems" className="field-label">
                        Daily Problems
                      </label>
                      <input
                        id="goal-problems"
                        type="number"
                        min={1}
                        max={50}
                        className="input"
                        value={goalForm.targetProblems}
                        onChange={(e) =>
                          setGoalForm((prev) => ({ ...prev, targetProblems: e.target.value }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="goal-tasks" className="field-label">
                        Daily Tasks
                      </label>
                      <input
                        id="goal-tasks"
                        type="number"
                        min={1}
                        max={50}
                        className="input"
                        value={goalForm.targetTasks}
                        onChange={(e) =>
                          setGoalForm((prev) => ({ ...prev, targetTasks: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                  <div className="field" style={{ marginBottom: 14 }}>
                    <label htmlFor="goal-weekly" className="field-label">
                      Weekly Problem Target
                    </label>
                    <input
                      id="goal-weekly"
                      type="number"
                      min={1}
                      max={300}
                      className="input"
                      value={goalForm.weeklyGoalTarget}
                      onChange={(e) =>
                        setGoalForm((prev) => ({ ...prev, weeklyGoalTarget: e.target.value }))
                      }
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setEditingGoal(false)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={savingGoal}>
                      {savingGoal ? <Loader2 size={14} className="spin" /> : 'Save targets'}
                    </button>
                  </div>
                </form>
              )}

              <div className="goal-widget-row">
                <div className="goal-widget-header">
                  <span className="goal-widget-title">
                    <Code2 size={15} color="var(--primary)" />
                    Coding Problems
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="goal-widget-count tabular">
                      {dailyGoal.completedProblems} / {dailyGoal.targetProblems}
                    </span>
                    <div className="goal-stepper">
                      <button
                        type="button"
                        className="stepper-btn"
                        disabled={savingGoal || dailyGoal.completedProblems <= 0}
                        onClick={() => handleStepProblems(-1)}
                        aria-label="Decrease completed problems"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        className="stepper-btn"
                        disabled={savingGoal}
                        onClick={() => handleStepProblems(1)}
                        aria-label="Increase completed problems"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${problemPct >= 100 ? 'progress-fill--success' : ''}`}
                    style={{ width: `${problemPct}%` }}
                  />
                </div>
              </div>

              <div className="goal-widget-row">
                <div className="goal-widget-header">
                  <span className="goal-widget-title">
                    <CheckCircle2 size={15} color="var(--success)" />
                    Tasks Completed Today
                  </span>
                  <span className="goal-widget-count tabular">
                    {dailyGoal.completedTasks} / {dailyGoal.targetTasks}
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${
                      taskGoalPct >= 100 ? 'progress-fill--success' : ''
                    }`}
                    style={{ width: `${taskGoalPct}%` }}
                  />
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Auto-synced from your Task Board &amp; DSA Sheet completions.
                </span>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h3>Upcoming Deadlines</h3>
                <p>Prioritize overdue and soon-due tasks</p>
              </div>
              <Link to="/tasks" className="btn btn-ghost btn-sm">
                View all <ArrowRight size={14} />
              </Link>
            </div>

            {taskStats.upcoming.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Calendar size={20} />
                </div>
                <h4>All caught up</h4>
                <p>No pending tasks with upcoming deadlines. Add one to stay ahead of schedule.</p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setTaskModalOpen(true)}
                >
                  <Plus size={14} />
                  Add task with deadline
                </button>
              </div>
            ) : (
              <div className="task-mini-list">
                {taskStats.upcoming.map((task) => {
                  const overdue = isTaskOverdue(task);
                  const dueToday = isTaskDueToday(task);
                  const isBusy = busyTaskId === task._id;

                  return (
                    <div key={task._id} className="task-mini-item">
                      <button
                        type="button"
                        className={`task-check-btn ${
                          task.status === 'completed' ? 'task-check-btn--done' : ''
                        }`}
                        disabled={isBusy}
                        onClick={() => handleToggleTaskStatus(task)}
                        title="Toggle completion"
                        aria-label={`Mark ${task.title} as completed`}
                      >
                        {isBusy ? <Loader2 size={12} className="spin" /> : <Check size={13} />}
                      </button>

                      <div className="task-mini-main">
                        <div className="task-mini-title">{task.title}</div>
                        <div className="task-mini-meta">
                          <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                          <span
                            className={`deadline-chip ${
                              overdue
                                ? 'deadline-chip--overdue'
                                : dueToday
                                ? 'deadline-chip--today'
                                : ''
                            }`}
                          >
                            {overdue ? <AlertTriangle size={12} /> : <Clock size={12} />}
                            {overdue
                              ? `Overdue · ${formatShortDate(task.deadline)}`
                              : dueToday
                              ? 'Due today'
                              : formatShortDate(task.deadline)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Weekly Activity Mini Chart + Recent Tasks */}
        <div className="dashboard-stack">
          <div className="card">
            <div className="card-header">
              <div>
                <h3>Weekly Activity</h3>
                <p>
                  Longest streak: <strong className="tabular">{streak.longest}d</strong> · Last 7
                  days
                </p>
              </div>
              <Link to="/analytics" className="btn btn-ghost btn-sm">
                <BarChart3 size={14} />
                Full analytics
              </Link>
            </div>
            <div className="card-body">
              <div className="mini-chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyActivity} margin={{ top: 4, right: 6, left: 6, bottom: 0 }}>
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#64748b', fontSize: 11.5 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 9,
                        border: '1px solid #e2e8f0',
                        fontSize: 12,
                      }}
                    />
                    <Bar
                      dataKey="dsa"
                      name="DSA Solved"
                      stackId="a"
                      fill="#4f46e5"
                      radius={[0, 0, 4, 4]}
                      maxBarSize={28}
                    />
                    <Bar
                      dataKey="tasks"
                      name="Tasks Done"
                      stackId="a"
                      fill="#10b981"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={28}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h3>Recent Tasks</h3>
                <p>{taskStats.total} total tasks in your workspace</p>
              </div>
              <Link to="/tasks" className="btn btn-ghost btn-sm">
                Open board <ArrowRight size={14} />
              </Link>
            </div>

            {taskStats.recent.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <CheckCircle2 size={20} />
                </div>
                <h4>Create your first task</h4>
                <p>
                  Track study blocks, mock interviews, resume updates, or coding sprints with Kanban
                  and List views.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setTaskModalOpen(true)}
                >
                  <Plus size={14} />
                  Create task
                </button>
              </div>
            ) : (
              <div className="task-mini-list">
                {taskStats.recent.map((task) => {
                  const done = task.status === 'completed';
                  const overdue = isTaskOverdue(task);
                  const isBusy = busyTaskId === task._id;

                  return (
                    <div key={task._id} className="task-mini-item">
                      <button
                        type="button"
                        className={`task-check-btn ${done ? 'task-check-btn--done' : ''}`}
                        disabled={isBusy}
                        onClick={() => handleToggleTaskStatus(task)}
                        title={done ? 'Move back to To Do' : 'Mark completed'}
                        aria-label={
                          done ? `Reopen ${task.title}` : `Mark ${task.title} as completed`
                        }
                      >
                        {isBusy ? <Loader2 size={12} className="spin" /> : <Check size={13} />}
                      </button>

                      <div className="task-mini-main">
                        <div className={`task-mini-title ${done ? 'task-mini-title--done' : ''}`}>
                          {task.title}
                        </div>
                        <div className="task-mini-meta">
                          <span className={`badge badge-${task.status}`}>
                            {STATUS_LABELS[task.status]}
                          </span>
                          <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                          {task.deadline && (
                            <span
                              className={`deadline-chip ${overdue ? 'deadline-chip--overdue' : ''}`}
                            >
                              <Calendar size={12} />
                              {formatShortDate(task.deadline)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      <TaskModal
        isOpen={taskModalOpen}
        mode="create"
        onClose={() => setTaskModalOpen(false)}
        onSave={handleCreateTask}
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
