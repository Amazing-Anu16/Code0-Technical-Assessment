import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  FolderGit2,
  Loader2,
  Lock,
  Mail,
  Sparkles,
} from 'lucide-react';
import { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';

const SHOWCASE_FEATURES = [
  {
    icon: Code2,
    title: 'Placement-Focused DSA Tracking',
    desc: 'Stay consistent with daily problem targets, topic mastery, and streak momentum.',
  },
  {
    icon: CheckCircle2,
    title: 'Kanban & Deadline Task Board',
    desc: 'Prioritize applications, revision blocks, and sprints with overdue alerts.',
  },
  {
    icon: FolderGit2,
    title: 'Portfolio Project Pipeline',
    desc: 'Keep academic and personal projects organized from ideation to deployment.',
  },
  {
    icon: BarChart3,
    title: 'Consistency Analytics',
    desc: 'Turn everyday coding effort into clear visual progress over weeks.',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errors = {};
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      errors.email = 'Email address is required';
    } else if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      errors.email = 'Enter a valid email address';
    }

    if (!password) {
      errors.password = 'Password is required';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    if (!validate()) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(redirectPath, { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <aside className="auth-showcase">
        <BrandLogo size={34} dark />

        <div className="auth-showcase-content">
          <div className="auth-eyebrow">
            <Sparkles size={13} />
            <span>Built for Engineering Placements</span>
          </div>
          <h1>Track every problem, task, and project in one calm workspace.</h1>
          <p>
            DevTrack helps students and aspiring developers build daily coding consistency without
            scattered spreadsheets or noisy checklists.
          </p>

          <div className="auth-feature-list">
            {SHOWCASE_FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="auth-feature-item">
                <div className="auth-feature-icon">
                  <Icon size={17} />
                </div>
                <div>
                  <h3>{title}</h3>
                  <span>{desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="auth-showcase-footer">
          <span>DevTrack · Phase 1 Workspace</span>
          <span>MERN + JWT Auth</span>
        </div>
      </aside>

      <main className="auth-form-pane">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <BrandLogo size={34} />
          </div>

          <div className="auth-card-header">
            <h2>Welcome back</h2>
            <p>Sign in to continue your placement prep workspace.</p>
          </div>

          {serverError && (
            <div className="alert alert-error" style={{ marginBottom: 18 }} role="alert">
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{serverError}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="login-email" className="field-label">
                Email address
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <Mail size={16} />
                </span>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@university.edu"
                  className={`input input--pl ${fieldErrors.email ? 'input--error' : ''}`}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                  }}
                />
              </div>
              {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
            </div>

            <div className="field">
              <label htmlFor="login-password" className="field-label">
                Password
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <Lock size={16} />
                </span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className={`input input--pl input--pr ${fieldErrors.password ? 'input--error' : ''}`}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                  }}
                />
                <button
                  type="button"
                  className="input-icon-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
            </div>

            <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  Signing in…
                </>
              ) : (
                'Sign in to DevTrack'
              )}
            </button>
          </form>

          <p className="auth-switch">
            Don&apos;t have an account yet? <Link to="/register">Create one free</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
