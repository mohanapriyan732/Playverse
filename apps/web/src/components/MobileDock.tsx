import { NavLink } from 'react-router-dom';

const items = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/universe', label: 'Universe', icon: 'planet', end: false },
  { to: '/vault', label: 'Vault', icon: 'sports_esports', end: false },
  { to: '/anime', label: 'Anime', icon: 'auto_stories', end: false },
  { to: '/transmission', label: 'News', icon: 'rss_feed', end: false },
];

export function MobileDock({ onOpenSearch }: { onOpenSearch: () => void }) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-full border border-vice-pink/40 bg-surface-container/90 px-gutter-sm py-gutter-xs backdrop-blur-md xl:hidden"
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 rounded-full px-gutter-sm py-1 transition-colors duration-state-change ${
              isActive ? 'text-vice-pink' : 'text-on-surface-variant hover:text-on-surface'
            }`
          }
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            {item.icon}
          </span>
          <span className="font-label text-label-sm">{item.label}</span>
        </NavLink>
      ))}
      <button
        type="button"
        onClick={onOpenSearch}
        className="flex flex-col items-center gap-0.5 rounded-full px-gutter-sm py-1 text-on-surface-variant transition-colors hover:text-on-surface duration-state-change"
      >
        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
          search
        </span>
        <span className="font-label text-label-sm">Search</span>
      </button>
    </nav>
  );
}
