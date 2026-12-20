import type { ReactNode } from 'react';

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-gutter-md">
      <div className="flex flex-col gap-1">
        {eyebrow && (
          <span className="font-label text-label-md uppercase tracking-widest text-electric-cyan">
            {eyebrow}
          </span>
        )}
        <h1 className="font-display text-headline-lg-mobile text-on-surface lg:text-headline-lg">{title}</h1>
        {description && (
          <p className="max-w-2xl font-body text-body-md text-on-surface-variant">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-gutter-sm">{actions}</div>}
    </header>
  );
}
