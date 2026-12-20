import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Atmosphere } from './Atmosphere';

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="relative min-h-screen">
      <Atmosphere />
      <main className="relative z-10 flex min-h-screen items-center justify-center px-gutter-md py-12">
        <div className="flex w-full max-w-md flex-col gap-gutter-lg">
          <Link to="/" className="flex items-center justify-center gap-gutter-sm">
            <span className="vice-neon-flicker vice-bloom-pink inline-flex h-10 w-10 items-center justify-center rounded-full border border-vice-pink bg-primary-container text-on-primary-container">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                planet
              </span>
            </span>
            <span className="font-display text-headline-md tracking-tight text-on-surface">PLAYVERSE</span>
          </Link>

          <div className="vice-bloom-pink rounded-xl border border-vice-pink/40 bg-surface-container/95 p-gutter-lg backdrop-blur">
            <h1 className="font-display text-headline-md text-on-surface">{title}</h1>
            <p className="mt-1 font-body text-body-md text-on-surface-variant">{subtitle}</p>
            <div className="mt-gutter-lg">{children}</div>
          </div>

          {footer}
        </div>
      </main>
    </div>
  );
}
