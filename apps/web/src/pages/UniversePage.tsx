import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { GameStatus, PersonalGame } from '@playverse/shared';
import { SEASON_LABELS } from '@playverse/shared';
import { api } from '../api/client';
import { EmptyState, ErrorState, PageLoading, Spinner } from '../components/Feedback';
import { GameCard } from '../components/GameCard';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PageHeader } from '../components/PageHeader';
import { AnimeUniverse } from './AnimeUniverse';
import { StatusBadge } from '../components/StatusBadge';
import { Button, btnPrimary, btnSecondary } from '../components/ui';
import { ORBITAL_SYSTEMS, STATUS_META, systemForGame } from '../universe/galaxy';
import { formatHours } from '../lib/format';
import { useMediaQuery } from '../lib/useMediaQuery';
import { useSeasonal } from '../season/SeasonalProvider';

const GalaxyScene = lazy(() => import('../universe/GalaxyScene'));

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

function HudInfoPanel({
  game,
  overview,
  onClose,
  onReturn,
}: {
  game: PersonalGame | null;
  overview: boolean;
  onClose: () => void;
  onReturn: () => void;
}) {
  return (
    <div className="vice-bloom-cyan flex flex-col gap-gutter-sm rounded-xl border border-electric-cyan/30 bg-surface-container/90 p-gutter-md backdrop-blur-md">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-label text-label-sm tracking-[0.2em] text-electric-cyan">
          <span className="hud-blink h-1.5 w-1.5 rounded-full bg-electric-cyan" aria-hidden="true" />
          {game ? 'TARGET LOCK' : 'ORBIT SCAN'}
        </span>
        {game && (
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

      {game ? (
        <>
          <div className="flex gap-2">
            <ImageWithFallback
              src={game.coverUrl ?? game.heroUrl}
              alt={game.title}
              className="h-20 w-14 shrink-0 rounded object-cover"
            />
            <div className="flex min-w-0 flex-col items-start gap-1">
              <p className="font-display text-title-md text-on-surface">{game.title}</p>
              <StatusBadge status={game.status} short />
              <p className="truncate font-body text-label-sm text-on-surface-variant">
                {game.genres.slice(0, 2).join(' · ') || 'No genres recorded'}
              </p>
              <p className="truncate font-label text-label-sm text-electric-cyan/80">
                {systemForGame(game).label}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded border border-outline-variant bg-surface-container-low p-2">
              <p className="font-label text-label-sm text-on-surface-variant">Playtime</p>
              <p className="font-display text-title-md text-on-surface">
                {game.playtimeHours !== null ? `${game.playtimeHours} h` : '—'}
              </p>
            </div>
            <div className="rounded border border-outline-variant bg-surface-container-low p-2">
              <p className="font-label text-label-sm text-on-surface-variant">Rating</p>
              <p className="font-display text-title-md text-on-surface">
                {game.rating !== null ? `${game.rating}/10` : '—'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link to={`/vault/${game.id}`} className={`${btnPrimary} flex-1`}>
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

function Legend() {
  return (
    <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-headline text-title-lg text-on-surface">Legend</h2>
        <span className="font-label text-label-sm uppercase tracking-widest text-on-surface-variant">
          shape + colour
        </span>
      </div>
      <ul className="flex flex-col gap-gutter-sm">
        {(Object.keys(STATUS_META) as GameStatus[]).map((status) => {
          const meta = STATUS_META[status];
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
    </section>
  );
}

function SystemGuide({ games }: { games: PersonalGame[] }) {
  return (
    <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-headline text-title-lg text-on-surface">Orbital Systems</h2>
        <span className="font-label text-label-sm uppercase tracking-widest text-electric-cyan">
          by genre
        </span>
      </div>
      {ORBITAL_SYSTEMS.map((system) => {
        const count = games.filter((game) => systemForGame(game).label === system.label).length;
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

function CollectionSignal({ games }: { games: PersonalGame[] }) {
  const total = games.length || 1;
  return (
    <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
      <h2 className="font-headline text-title-lg text-on-surface">Collection Signal</h2>
      {(Object.keys(STATUS_META) as GameStatus[]).map((status) => {
        const meta = STATUS_META[status];
        const value = games.filter((game) => game.status === status).length;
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

export function UniversePage() {
  const [mode, setMode] = useState<'game' | 'anime'>('game');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [overview, setOverview] = useState(true);
  const [view, setView] = useState<'3d' | 'list'>('3d');
  const [supports3d] = useState(() => webglAvailable());
  const isMobile = useMediaQuery('(max-width: 767px)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { season, settings } = useSeasonal();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['games', 'universe'],
    queryFn: () => api.get<{ games: PersonalGame[] }>('/games?sort=title'),
  });

  useEffect(() => {
    if (!supports3d || isMobile) setView('list');
  }, [supports3d, isMobile]);

  const games = data?.games ?? [];
  const selected = games.find((game) => game.id === selectedId) ?? null;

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

  return (
    <>
      <PageHeader
        eyebrow="Signature experience"
        title="My Universe"
        description="Enter a cinematic galaxy built from your own collection. Every world is a planet; its halo, rings and orbit tell its story."
        actions={
          mode === 'game' && supports3d ? (
            <div
              className="flex items-center gap-1 rounded-full border border-outline-variant p-1"
              role="group"
              aria-label="Universe view mode"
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
          ) : undefined
        }
      />

      <div className="flex items-center gap-1 self-start rounded-full border border-outline-variant p-1" role="group" aria-label="Universe type">
        <button
          type="button"
          aria-pressed={mode === 'game'}
          onClick={() => setMode('game')}
          className={`rounded-full px-gutter-lg py-1 font-label text-label-md transition-colors ${mode === 'game' ? 'bg-vice-pink text-on-vice-pink' : 'text-on-surface-variant hover:text-on-surface'}`}
        >
          Game Universe
        </button>
        <button
          type="button"
          aria-pressed={mode === 'anime'}
          onClick={() => setMode('anime')}
          className={`rounded-full px-gutter-lg py-1 font-label text-label-md transition-colors ${mode === 'anime' ? 'bg-vice-pink text-on-vice-pink' : 'text-on-surface-variant hover:text-on-surface'}`}
        >
          Anime Universe
        </button>
      </div>

      {mode === 'game' && isLoading && <PageLoading rows={2} />}
      {mode === 'game' && isError && (
        <ErrorState
          message={error instanceof Error ? error.message : 'Could not load your universe.'}
          onRetry={() => void refetch()}
        />
      )}

      {mode === 'game' && !isLoading && !isError && games.length === 0 && (
        <EmptyState
          icon="planet"
          title="No planets charted"
          message="Add games to your vault and they will appear here as worlds in your galaxy."
          action={
            <Link to="/vault?add=1" className={btnSecondary}>
              Add a game
            </Link>
          }
        />
      )}

      {mode === 'game' && games.length > 0 && (
        <section className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12" aria-label="Galaxy view">
          <div className="flex flex-col gap-gutter-md lg:col-span-8">
            <p className="sr-only">
              Interactive 3D galaxy. Each game is a planet in one of five genre-based orbital systems. Use the
              list view for a keyboard-accessible collection.
            </p>

            {view === '3d' && supports3d ? (
              <div className="relative h-[480px] overflow-hidden rounded-xl border border-vice-pink/30 bg-midnight sm:h-[580px] lg:h-[660px]">
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center">
                      <Spinner label="Assembling your galaxy…" />
                    </div>
                  }
                >
                  <GalaxyScene
                    games={games}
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
                      UNIVERSE MAP
                    </span>
                    <span className="font-label text-label-sm text-on-surface-variant/70">
                      · {games.length} WORLDS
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
                  <HudInfoPanel game={selected} overview={overview} onClose={closePanel} onReturn={() => setOverview(true)} />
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
                  {games.map((game) => (
                    <GameCard key={game.id} game={game} variant="compact" />
                  ))}
                </div>
              </div>
            )}

            <div className="md:hidden">
              <HudInfoPanel game={selected} overview={overview} onClose={closePanel} onReturn={() => setOverview(true)} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-lg border border-outline-variant bg-surface-container/60 px-gutter-md py-gutter-sm">
              <p className="font-body text-label-sm text-on-surface-variant">
                {selected
                  ? `Selected: ${selected.title} · ${formatHours(selected.playtimeHours)}`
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
            <SystemGuide games={games} />
            <Legend />
            <CollectionSignal games={games} />
          </aside>
        </section>
      )}

      {mode === 'anime' && <AnimeUniverse />}
    </>
  );
}
