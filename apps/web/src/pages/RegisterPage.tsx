import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AuthLayout } from '../components/AuthLayout';
import { Button, TextInput, labelClass } from '../components/ui';

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setPending(true);
    setError(null);
    try {
      await register({ displayName, email, password });
      navigate('/', { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Registration failed.');
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthLayout
      title="Chart a new universe"
      subtitle="Create an account to build your collection and explore your 3D galaxy."
      footer={
        <p className="text-center font-body text-body-md text-on-surface-variant">
          Already charted?{' '}
          <Link to="/login" className="font-label text-label-md text-vice-pink hover:underline">
            Return to your universe
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-gutter-md">
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Display name</span>
          <TextInput
            required
            maxLength={60}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            placeholder="Commander"
            autoComplete="nickname"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Email</span>
          <TextInput
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Password</span>
          <TextInput
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
            autoComplete="new-password"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Confirm password</span>
          <TextInput
            type="password"
            required
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            placeholder="Repeat password"
            autoComplete="new-password"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-md border border-error/50 bg-error/10 px-gutter-md py-gutter-sm font-body text-body-md text-error">
            {error}
          </p>
        )}

        <Button type="submit" disabled={pending} className="mt-gutter-xs">
          {pending ? 'Creating…' : 'Create account'}
        </Button>
      </form>
    </AuthLayout>
  );
}
