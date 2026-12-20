import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AuthLayout } from '../components/AuthLayout';
import { GoogleSignIn } from '../components/GoogleSignIn';
import { Button, TextInput, labelClass } from '../components/ui';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await login({ email, password });
      navigate(from, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Sign in failed.');
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthLayout
      title="Return to your universe"
      subtitle="Sign in to your collection, galaxy and transmission feed."
      footer={
        <p className="text-center font-body text-body-md text-on-surface-variant">
          New here?{' '}
          <Link to="/register" className="font-label text-label-md text-vice-pink hover:underline">
            Chart a new universe
          </Link>
        </p>
      }
    >
      <div className="flex flex-col gap-gutter-sm">
        <GoogleSignIn />
        <div className="flex items-center gap-2" aria-hidden="true">
          <span className="h-px flex-1 bg-outline-variant" />
          <span className="font-label text-label-sm uppercase tracking-widest text-on-surface-variant/70">
            or
          </span>
          <span className="h-px flex-1 bg-outline-variant" />
        </div>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-gutter-md">
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Email</span>
          <TextInput
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="commander@playverse.local"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Password</span>
          <TextInput
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-md border border-error/50 bg-error/10 px-gutter-md py-gutter-sm font-body text-body-md text-error">
            {error}
          </p>
        )}

        <Button type="submit" disabled={pending} className="mt-gutter-xs">
          {pending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      {import.meta.env.DEV && (
        <p className="mt-gutter-md rounded-md border border-outline-variant bg-surface-container-low p-gutter-sm font-body text-body-md text-on-surface-variant">
          Local dev: sign in with your account email and password, or configure Google OAuth
          credentials in <span className="text-on-surface">.env</span>.
        </p>
      )}
    </AuthLayout>
  );
}
