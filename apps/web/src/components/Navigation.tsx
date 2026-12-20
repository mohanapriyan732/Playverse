import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { SEASON_ICONS, SEASON_LABELS } from '@playverse/shared';
import { useAuth } from '../auth/AuthContext';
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
  const { user, logout } = useAuth();
  const { season } = useSeasonal();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const initials = (user?.displayName ?? 'P')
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

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-gutter-xs rounded-full border border-outline-variant bg-surface-container-high py-1 pl-1 pr-gutter-sm transition-colors hover:border-vice-pink duration-state-change"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-vice-pink to-violet font-display text-label-md text-on-vice-pink">
                {initials}
              </span>
              <span className="hidden font-label text-label-md text-on-surface sm:inline">
                {user?.displayName ?? 'Player'}
              </span>
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Account menu"
                className="absolute right-0 mt-2 w-60 animate-fade-in rounded-lg border border-outline-variant bg-surface-container-high p-2 shadow-xl"
              >
                <div className="border-b border-outline-variant px-2 pb-2 pt-1">
                  <p className="font-title text-title-md text-on-surface">{user?.displayName}</p>
                  <p className="truncate font-body text-body-md text-on-surface-variant">{user?.email}</p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSeasons();
                  }}
                  className="mt-1 flex w-full items-center gap-gutter-sm rounded-md px-2 py-2 text-left font-label text-label-md text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {SEASON_ICONS[season]}
                  </span>
                  Atmosphere · {SEASON_LABELS[season]}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void logout()}
                  className="mt-1 flex w-full items-center gap-gutter-sm rounded-md px-2 py-2 text-left font-label text-label-md text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    logout
                  </span>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
