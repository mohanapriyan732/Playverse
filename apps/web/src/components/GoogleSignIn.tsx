import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/**
 * "Continue with Google". It only becomes actionable when the API has OAuth
 * credentials configured, so it never sends people to a broken redirect.
 */
export function GoogleSignIn() {
  const [params] = useSearchParams();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const error = params.get('error');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/google/status', { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : { enabled: false }))
      .then((data: { enabled?: boolean }) => {
        if (!cancelled) setEnabled(Boolean(data.enabled));
      })
      .catch(() => {
        if (!cancelled) setEnabled(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const ready = enabled === true;

  return (
    <div className="flex flex-col gap-2">
      {ready ? (
        <a
          href="/api/auth/google"
          className="flex items-center justify-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-sm font-label text-label-lg text-on-surface transition-colors hover:border-vice-pink"
        >
          <GoogleIcon />
          Continue with Google
        </a>
      ) : (
        <button
          type="button"
          disabled
          title="Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env to enable Google sign-in"
          className="flex cursor-not-allowed items-center justify-center gap-2 rounded-full border border-outline-variant/60 bg-surface-container-low px-gutter-md py-gutter-sm font-label text-label-lg text-on-surface-variant/50"
        >
          <span className="opacity-40">
            <GoogleIcon />
          </span>
          Continue with Google
        </button>
      )}
      {enabled === false && (
        <p className="text-center font-body text-label-sm text-on-surface-variant/70">
          Google sign-in activates once OAuth credentials are configured.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-md border border-error/50 bg-error/10 px-gutter-md py-gutter-sm font-body text-body-md text-error"
        >
          {error}
        </p>
      )}
    </div>
  );
}
