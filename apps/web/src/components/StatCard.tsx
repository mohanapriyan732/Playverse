export function StatCard({
  label,
  value,
  icon,
  accent = 'text-on-surface',
}: {
  label: string;
  value: string | number;
  icon: string;
  accent?: string;
}) {
  return (
    <div className="flex flex-col gap-gutter-xs rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md">
      <span className="flex items-center justify-between gap-2 font-label text-label-md text-on-surface-variant">
        {label}
        <span className={`material-symbols-outlined text-title-md ${accent}`} aria-hidden="true">
          {icon}
        </span>
      </span>
      <span className={`font-display text-headline-lg-mobile tabular-nums lg:text-headline-lg ${accent}`}>
        {value}
      </span>
    </div>
  );
}
