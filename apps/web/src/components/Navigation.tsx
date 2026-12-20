import { Link, NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { Profile } from '@playverse/shared';
import { SEASON_ICONS, SEASON_LABELS } from '@playverse/shared';
import { api } from '../api/client';
import { useSeasonal } from '../season/SeasonalProvider';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/universe', label: 'My Universe', end: false },
  { to: '/vault', label: 'Game Vault', end: false },
  { to: '/anime', label: 'Anime', end: false },
  { to: '/transmission', label: 'Transmission', end: false },
];

export function Navigation({
  onOpenSearch,
  onOpenSeasons,
}: {
  onOpenSearch: () => void;
  onOpenSeasons: () => void;
}) {
  const { season } = useSeasonal();
  const { data } = useQuery({
    queryKey: ['profile'],
    queryFn: () => api.get<{ profile: Profile }>('/profile'),
  });
  const profile = data?.profile;

  const initials = (profile?.displayName ?? 'P')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 px-gutter-md pb-gutter-sm pt-gutter-md lg:px-gutter-xl">
      <div className="vice-bloom-pink mx-auto flex max-w-[1360px] items-center justify-between gap-gutter-md rounded-full border border-vice-pink/40 bg-surface-container/85 px-gutter-md py-gutter-sm backdrop-blur-md">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-gutter-sm rounded-full pr-gutter-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-vice-pink"
        >
          <span className="vice-neon-flicker vice-bloom-pink inline-flex h-8 w-8 items-center justify-center rounded-full border border-vice-pink bg-primary-container text-on-primary-container">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              planet
            </span>
          </span>
          <span className="font-display text-title-md tracking-tight text-on-surface">PLAYVERSE</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-gutter-xs xl:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-full px-gutter-md py-gutter-xs font-label text-label-md transition-colors duration-state-change ${
                  isActive
                    ? 'border border-vice-pink bg-primary-container text-on-primary-container'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onOpenSeasons}
            aria-label={`Atmosphere settings (${SEASON_LABELS[season]})`}
            title={`Atmosphere · ${SEASON_LABELS[season]}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant bg-surface-container-high text-on-surface transition-colors hover:border-vice-pink hover:text-vice-pink duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {SEASON_ICONS[season]}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Global search (Ctrl+K)"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant bg-surface-container-high text-on-surface transition-colors hover:border-vice-pink hover:text-vice-pink duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              search
            </span>
          </button>

          <span className="inline-flex items-center gap-gutter-xs rounded-full border border-outline-variant bg-surface-container-high py-1 pl-1 pr-gutter-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-vice-pink to-violet font-display text-label-md text-on-vice-pink">
              {initials}
            </span>
            <span className="hidden font-label text-label-md text-on-surface sm:inline">
              {profile?.displayName ?? 'Commander'}
            </span>
          </span>
        </div>
      </div>
    </header>
  );
}
