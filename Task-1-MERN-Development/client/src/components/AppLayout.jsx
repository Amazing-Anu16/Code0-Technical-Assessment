import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Code2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Target,
  X,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getTodayDateKey, getUserInitials } from '../utils/formatters';
import BrandLogo from './BrandLogo';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Tasks', to: '/tasks', icon: CheckSquare },
  { label: 'DSA Tracker', to: '/dsa', icon: Code2 },
  { label: 'Projects', to: '/projects', icon: FolderKanban },
  { label: 'Analytics', to: '/analytics', icon: BarChart3 },
];

const ROUTE_META = {
  '/dashboard': { title: 'Dashboard', subtitle: 'Your live placement prep overview' },
  '/tasks': { title: 'Tasks', subtitle: 'Organize priorities across Kanban & List views' },
  '/dsa': { title: 'DSA Tracker', subtitle: 'SDE sheet progress by topic & difficulty' },
  '/projects': { title: 'Projects', subtitle: 'Track personal & academic builds' },
  '/analytics': { title: 'Analytics', subtitle: 'Streaks, consistency & skill mastery' },
};

export default function AppLayout() {
  const { user, logout, dailyGoalSnapshot, setDailyGoalSnapshot } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const pageMeta = ROUTE_META[location.pathname] || {
    title: 'DevTrack',
    subtitle: 'Developer Productivity Platform',
  };

  useEffect(() => {
    if (!dailyGoalSnapshot) {
      api
        .get('/dashboard/summary', { params: { date: getTodayDateKey() } })
        .then(({ data }) => {
          if (data?.dailyGoal) {
            setDailyGoalSnapshot(data.dailyGoal);
          }
        })
        .catch(() => {
          // Silent fallback; dashboard handles full error state
        });
    }
  }, [dailyGoalSnapshot, setDailyGoalSnapshot]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const goalCompleted =
    (dailyGoalSnapshot?.completedProblems ?? 0) + (dailyGoalSnapshot?.completedTasks ?? 0);
  const goalTarget =
    (dailyGoalSnapshot?.targetProblems ?? user?.dailyGoalTarget ?? 3) +
    (dailyGoalSnapshot?.targetTasks ?? user?.dailyTaskTarget ?? 5);
  const goalPercent =
    dailyGoalSnapshot?.overallProgressPercent ??
    (goalTarget > 0 ? Math.min(100, Math.round((goalCompleted / goalTarget) * 100)) : 0);

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'sidebar-backdrop--open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside
        className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''} ${
          mobileOpen ? 'sidebar--mobile-open' : ''
        }`}
      >
        <div className="sidebar-header">
          <Link to="/dashboard" aria-label="DevTrack home">
            <BrandLogo size={30} dark showWordmark={!collapsed || mobileOpen} />
          </Link>
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed((prev) => !prev)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>
          {mobileOpen && (
            <button
              type="button"
              className="sidebar-collapse-btn"
              style={{ display: 'inline-flex' }}
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <span className="sidebar-section-label">Workspace</span>
          {NAV_ITEMS.map(({ label, to, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              title={collapsed ? label : undefined}
            >
              <Icon size={18} style={{ flexShrink: 0 }} />
              {(!collapsed || mobileOpen) && (
                <>
                  <span className="nav-item-text">{label}</span>
                  {badge && <span className="nav-badge">{badge}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user" title={collapsed ? user?.name : undefined}>
            <div className="avatar">{getUserInitials(user?.name)}</div>
            {(!collapsed || mobileOpen) && (
              <div className="sidebar-user-meta">
                <div className="sidebar-user-name">{user?.name}</div>
                <div className="sidebar-user-email">{user?.email}</div>
              </div>
            )}
          </div>
          <button
            type="button"
            className="logout-btn"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={15} />
            {(!collapsed || mobileOpen) && <span>Logout</span>}
          </button>
        </div>
      </aside>

      <div className={`app-main ${collapsed ? 'app-main--expanded' : ''}`}>
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn-icon mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div className="topbar-title-group">
              <h1>{pageMeta.title}</h1>
              <span>{pageMeta.subtitle}</span>
            </div>
          </div>

          <div className="topbar-right">
            <Link to="/dashboard" className="goal-pill" title="Today's combined goal progress">
              <Target size={14} />
              <span>Daily Goal</span>
              <span className="tabular">{goalPercent}%</span>
              <span className="goal-pill-bar" aria-hidden="true">
                <span className="goal-pill-fill" style={{ width: `${goalPercent}%` }} />
              </span>
            </Link>
            <div className="avatar avatar--sm" title={user?.name}>
              {getUserInitials(user?.name)}
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
