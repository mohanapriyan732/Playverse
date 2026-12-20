import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { AnimeRecord, AnimeStatus } from '@playverse/shared';
import { SEASON_LABELS } from '@playverse/shared';
import { api } from '../api/client';
import { EmptyState, ErrorState, PageLoading, Spinner } from '../components/Feedback';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { Button, btnPrimary, btnSecondary } from '../components/ui';
import { useMediaQuery } from '../lib/useMediaQuery';
import { useSeasonal } from '../season/SeasonalProvider';
import { ANIME_STATUS_META, ANIME_SYSTEMS, systemForAnime } from '../universe/animeGalaxy';

const AnimeGalaxyScene = lazy(() => import('../universe/AnimeGalaxyScene'));

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function CornerBrackets() {
  return (
    <>
      <span className="absolute left-2 top-2 h-5 w-5 border-l-2 border-t-2 border-electric-cyan/50" aria-hidden="true" />
      <span className="absolute right-2 top-2 h-5 w-5 border-r-2 border-t-2 border-electric-cyan/50" aria-hidden="true" />
      <span className="absolute bottom-2 left-2 h-5 w-5 border-b-2 border-l-2 border-electric-cyan/50" aria-hidden="true" />
      <span className="absolute bottom-2 right-2 h-5 w-5 border-b-2 border-r-2 border-electric-cyan/50" aria-hidden="true" />
    </>
  );
}

function AnimeStatusPill({ status }: { status: AnimeStatus }) {
  const meta = ANIME_STATUS_META[status];
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-label text-label-sm"
      style={{ borderColor: `${meta.color}66`, color: meta.color }}
    >
      <span aria-hidden="true">{meta.glyph}</span>
      {meta.label}
    </span>
  );
}

function AnimeInfoPanel({
  item,
  overview,
  onClose,
  onReturn,
}: {
  item: AnimeRecord | null;
  overview: boolean;
  onClose: () => void;
  onReturn: () => void;
}) {
  return (
    <div className="vice-bloom-cyan flex flex-col gap-gutter-sm rounded-xl border border-electric-cyan/30 bg-surface-container/90 p-gutter-md backdrop-blur-md">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-label text-label-sm tracking-[0.2em] text-electric-cyan">
          <span className="hud-blink h-1.5 w-1.5 rounded-full bg-electric-cyan" aria-hidden="true" />
          {item ? 'TARGET LOCK' : 'ORBIT SCAN'}
        </span>
        {item && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Clear selected world"
            className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant transition-colors hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        )}
      </div>

      {item ? (
        <>
          <div className="flex gap-2">
            <ImageWithFallback
              src={item.coverUrl ?? item.bannerUrl}
              alt={item.title}
              className="h-20 w-14 shrink-0 rounded object-cover"
              fallbackIcon="auto_stories"
            />
            <div className="flex min-w-0 flex-col items-start gap-1">
              <p className="font-display text-title-md text-on-surface">{item.title}</p>
              <AnimeStatusPill status={item.status} />
              <p className="truncate font-body text-label-sm text-on-surface-variant">
                {item.genres.slice(0, 2).join(' · ') || 'No genres recorded'}
              </p>
              <p className="truncate font-label text-label-sm text-electric-cyan/80">
                {systemForAnime(item).label}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded border border-outline-variant bg-surface-container-low p-2">
              <p className="font-label text-label-sm text-on-surface-variant">Progress</p>
              <p className="font-display text-title-md text-on-surface">
                {item.episodesWatched}
                {item.episodesTotal ? `/${item.episodesTotal}` : ''} eps
              </p>
            </div>
            <div className="rounded border border-outline-variant bg-surface-container-low p-2">
              <p className="font-label text-label-sm text-on-surface-variant">Rating</p>
              <p className="font-display text-title-md text-on-surface">
                {item.rating !== null ? `${item.rating}/10` : '—'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link to={`/anime/${item.id}`} className={`${btnPrimary} flex-1`}>
              Open details
            </Link>
            {!overview && (
              <Button
                variant="secondary"
                onClick={onReturn}
                aria-label="Return camera to the galaxy overview"
              >
                Galaxy
              </Button>
            )}
          </div>
        </>
      ) : (
        <p className="font-body text-body-md text-on-surface-variant">
          Select a planet to lock a target. Drag to orbit, scroll to zoom, and use the list view for
          keyboard browsing.
        </p>
      )}
    </div>
  );
}

function AnimeSystemGuide({ anime }: { anime: AnimeRecord[] }) {
  return (
    <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-headline text-title-lg text-on-surface">Genre Solar Systems</h2>
        <span className="font-label text-label-sm uppercase tracking-widest text-electric-cyan">
          by genre
        </span>
      </div>
      {ANIME_SYSTEMS.map((system) => {
        const count = anime.filter((item) => systemForAnime(item).label === system.label).length;
        return (
          <div key={system.label} className="flex items-start gap-gutter-sm">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-electric-cyan/40 text-electric-cyan">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {system.icon}
              </span>
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-label text-label-md text-on-surface">{system.label}</p>
                <span className="font-label text-label-sm tabular-nums text-on-surface-variant">
                  {count}
                </span>
              </div>
              <p className="font-body text-label-sm text-on-surface-variant">{system.role}</p>
            </div>
          </div>
        );
      })}
    </section>
  );
}

function AnimeLegend() {
  return (
    <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-headline text-title-lg text-on-surface">Legend</h2>
        <span className="font-label text-label-sm uppercase tracking-widest text-on-surface-variant">
          shape + colour
        </span>
      </div>
      <ul className="flex flex-col gap-gutter-sm">
        {(Object.keys(ANIME_STATUS_META) as AnimeStatus[]).map((status) => {
          const meta = ANIME_STATUS_META[status];
          return (
            <li key={status} className="flex items-start gap-gutter-sm">
              <span
                className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-label text-label-sm"
                style={{ borderColor: meta.color, color: meta.color, boxShadow: `0 0 10px ${meta.color}44` }}
                aria-hidden="true"
              >
                {meta.glyph}
              </span>
              <span className="flex flex-col">
                <span className="font-label text-label-md text-on-surface">{meta.label}</span>
                <span className="font-body text-label-sm text-on-surface-variant">{meta.meaning}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-outline-variant pt-gutter-sm font-body text-label-sm text-on-surface-variant">
        Diamond beacon ◆ marks a world flagged for review. Orbit colour follows each world&apos;s
        genre palette.
      </p>
    </section>
  );
}

function AnimeCollectionSignal({ anime }: { anime: AnimeRecord[] }) {
  const total = anime.length || 1;
  return (
    <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
      <h2 className="font-headline text-title-lg text-on-surface">Collection Signal</h2>
      {(Object.keys(ANIME_STATUS_META) as AnimeStatus[]).map((status) => {
        const meta = ANIME_STATUS_META[status];
        const value = anime.filter((item) => item.status === status).length;
        return (
          <div key={status} className="flex flex-col gap-1">
            <div className="flex items-center justify-between font-label text-label-sm">
              <span className="text-on-surface-variant">{meta.label}</span>
              <span className="tabular-nums text-on-surface">{value}</span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-surface-container-highest">
              <div
                className="h-full rounded-full transition-all duration-orbital-drift"
                style={{ width: `${(value / total) * 100}%`, backgroundColor: meta.color }}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}

function AnimeListCard({ item }: { item: AnimeRecord }) {
  const initials = item.title
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();

  return (
    <Link
      to={`/anime/${item.id}`}
      className="group flex items-center gap-gutter-sm overflow-hidden rounded-lg border border-outline-variant bg-surface-container p-2 transition-colors hover:border-vice-pink"
    >
      <ImageWithFallback
        src={item.coverUrl ?? item.bannerUrl}
        alt={item.title}
        className="h-20 w-14 shrink-0 rounded object-cover"
        fallbackIcon="auto_stories"
        fallbackText={initials}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="line-clamp-2 font-title text-title-md text-on-surface">{item.title}</span>
        <span className="truncate font-body text-label-sm text-on-surface-variant">
          {item.episodesWatched}
          {item.episodesTotal ? `/${item.episodesTotal}` : ''} eps · {item.genres[0] ?? 'Anime'}
        </span>
        <span className="font-label text-label-sm text-vice-pink">
          {ANIME_STATUS_META[item.status].label}
        </span>
      </span>
    </Link>
  );
}

export function AnimeUniverse() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [overview, setOverview] = useState(true);
  const [view, setView] = useState<'3d' | 'list'>('3d');
  const [supports3d] = useState(() => webglAvailable());
  const isMobile = useMediaQuery('(max-width: 767px)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { season, settings } = useSeasonal();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['anime-universe'],
    queryFn: () => api.get<{ anime: AnimeRecord[] }>('/anime?sort=title'),
  });

  useEffect(() => {
    if (!supports3d || isMobile) setView('list');
  }, [supports3d, isMobile]);

  const anime = data?.anime ?? [];
  const selected = anime.find((item) => item.id === selectedId) ?? null;

  const select = (id: string) => {
    if (!id) {
      setSelectedId(null);
      setOverview(true);
      return;
    }
    setSelectedId(id);
    setOverview(false);
  };

  const closePanel = () => {
    setSelectedId(null);
    setOverview(true);
  };

  if (isLoading) return <PageLoading rows={2} />;
  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Could not load the anime universe.'}
        onRetry={() => void refetch()}
      />
    );
  }
  if (anime.length === 0) {
    return (
      <EmptyState
        icon="auto_stories"
        title="No anime worlds yet"
        message="Add anime to your collection and they will appear here as worlds in your anime galaxy."
        action={<Link to="/anime" className={btnSecondary}>Open Anime collection</Link>}
      />
    );
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <p className="font-label text-label-md text-on-surface-variant">
          {anime.length} anime worlds · {ANIME_SYSTEMS.length} genre solar systems · one orbit per title
        </p>
        {supports3d && (
          <div
            className="flex items-center gap-1 rounded-full border border-outline-variant p-1"
            role="group"
            aria-label="Anime universe view mode"
          >
            <button
              type="button"
              aria-pressed={view === '3d'}
              onClick={() => setView('3d')}
              className={`rounded-full px-gutter-md py-1 font-label text-label-md transition-colors ${view === '3d' ? 'bg-vice-pink text-on-vice-pink' : 'text-on-surface-variant hover:text-on-surface'}`}
            >
              3D Galaxy
            </button>
            <button
              type="button"
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
              className={`rounded-full px-gutter-md py-1 font-label text-label-md transition-colors ${view === 'list' ? 'bg-vice-pink text-on-vice-pink' : 'text-on-surface-variant hover:text-on-surface'}`}
            >
              List view
            </button>
          </div>
        )}
      </div>

      <section className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12" aria-label="Anime galaxy view">
        <div className="flex flex-col gap-gutter-md lg:col-span-8">
          <p className="sr-only">
            Interactive 3D anime galaxy. Each anime is a planet in one of five genre-based solar systems. Use the
            list view for a keyboard-accessible collection.
          </p>

          {view === '3d' && supports3d ? (
            <div className="relative h-[480px] overflow-hidden rounded-xl border border-vice-pink/30 bg-midnight sm:h-[580px] lg:h-[660px]">
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center">
                    <Spinner label="Assembling the anime universe…" />
                  </div>
                }
              >
                <AnimeGalaxyScene
                  anime={anime}
                  selectedId={selectedId}
                  onSelect={select}
                  reducedMotion={reducedMotion}
                  lowPower={isMobile}
                  overview={overview}
                  season={settings.effectsEnabled ? season : null}
                  seasonIntensity={settings.intensity}
                />
              </Suspense>

              <div className="pointer-events-none absolute inset-0 z-[1]">
                <div className="hud-grid absolute inset-0 opacity-40" />
                <div className="hud-scan" />
                <CornerBrackets />

                <div className="absolute left-4 top-4 flex items-center gap-2">
                  <span className="hud-blink h-1.5 w-1.5 rounded-full bg-electric-cyan" aria-hidden="true" />
                  <span className="font-label text-label-sm tracking-[0.2em] text-electric-cyan/90">
                    ANIME UNIVERSE
                  </span>
                  <span className="font-label text-label-sm text-on-surface-variant/70">
                    · {anime.length} WORLDS
                  </span>
                </div>

                <div className="absolute right-4 top-4 font-label text-label-sm tracking-[0.2em] text-on-surface-variant/70">
                  {overview ? 'OVERVIEW' : 'FOCUS LOCK'}
                  {settings.effectsEnabled ? ` · ${SEASON_LABELS[season].toUpperCase()}` : ''}
                </div>

                <div className="absolute bottom-3 left-4 font-label text-label-sm text-on-surface-variant/70">
                  DRAG TO ORBIT · SCROLL TO ZOOM · SELECT A WORLD
                </div>
                {reducedMotion && (
                  <div className="absolute bottom-3 right-4 font-label text-label-sm text-on-surface-variant/70">
                    REDUCED MOTION
                  </div>
                )}
              </div>

              <div className="absolute right-3 top-12 z-10 hidden w-72 md:block">
                <AnimeInfoPanel
                  item={selected}
                  overview={overview}
                  onClose={closePanel}
                  onReturn={() => setOverview(true)}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {!supports3d && (
                <p className="rounded-md border border-outline-variant bg-surface-container p-gutter-sm font-body text-body-md text-on-surface-variant">
                  3D is unavailable in this browser, so your collection is shown as a list.
                </p>
              )}
              <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
                {anime.map((item) => (
                  <AnimeListCard key={item.id} item={item} />
                ))}
              </div>
            </div>
          )}

          <div className="md:hidden">
            <AnimeInfoPanel
              item={selected}
              overview={overview}
              onClose={closePanel}
              onReturn={() => setOverview(true)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-lg border border-outline-variant bg-surface-container/60 px-gutter-md py-gutter-sm">
            <p className="font-body text-label-sm text-on-surface-variant">
              {selected
                ? `Selected: ${selected.title} · ${selected.episodesWatched}${selected.episodesTotal ? `/${selected.episodesTotal}` : ''} episodes`
                : 'No world selected. Click a planet to inspect it.'}
            </p>
            {selected && (
              <button
                type="button"
                onClick={closePanel}
                className="font-label text-label-sm text-vice-pink hover:underline"
              >
                Clear selection
              </button>
            )}
          </div>
        </div>

        <aside className="flex flex-col gap-gutter-md lg:col-span-4">
          <AnimeSystemGuide anime={anime} />
          <AnimeLegend />
          <AnimeCollectionSignal anime={anime} />
        </aside>
      </section>
    </div>
  );
}
