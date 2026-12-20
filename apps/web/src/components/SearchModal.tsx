import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { AnimeRecord, MangaRecord, PersonalGame } from '@playverse/shared';
import { api } from '../api/client';
import { ANIME_STATUS_LABELS } from '@playverse/shared';
import { Modal } from './Modal';
import { StatusBadge } from './StatusBadge';

const destinations = [
  { label: 'Home dashboard', to: '/', icon: 'space_dashboard' },
  { label: 'My Universe (3D galaxy)', to: '/universe', icon: 'planet' },
  { label: 'Game Vault', to: '/vault', icon: 'sports_esports' },
  { label: 'Transmission (news)', to: '/transmission', icon: 'rss_feed' },
];

export function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const { data } = useQuery({
    queryKey: ['games', 'search-index'],
    queryFn: () => api.get<{ games: PersonalGame[] }>('/games?sort=title'),
    enabled: open,
  });

  const { data: animeData } = useQuery({
    queryKey: ['anime', 'search-index'],
    queryFn: () => api.get<{ anime: AnimeRecord[] }>('/anime?sort=title'),
    enabled: open,
  });

  const { data: mangaData } = useQuery({
    queryKey: ['manga', 'search-index'],
    queryFn: () => api.get<{ manga: MangaRecord[] }>('/manga?sort=title'),
    enabled: open,
  });

  const term = query.trim().toLowerCase();
  const games = useMemo(
    () =>
      (data?.games ?? [])
        .filter(
          (game) =>
            !term ||
            game.title.toLowerCase().includes(term) ||
            game.genres.some((genre) => genre.toLowerCase().includes(term)),
        )
        .slice(0, 5),
    [data, term],
  );
  const anime = useMemo(
    () =>
      (animeData?.anime ?? [])
        .filter(
          (item) =>
            !term ||
            item.title.toLowerCase().includes(term) ||
            item.genres.some((genre) => genre.toLowerCase().includes(term)),
        )
        .slice(0, 5),
    [animeData, term],
  );
  const manga = useMemo(
    () =>
      (mangaData?.manga ?? [])
        .filter(
          (item) =>
            !term ||
            item.title.toLowerCase().includes(term) ||
            (item.author ?? '').toLowerCase().includes(term),
        )
        .slice(0, 5),
    [mangaData, term],
  );
  const navMatches = destinations.filter((item) => !term || item.label.toLowerCase().includes(term));

  const go = (to: string) => {
    onClose();
    navigate(to);
  };

  const firstGame = games[0];
  const firstNav = navMatches[0];

  return (
    <Modal open={open} onClose={onClose} title="Jump to Game or Planet" size="md">
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            if (firstGame) go(`/vault/${firstGame.id}`);
            else if (firstNav) go(firstNav.to);
          }
        }}
        placeholder="Type Sekiro, Elden Ring, Where Winds Meet…"
        aria-label="Search games and pages"
        className="w-full rounded-full border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant/70 transition-colors focus:border-electric-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan duration-state-change"
      />

      <div className="mt-gutter-md flex max-h-80 flex-col gap-gutter-xs overflow-y-auto scrollbar-neon">
        {games.length > 0 && <p className="px-1 font-label text-label-sm uppercase tracking-widest text-vice-pink">Games</p>}
        {games.map((game) => (
          <button
            key={game.id}
            type="button"
            onClick={() => go(`/vault/${game.id}`)}
            className="flex items-center justify-between gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-low p-gutter-sm text-left transition-colors hover:bg-surface-container-high"
          >
            <span className="truncate font-title text-title-md text-on-surface">{game.title}</span>
            <StatusBadge status={game.status} short />
          </button>
        ))}

        {anime.length > 0 && <p className="mt-1 px-1 font-label text-label-sm uppercase tracking-widest text-electric-cyan">Anime</p>}
        {anime.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => go(`/anime/${item.id}`)}
            className="flex items-center justify-between gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-low p-gutter-sm text-left transition-colors hover:bg-surface-container-high"
          >
            <span className="truncate font-title text-title-md text-on-surface">{item.title}</span>
            <span className="shrink-0 font-label text-label-sm text-electric-cyan">{ANIME_STATUS_LABELS[item.status]}</span>
          </button>
        ))}

        {manga.length > 0 && <p className="mt-1 px-1 font-label text-label-sm uppercase tracking-widest text-violet">Manga</p>}
        {manga.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => go(`/manga/${item.id}`)}
            className="flex items-center justify-between gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-low p-gutter-sm text-left transition-colors hover:bg-surface-container-high"
          >
            <span className="truncate font-title text-title-md text-on-surface">{item.title}</span>
            <span className="shrink-0 font-label text-label-sm text-[#C4B5FD]">Manga</span>
          </button>
        ))}

        {navMatches.map((item) => (
          <button
            key={item.to}
            type="button"
            onClick={() => go(item.to)}
            className="flex items-center gap-gutter-sm rounded-md border border-transparent p-gutter-sm text-left transition-colors hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-title-md text-electric-cyan" aria-hidden="true">
              {item.icon}
            </span>
            <span className="font-label text-label-md text-on-surface-variant">{item.label}</span>
          </button>
        ))}

        {games.length === 0 && anime.length === 0 && manga.length === 0 && navMatches.length === 0 && (
          <p className="px-gutter-sm py-gutter-md font-body text-body-md text-on-surface-variant">
            Nothing matches “{query}”. Try another title.
          </p>
        )}
      </div>
    </Modal>
  );
}
