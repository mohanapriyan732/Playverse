import type { ReactNode } from 'react';
import { Button } from './ui';

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-gutter-sm font-label text-label-md text-on-surface-variant">
      <span className="material-symbols-outlined animate-spin text-title-md text-vice-pink" aria-hidden="true">
        progress_activity
      </span>
      {label}
    </span>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-surface-container-high/80 ${className}`} aria-hidden="true" />;
}

export function PageLoading({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-gutter-lg" role="status" aria-label="Loading content">
      <Skeleton className="h-10 w-1/3" />
      <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: rows }).map((_, index) => (
          <Skeleton key={index} className="h-56" />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  icon = 'travel_explore',
  title,
  message,
  action,
}: {
  icon?: string;
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-gutter-sm rounded-xl border border-dashed border-outline-variant bg-surface-container/60 px-gutter-lg py-12 text-center">
      <span className="material-symbols-outlined text-headline-lg text-vice-pink/70" aria-hidden="true">
        {icon}
      </span>
      <h3 className="font-headline text-title-lg text-on-surface">{title}</h3>
      <p className="max-w-md font-body text-body-md text-on-surface-variant">{message}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-gutter-sm rounded-xl border border-error/40 bg-error/5 px-gutter-lg py-12 text-center">
      <span className="material-symbols-outlined text-headline-lg text-error" aria-hidden="true">
        signal_disconnected
      </span>
      <h3 className="font-headline text-title-lg text-on-surface">Transmission interrupted</h3>
      <p className="max-w-md font-body text-body-md text-on-surface-variant">{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
