import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Check,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useWatchlist } from '../context/WatchlistContext';
import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  getPasswordChecks,
  validateEmail,
  validateName,
  validatePassword,
} from '../lib/auth';
import { getTitleById } from '../lib/catalog';
import { firstName, safeNextPath } from '../lib/format';

type AuthMode = 'login' | 'signup';
type FieldName = 'name' | 'email' | 'password' | 'confirm';
type FieldErrors = Partial<Record<FieldName | 'form', string>>;

interface AuthPageProps {
  mode: AuthMode;
}

const VISUAL_BACKDROP = getTitleById('dune-part-two')?.backdrop ?? '';
const MINI_POSTERS = ['interstellar', 'breaking-bad', 'frieren-beyond-journeys-end']
  .map((id) => getTitleById(id))
  .filter((title): title is NonNullable<typeof title> => Boolean(title));

function FormField({
  id,
  label,
  error,
  children,
  hint,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className={`form-field${error ? ' has-error' : ''}`}>
      <label htmlFor={id} className="form-label">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="form-error" role="alert">
          <AlertCircle size={14} aria-hidden="true" />
          {error}
        </p>
      ) : (
        hint
      )}
    </div>
  );
}

export function AuthPage({ mode }: AuthPageProps) {
  const isLogin = mode === 'login';
  const { currentUser, signIn, signUp } = useAuth();
  const { add } = useWatchlist();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const next = safeNextPath(searchParams.get('next'));
  const saveId = searchParams.get('save');
  const saveTitle = getTitleById(saveId);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState<'form' | 'demo' | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  if (currentUser) {
    return <Navigate to={next} replace />;
  }

  const passwordChecks = getPasswordChecks(password);
  const busy = pending !== null;
  const otherModeHref = `${isLogin ? '/signup' : '/login'}${location.search}`;

  const focusField = (field: FieldName) => {
    const refs: Record<FieldName, RefObject<HTMLInputElement | null>> = {
      name: nameRef,
      email: emailRef,
      password: passwordRef,
      confirm: confirmRef,
    };
    window.requestAnimationFrame(() => refs[field].current?.focus());
  };

  const clearError = (field: FieldName) => {
    setErrors((previous) => {
      if (!previous[field] && !previous.form) return previous;
      const nextErrors = { ...previous };
      delete nextErrors[field];
      delete nextErrors.form;
      return nextErrors;
    });
  };

  const validateForm = (): FieldErrors => {
    const nextErrors: FieldErrors = {};
    if (!isLogin) {
      const nameError = validateName(name);
      if (nameError) nextErrors.name = nameError;
    }
    const emailError = validateEmail(email);
    if (emailError) nextErrors.email = emailError;

    if (isLogin) {
      if (!password) nextErrors.password = 'Please enter your password.';
    } else {
      const passwordError = validatePassword(password);
      if (passwordError) nextErrors.password = passwordError;
      if (!confirm) nextErrors.confirm = 'Please re-enter your password.';
      else if (confirm !== password) nextErrors.confirm = 'Those passwords don’t match. Try again.';
    }
    return nextErrors;
  };

  const focusFirstError = (fieldErrors: FieldErrors) => {
    const order: FieldName[] = ['name', 'email', 'password', 'confirm'];
    const first = order.find((field) => fieldErrors[field]);
    if (first) focusField(first);
  };

  const finishAuth = (displayName: string, userId?: string) => {
    const first = firstName(displayName || 'friend');
    if (saveTitle && saveId) {
      const added = add(saveId, userId);
      showToast({
        message: added
          ? `Welcome, ${first}. Added “${saveTitle.title}” to your watchlist.`
          : `Welcome back, ${first}. “${saveTitle.title}” is already in your watchlist.`,
        tone: 'success',
      });
    } else {
      showToast({
        message: isLogin ? `Welcome back, ${first}.` : `Welcome to Lumina, ${first}.`,
        tone: 'success',
      });
    }
    navigate(next, { replace: true });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    const nextErrors = validateForm();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(nextErrors);
      return;
    }

    setPending('form');
    try {
      const result = isLogin ? await signIn(email, password) : await signUp({ name, email, password });
      if (!result.ok) {
        setPending(null);
        if (result.field && result.field !== 'form') {
          setErrors({ [result.field]: result.error ?? 'Please check this field.' });
          focusField(result.field);
        } else {
          setErrors({ form: result.error ?? 'Something went wrong. Please try again.' });
        }
        return;
      }
      finishAuth(result.user?.name ?? name, result.user?.id);
    } catch {
      setPending(null);
      setErrors({ form: 'Something went wrong. Please try again in a moment.' });
    }
  };

  const handleDemoLogin = async () => {
    if (busy) return;
    setErrors({});
    setPending('demo');
    try {
      const result = await signIn(DEMO_EMAIL, DEMO_PASSWORD);
      if (!result.ok) {
        setPending(null);
        setErrors({ form: result.error ?? 'Demo sign-in failed. Please try again.' });
        return;
      }
      finishAuth(result.user?.name ?? 'Alex', result.user?.id);
    } catch {
      setPending(null);
      setErrors({ form: 'Something went wrong. Please try again in a moment.' });
    }
  };

  const inputA11y = (field: FieldName) => ({
    'aria-invalid': errors[field] ? (true as const) : undefined,
    'aria-describedby': errors[field] ? `auth-${field}-error` : undefined,
  });

  return (
    <div className="auth-page">
      <aside className="auth-visual" aria-hidden="true">
        <div className="auth-visual__bg" style={{ backgroundImage: `url("${VISUAL_BACKDROP}")` }} />
        <div className="auth-visual__scrim" />
        <div className="auth-visual__top">
          <Logo to="/" />
        </div>
        <div className="auth-visual__content">
          <p className="eyebrow">Stories worth staying in for</p>
          <p className="auth-visual__quote">Every great story starts with a single frame.</p>
          <p className="auth-visual__sub">
            {MINI_POSTERS.length > 0
              ? 'Films, series and anime — one quiet place to keep the ones you love.'
              : 'One quiet place to keep the stories you love.'}
          </p>
          {MINI_POSTERS.length > 0 && (
            <div className="auth-visual__posters">
              {MINI_POSTERS.map((title, index) => (
                <img
                  key={title.id}
                  src={title.poster}
                  alt=""
                  className={`auth-visual__poster auth-visual__poster--${index + 1}`}
                  draggable={false}
                />
              ))}
            </div>
          )}
        </div>
      </aside>

      <div className="auth-panel">
        <header className="auth-panel__top">
          <Logo to="/" className="auth-panel__logo" />
          <Link to="/" className="auth-back">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to discover
          </Link>
        </header>

        <div className="auth-card">
          <p className="eyebrow">{isLogin ? 'Welcome back' : 'Join Lumina'}</p>
          <h1 className="auth-title">{isLogin ? 'Step back into the light.' : 'Make yourself at home.'}</h1>
          <p className="auth-subtitle">
            {isLogin
              ? 'Sign in to pick up your watchlist right where you left it.'
              : 'Create a free account to build a watchlist and keep your next great watch in one place.'}
          </p>

          {saveTitle && (
            <div className="auth-context">
              <BookmarkPlus size={18} aria-hidden="true" />
              <p>
                {isLogin ? 'Sign in' : 'Create an account'} to add <strong>{saveTitle.title}</strong> to your watchlist.
                We’ll take you straight back.
              </p>
            </div>
          )}

          {errors.form && (
            <div className="auth-alert" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{errors.form}</span>
            </div>
          )}

          {isLogin && (
            <>
              <button type="button" className="demo-login" onClick={handleDemoLogin} disabled={busy}>
                <span className="demo-login__icon" aria-hidden="true">
                  {pending === 'demo' ? (
                    <LoaderCircle size={18} className="spin" />
                  ) : (
                    <Sparkles size={18} />
                  )}
                </span>
                <span className="demo-login__text">
                  <strong>{pending === 'demo' ? 'Opening the demo…' : 'Explore with the demo account'}</strong>
                  <span>
                    {DEMO_EMAIL} · {DEMO_PASSWORD}
                  </span>
                </span>
                <ArrowRight size={18} className="demo-login__arrow" aria-hidden="true" />
              </button>
              <div className="auth-divider">
                <span>or continue with email</span>
              </div>
            </>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate aria-label={isLogin ? 'Sign in' : 'Create an account'}>
            {!isLogin && (
              <FormField id="auth-name" label="Full name" error={errors.name}>
                <div className="form-input-wrap">
                  <UserRound size={17} className="form-input-icon" aria-hidden="true" />
                  <input
                    ref={nameRef}
                    id="auth-name"
                    name="name"
                    type="text"
                    className="form-input"
                    placeholder="Alex Mercer"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      clearError('name');
                    }}
                    autoComplete="name"
                    maxLength={60}
                    required
                    {...inputA11y('name')}
                  />
                </div>
              </FormField>
            )}

            <FormField id="auth-email" label="Email address" error={errors.email}>
              <div className="form-input-wrap">
                <Mail size={17} className="form-input-icon" aria-hidden="true" />
                <input
                  ref={emailRef}
                  id="auth-email"
                  name="email"
                  type="email"
                  className="form-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    clearError('email');
                  }}
                  autoComplete="email"
                  inputMode="email"
                  maxLength={254}
                  required
                  {...inputA11y('email')}
                />
              </div>
            </FormField>

            <FormField id="auth-password" label="Password" error={errors.password}>
              <div className="form-input-wrap">
                <LockKeyhole size={17} className="form-input-icon" aria-hidden="true" />
                <input
                  ref={passwordRef}
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input form-input--password"
                  placeholder={isLogin ? 'Enter your password' : 'At least 8 characters'}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    clearError('password');
                  }}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  maxLength={128}
                  required
                  {...inputA11y('password')}
                />
                <button
                  type="button"
                  className="form-input-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </button>
              </div>
            </FormField>

            {!isLogin && (
              <>
                <ul className="password-checks" aria-label="Password requirements">
                  <li className={passwordChecks.length ? 'is-met' : ''}>
                    <Check size={13} aria-hidden="true" />
                    At least 8 characters
                  </li>
                  <li className={passwordChecks.letter ? 'is-met' : ''}>
                    <Check size={13} aria-hidden="true" />
                    One letter
                  </li>
                  <li className={passwordChecks.number ? 'is-met' : ''}>
                    <Check size={13} aria-hidden="true" />
                    One number
                  </li>
                </ul>

                <FormField id="auth-confirm" label="Confirm password" error={errors.confirm}>
                  <div className="form-input-wrap">
                    <LockKeyhole size={17} className="form-input-icon" aria-hidden="true" />
                    <input
                      ref={confirmRef}
                      id="auth-confirm"
                      name="confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      className="form-input"
                      placeholder="Type your password again"
                      value={confirm}
                      onChange={(event) => {
                        setConfirm(event.target.value);
                        clearError('confirm');
                      }}
                      autoComplete="new-password"
                      maxLength={128}
                      required
                      {...inputA11y('confirm')}
                    />
                  </div>
                </FormField>
              </>
            )}

            <button type="submit" className="btn btn--primary btn--lg auth-submit" disabled={busy}>
              {pending === 'form' ? (
                <>
                  <LoaderCircle size={18} className="spin" aria-hidden="true" />
                  {isLogin ? 'Signing in…' : 'Creating account…'}
                </>
              ) : (
                <>
                  {isLogin ? 'Sign in' : 'Create account'}
                  <ArrowRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className="auth-switch">
            {isLogin ? 'New to Lumina?' : 'Already have an account?'}{' '}
            <Link to={otherModeHref}>{isLogin ? 'Create an account' : 'Sign in instead'}</Link>
          </p>

          <p className="auth-note">
            <LockKeyhole size={13} aria-hidden="true" />
            Demo mode — accounts and watchlists are stored only in this browser.
          </p>
        </div>
      </div>
    </div>
  );
}
