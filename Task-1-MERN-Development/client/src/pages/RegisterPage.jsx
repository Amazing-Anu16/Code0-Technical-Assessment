import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  Target,
  TrendingUp,
  User,
} from 'lucide-react';
import { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';

const getPasswordStrength = (pwd) => {
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 1) return { score: Math.max(score, pwd ? 1 : 0), label: 'Weak', tone: 'weak' };
  if (score <= 2) return { score, label: 'Fair', tone: 'fair' };
  if (score === 3) return { score, label: 'Good', tone: 'strong' };
  return { score, label: 'Strong', tone: 'strong' };
};

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const validate = () => {
    const errors = {};
    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (!cleanName) {
      errors.name = 'Full name is required';
    } else if (cleanName.length < 2) {
      errors.name = 'Name must be at least 2 characters';
    }

    if (!cleanEmail) {
      errors.email = 'Email address is required';
    } else if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      errors.email = 'Enter a valid email address';
    }

    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }

    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match';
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
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error, 'Unable to create your account'));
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
            <span>Start Your Consistency Streak</span>
          </div>
          <h1>A clear roadmap from day one to offer day.</h1>
          <p>
            Create your free DevTrack account to set daily coding goals, organize sprint tasks, and
            keep your interview preparation on schedule.
          </p>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <Target size={17} />
              </div>
              <div>
                <h3>Custom Daily Targets</h3>
                <span>Adjust problem and task goals directly from your dashboard as intensity grows.</span>
              </div>
            </div>
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <CheckCircle2 size={17} />
              </div>
              <div>
                <h3>Kanban &amp; List Views</h3>
                <span>Move tasks seamlessly from To Do to Completed with deadline tracking.</span>
              </div>
            </div>
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <TrendingUp size={17} />
              </div>
              <div>
                <h3>Ready for Phase 2 Growth</h3>
                <span>Unified schema prepared for DSA logs, project trackers, and analytics charts.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-showcase-footer">
          <span>DevTrack · Phase 1 Workspace</span>
          <span>Secure bcrypt + JWT</span>
        </div>
      </aside>

      <main className="auth-form-pane">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <BrandLogo size={34} />
          </div>

          <div className="auth-card-header">
            <h2>Create your account</h2>
            <p>Set up your DevTrack workspace in under a minute.</p>
          </div>

          {serverError && (
            <div className="alert alert-error" style={{ marginBottom: 18 }} role="alert">
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{serverError}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="reg-name" className="field-label">
                Full name
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <User size={16} />
                </span>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Sharma"
                  className={`input input--pl ${fieldErrors.name ? 'input--error' : ''}`}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                  }}
                />
              </div>
              {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            </div>

            <div className="field">
              <label htmlFor="reg-email" className="field-label">
                Email address
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <Mail size={16} />
                </span>
                <input
                  id="reg-email"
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
              <label htmlFor="reg-password" className="field-label">
                Password
                <span className="field-hint">Min 8 characters</span>
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <Lock size={16} />
                </span>
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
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
              {password && (
                <div className="password-strength">
                  <div className="strength-bars">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`strength-bar ${step <= strength.score ? `active-${strength.tone}` : ''}`}
                      />
                    ))}
                  </div>
                  <span className="strength-label">Password strength: {strength.label}</span>
                </div>
              )}
              {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
            </div>

            <div className="field">
              <label htmlFor="reg-confirm" className="field-label">
                Confirm password
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <Lock size={16} />
                </span>
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  className={`input input--pl ${fieldErrors.confirmPassword ? 'input--error' : ''}`}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                    }
                  }}
                />
              </div>
              {fieldErrors.confirmPassword && (
                <span className="field-error">{fieldErrors.confirmPassword}</span>
              )}
            </div>

            <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  Creating account…
                </>
              ) : (
                'Create DevTrack account'
              )}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
