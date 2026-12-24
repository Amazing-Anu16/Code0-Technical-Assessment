import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Code2,
  Flame,
  RefreshCw,
  Target,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getErrorMessage } from '../api/axios';
import { getTodayDateKey } from '../utils/formatters';

const TASK_COLORS = {
  Completed: '#10b981',
  'In Progress': '#4f46e5',
  'To Do': '#94a3b8',
};

const DIFF_COLORS = {
  Easy: '#10b981',
  Medium: '#f59e0b',
  Hard: '#ef4444',
};

const getHeatLevelClass = (count) => {
  if (!count || count <= 0) return '';
  if (count === 1) return 'heatmap-lvl-1';
  if (count <= 3) return 'heatmap-lvl-2';
  if (count <= 5) return 'heatmap-lvl-3';
  return 'heatmap-lvl-4';
};

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [weeklyRange, setWeeklyRange] = useState('7d');

  const fetchAnalytics = useCallback(async () => {
    try {
      const { data } = await api.get('/analytics', {
        params: { date: getTodayDateKey() },
      });
      setError('');
      setAnalytics(data.analytics);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/analytics', { params: { date: getTodayDateKey() } })
      .then(({ data }) => {
        if (!active) return;
        setError('');
        setAnalytics(data.analytics);
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load analytics.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div>
        <div className="kpi-grid">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="card kpi-card">
              <div className="skeleton" style={{ width: '55%', height: 14 }} />
              <div className="skeleton" style={{ width: '35%', height: 32 }} />
              <div className="skeleton" style={{ width: '75%', height: 12 }} />
            </div>
          ))}
        </div>
        <div className="analytics-grid">
          <div className="card analytics-span-2" style={{ height: 300, padding: 20 }}>
            <div className="skeleton" style={{ width: '100%', height: '100%' }} />
          </div>
        </div>
      </div>
    );
  }

  const consistency = analytics?.consistency || {
    currentStreak: 0,
    longestStreak: 0,
    activeDays: 0,
    totalActivities90d: 0,
    heatmap: [],
  };
  const taskStats = analytics?.tasks || {
    total: 0,
    todo: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
    completionRate: 0,
    byPriority: [],
  };
  const dsaStats = analytics?.dsa || {
    total: 0,
    solved: 0,
    completionRate: 0,
    byDifficulty: [],
    byTopic: [],
  };

  const weeklyData =
    weeklyRange === '7d'
      ? analytics?.weeklyProgress?.last7Days || []
      : analytics?.weeklyProgress?.last4Weeks || [];

  const taskPieData = [
    { name: 'Completed', value: taskStats.completed },
    { name: 'In Progress', value: taskStats.inProgress },
    { name: 'To Do', value: taskStats.todo },
  ].filter((d) => d.value > 0);

  const difficultyPieData = (dsaStats.byDifficulty || [])
    .map((d) => ({ name: d.difficulty, value: d.solved, total: d.total }))
    .filter((d) => d.value > 0);

  const topicChartData = (dsaStats.byTopic || []).slice(0, 10);

  return (
    <div>
      <section className="page-hero">
        <div>
          <h2>Progress Analytics</h2>
          <p>
            Real-time MongoDB aggregations across your DSA sheet, task board, and coding streaks.
          </p>
        </div>
        <div className="page-hero-actions">
          <button type="button" className="btn btn-secondary" onClick={fetchAnalytics}>
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 18 }} role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Streak & Summary KPI Cards */}
      <section className="kpi-grid">
        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Current Streak</span>
            <div className="kpi-icon kpi-icon--amber">
              <Flame size={18} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value tabular">{consistency.currentStreak}</span>
            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>days</span>
          </div>
          <div className="kpi-sub">
            <span>Keep logging a problem or task daily</span>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Longest Streak</span>
            <div className="kpi-icon kpi-icon--indigo">
              <Trophy size={18} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value tabular">{consistency.longestStreak}</span>
            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>days</span>
          </div>
          <div className="kpi-sub">
            <span className="tabular">{consistency.activeDays} active days (last 90d)</span>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Task Completion Rate</span>
            <div className="kpi-icon kpi-icon--emerald">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value tabular">{taskStats.completionRate}%</span>
            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
              {taskStats.completed}/{taskStats.total}
            </span>
          </div>
          <div className="kpi-sub">
            <span className={taskStats.overdue > 0 ? 'text-danger tabular' : ''}>
              {taskStats.overdue} overdue · {taskStats.pending} pending
            </span>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">DSA Mastery Rate</span>
            <div className="kpi-icon kpi-icon--sky">
              <Code2 size={18} />
            </div>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-value tabular">{dsaStats.completionRate}%</span>
            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
              {dsaStats.solved}/{dsaStats.total}
            </span>
          </div>
          <div className="kpi-sub">
            <span className="tabular">{consistency.totalActivities90d} total actions (90d)</span>
          </div>
        </div>
      </section>

      {/* Weekly Progress + 90-Day Heatmap */}
      <section className="analytics-grid">
        <div className="card analytics-span-2">
          <div className="card-header">
            <div>
              <h3>Weekly Progress</h3>
              <p>DSA problems solved and tasks completed over time</p>
            </div>
            <div className="segmented" role="tablist" aria-label="Progress timeframe">
              <button
                type="button"
                role="tab"
                aria-selected={weeklyRange === '7d'}
                className={`segmented-btn ${weeklyRange === '7d' ? 'active' : ''}`}
                onClick={() => setWeeklyRange('7d')}
              >
                Last 7 days
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={weeklyRange === '4w'}
                className={`segmented-btn ${weeklyRange === '4w' ? 'active' : ''}`}
                onClick={() => setWeeklyRange('4w')}
              >
                Last 4 weeks
              </button>
            </div>
          </div>
          <div className="card-body">
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 6px 16px -4px rgba(15,23,42,0.08)',
                      fontSize: 12.5,
                    }}
                  />
                  <Bar dataKey="dsa" name="DSA Solved" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  <Bar dataKey="tasks" name="Tasks Done" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Coding Consistency Heatmap */}
        <div className="card analytics-span-2">
          <div className="card-header">
            <div>
              <h3>Coding Consistency Heatmap</h3>
              <p>90-day activity calendar combining solved DSA problems and completed tasks</p>
            </div>
            <span className="badge badge-neutral tabular">
              <Calendar size={12} />
              {consistency.totalActivities90d} activities
            </span>
          </div>
          <div className="card-body">
            <div className="heatmap-wrap">
              <div className="heatmap-grid" role="img" aria-label="90-day coding activity heatmap">
                {(consistency.heatmap || []).map((day) => (
                  <div
                    key={day.date}
                    className={`heatmap-cell ${getHeatLevelClass(day.count)}`}
                    title={`${day.date}: ${day.count} total (${day.dsa} DSA, ${day.tasks} tasks)`}
                  />
                ))}
              </div>
            </div>
            <div className="heatmap-legend">
              <span>Less</span>
              <span className="heatmap-cell" />
              <span className="heatmap-cell heatmap-lvl-1" />
              <span className="heatmap-cell heatmap-lvl-2" />
              <span className="heatmap-cell heatmap-lvl-3" />
              <span className="heatmap-cell heatmap-lvl-4" />
              <span>More</span>
            </div>
          </div>
        </div>

        {/* Task Completion Donut */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Task Distribution</h3>
              <p>{taskStats.completionRate}% overall completion rate</p>
            </div>
            <Link to="/tasks" className="btn btn-ghost btn-sm">
              Open Tasks
            </Link>
          </div>
          <div className="card-body">
            {taskPieData.length === 0 ? (
              <div className="empty-state" style={{ padding: '48px 16px' }}>
                <div className="empty-state-icon">
                  <Target size={20} />
                </div>
                <h4>No tasks yet</h4>
                <p>Add tasks to track completion rate and status breakdown.</p>
              </div>
            ) : (
              <>
                <div className="chart-box" style={{ height: 230 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={taskPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={90}
                        paddingAngle={3}
                      >
                        {taskPieData.map((entry) => (
                          <Cell key={entry.name} fill={TASK_COLORS[entry.name] || '#64748b'} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="donut-legend">
                  {taskPieData.map((entry) => (
                    <div key={entry.name} className="donut-legend-item">
                      <span
                        className="donut-swatch"
                        style={{ background: TASK_COLORS[entry.name] || '#64748b' }}
                      />
                      <span>
                        {entry.name} ({entry.value})
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* DSA Difficulty Donut */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3>DSA by Difficulty (Solved)</h3>
              <p>{dsaStats.solved} solved across Easy, Medium &amp; Hard</p>
            </div>
            <Link to="/dsa" className="btn btn-ghost btn-sm">
              Open Sheet
            </Link>
          </div>
          <div className="card-body">
            {difficultyPieData.length === 0 ? (
              <div className="empty-state" style={{ padding: '48px 16px' }}>
                <div className="empty-state-icon">
                  <Code2 size={20} />
                </div>
                <h4>No solved problems yet</h4>
                <p>Mark DSA problems as Solved to view your difficulty mix.</p>
              </div>
            ) : (
              <>
                <div className="chart-box" style={{ height: 230 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={difficultyPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={90}
                        paddingAngle={3}
                      >
                        {difficultyPieData.map((entry) => (
                          <Cell key={entry.name} fill={DIFF_COLORS[entry.name] || '#64748b'} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="donut-legend">
                  {difficultyPieData.map((entry) => (
                    <div key={entry.name} className="donut-legend-item">
                      <span
                        className="donut-swatch"
                        style={{ background: DIFF_COLORS[entry.name] || '#64748b' }}
                      />
                      <span>
                        {entry.name} ({entry.value}/{entry.total})
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* DSA Topic Horizontal Bar Chart */}
        <div className="card analytics-span-2">
          <div className="card-header">
            <div>
              <h3>DSA Topic Mastery</h3>
              <p>Solved vs. total problems per topic</p>
            </div>
          </div>
          <div className="card-body">
            {topicChartData.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Code2 size={20} />
                </div>
                <h4>No topic data yet</h4>
                <p>Add problems across topics like Arrays, Trees, Graphs, and DP to visualize mastery.</p>
              </div>
            ) : (
              <div className="chart-box" style={{ height: Math.max(240, topicChartData.length * 36) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topicChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 24, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="topic"
                      width={126}
                      tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 10,
                        border: '1px solid #e2e8f0',
                        fontSize: 12.5,
                      }}
                    />
                    <Bar dataKey="total" name="Total" fill="#e2e8f0" radius={[0, 5, 5, 0]} barSize={14} />
                    <Bar dataKey="solved" name="Solved" fill="#4f46e5" radius={[0, 5, 5, 0]} barSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
