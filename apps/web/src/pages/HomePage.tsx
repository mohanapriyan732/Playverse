import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { AnimeRecord, DashboardData, PersonalGame } from '@playverse/shared';
import { ANIME_STATUS_LABELS } from '@playverse/shared';
import { api } from '../api/client';
import { ConfirmCompletionDialog } from '../components/ConfirmCompletionDialog';
import { EmptyState, ErrorState, PageLoading } from '../components/Feedback';
import { GameCard } from '../components/GameCard';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { StatCard } from '../components/StatCard';
import { formatDate } from '../lib/format';
import { useMediaQuery } from '../lib/useMediaQuery';
import { useSeasonal } from '../season/SeasonalProvider';
import { SeasonalParticles } from '../season/SeasonalParticles';
import { btnPrimary, btnSecondary } from '../components/ui';

const HeroCityScene = lazy(() => import('../components/HeroCityScene'));

export function HomePage() {
  const [confirmGame, setConfirmGame] = useState<PersonalGame | null>(null);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isMobile = useMediaQuery('(max-width: 767px)');
  const { season, settings } = useSeasonal();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<DashboardData>('/dashboard'),
  });

  if (isLoading) return <PageLoading rows={3} />;
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Could not load your dashboard.'}
        onRetry={() => void refetch()}
      />
    );
  }

  const playing = data.currentlyPlaying[0] ?? null;
  const { stats } = data;
  const next = data.nextAdventure;
  const confirmedWorlds = stats.completed + data.animeStats.completed;
  const inProgress = stats.playing + data.animeStats.watching;
  const mixedRecent = [
    ...data.recentlyPlayed.map((game) => ({ kind: 'game' as const, at: game.updatedAt, game, anime: null })),
    ...data.animeHighlights.map((item) => ({ kind: 'anime' as const, at: item.updatedAt, game: null, anime: item })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 4);

  return (
    <>
      <section className="grid grid-cols-1 items-stretch gap-gutter-lg lg:grid-cols-12" aria-label="Overview">
        <div className="vice-bloom-pink relative flex min-h-[380px] flex-col justify-end overflow-hidden rounded-xl border border-vice-pink/60 bg-surface-container p-gutter-lg lg:col-span-8 lg:p-gutter-xl">
          <div className="absolute inset-0 bg-gradient-to-br from-violet/25 via-surface to-vice-pink/20" />

          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <Suspense fallback={null}>
              <HeroCityScene reducedMotion={reducedMotion} lowPower={isMobile} />
            </Suspense>
          </div>

          <div className="vice-lightning-layer pointer-events-none absolute inset-0 bg-vice-pink" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-surface via-surface/40 to-transparent lg:via-surface/25" />

          {settings.effectsEnabled && (
            <div className="pointer-events-none absolute inset-0 z-[2] overflow-hidden" aria-hidden="true">
              <SeasonalParticles
                season={season}
                intensity={settings.intensity}
                reducedMotion={reducedMotion}
                contained
                density={0.35}
              />
            </div>
          )}

          <div className="relative z-10 flex max-w-2xl flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="rounded-full border border-vice-pink bg-primary-container px-gutter-md py-gutter-xs font-label text-label-md text-on-primary-container">
                YOUR MULTIVERSE · {confirmedWorlds} CONFIRMED
              </span>
              <span className="rounded-full border border-vice-pink/40 bg-surface-container-high/90 px-gutter-md py-gutter-xs font-label text-label-md tabular-nums text-on-surface-variant">
                GAMES {stats.completed} · ANIME {data.animeStats.completed} COMPLETED
              </span>
              {playing && (
                <span className="rounded-full border border-electric-cyan/50 bg-surface-container-high/90 px-gutter-md py-gutter-xs font-label text-label-md text-electric-cyan">
                  NOW PLAYING · {playing.title.toUpperCase()}
                </span>
              )}
            </div>

            <h1 className="font-display text-display-lg-mobile text-balance text-on-surface lg:text-display-lg">
              YOUR GAMES. YOUR UNIVERSE.
            </h1>
            <p className="font-body text-body-lg text-pretty text-on-surface-variant">
              {confirmedWorlds} confirmed worlds across your multiverse: {stats.completed}{' '}
              completed games and {data.animeStats.completed} completed anime
              {inProgress > 0 ? `, ${inProgress} in progress` : ''}.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <Link to="/universe" className={btnPrimary}>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  orbit
                </span>
                Enter 3D Galaxy
              </Link>
              <Link to="/vault" className={btnSecondary}>
                Open Game Vault
              </Link>
            </div>
          </div>
        </div>

        <aside className="vice-bloom-pink flex flex-col justify-between gap-gutter-md rounded-xl border border-vice-pink/40 bg-surface-container p-gutter-lg lg:col-span-4">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-on-surface">Universe Telemetry</h2>
            <span className="vice-neon-flicker rounded-full border border-vice-pink bg-primary-container px-gutter-sm py-gutter-xs font-label text-label-md text-on-primary-container">
              YOUR DATA
            </span>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            <StatCard label="Games Completed" value={stats.completed} icon="sports_esports" />
            <StatCard
              label="Anime Completed"
              value={data.animeStats.completed}
              icon="auto_stories"
              accent="text-vice-pink"
            />
            <StatCard
              label="Confirmed Worlds"
              value={confirmedWorlds}
              icon="star"
              accent="text-electric-cyan"
            />
            <StatCard
              label="In Progress"
              value={inProgress}
              icon="live_tv"
              accent="text-sunset-coral"
            />
          </div>

          <div className="rounded-lg border border-vice-pink/30 bg-surface-container-low p-gutter-md">
            <p className="font-label text-label-sm uppercase tracking-widest text-on-surface-variant">
              Your entertainment journey
            </p>
            <div className="mt-2 grid grid-cols-2 gap-gutter-md">
              <div>
                <p className="flex items-center gap-1 font-label text-label-md text-on-surface-variant">
                  Anime
                  <span className="rounded-full bg-surface-container-highest px-1.5 py-0.5 font-label text-[10px] uppercase tracking-wide text-on-surface-variant/80">
                    {data.journey.animeHoursSource === 'logged' ? 'logged' : 'estimated'}
                  </span>
                </p>
                <p className="font-display text-headline-md text-vice-pink">
                  ~{data.journey.animeHours.toLocaleString()} h
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1 font-label text-label-md text-on-surface-variant">
                  Games
                  <span className="rounded-full bg-surface-container-highest px-1.5 py-0.5 font-label text-[10px] uppercase tracking-wide text-on-surface-variant/80">
                    {data.journey.gameHoursEstimated ? 'estimated' : 'logged'}
                  </span>
                </p>
                <p className="font-display text-headline-md text-electric-cyan">
                  ~{data.journey.gameHours.toLocaleString()} h
                </p>
              </div>
            </div>
            <p className="mt-2 flex flex-col gap-1 font-body text-label-sm text-on-surface-variant/80">
              <span>
                {data.journey.gameHoursEstimated
                  ? 'Game hours are an estimate, not measured playtime.'
                  : 'Game hours are your logged playtime.'}{' '}
                Your vault records {data.journey.gameHoursInVault} h of tracked game playtime.
              </span>
              <span>
                Anime episodes: {data.animeStats.episodesWatched.toLocaleString()}
                {data.animeStats.episodesUnknownTitles > 0 ? '+' : ''} logged
                {data.animeStats.episodesUnknownTitles > 0
                  ? ` · ${data.animeStats.episodesUnknownTitles} titles have no known episode count`
                  : ''}
                .
              </span>
            </p>
          </div>

          <div className="flex items-center justify-between gap-gutter-md rounded-lg border border-vice-pink/35 bg-surface-container-high p-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-on-surface">Quick actions</span>
              <span className="font-body text-body-md text-on-surface-variant">
                Log a game or check the feed.
              </span>
            </div>
            <div className="flex shrink-0 flex-col items-stretch gap-2">
              <Link
                to="/vault?add=1"
                className="rounded-full bg-vice-pink px-gutter-md py-gutter-xs text-center font-label text-label-md text-on-vice-pink transition-opacity hover:opacity-90"
              >
                Add game
              </Link>
              <Link
                to="/transmission"
                className="rounded-full border border-outline-variant px-gutter-md py-gutter-xs text-center font-label text-label-md text-on-surface transition-colors hover:border-vice-pink"
              >
                News
              </Link>
            </div>
          </div>
        </aside>
      </section>

      <section className="flex flex-col gap-gutter-lg" aria-labelledby="completed-heading">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div>
            <h2 id="completed-heading" className="font-headline text-headline-md text-on-surface">
              Completed &amp; Mastered
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Confirmed completions glowing in your cosmos.
            </p>
          </div>
          <Link
            to="/vault?status=completed"
            className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-vice-pink hover:underline"
          >
            View all {stats.completed} completed
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        </div>

        {data.completedHighlights.length > 0 ? (
          <div className="grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-2 lg:grid-cols-3">
            {data.completedHighlights.map((game) => (
              <GameCard key={game.id} game={game} variant="tall" />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="star"
            title="No confirmed completions yet"
            message="Mark a finished game as completed in the vault and it will shine here."
            action={
              <Link to="/vault" className={btnSecondary}>
                Open Game Vault
              </Link>
            }
          />
        )}
      </section>

      <section className="flex flex-col gap-gutter-lg" aria-labelledby="anime-heading">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div>
            <h2 id="anime-heading" className="font-headline text-headline-md text-on-surface">
              Anime Worlds
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              {data.animeStats.completed} completed · {data.animeStats.watching} watching ·{' '}
              {data.animeStats.plan} planned
            </p>
          </div>
          <Link
            to="/anime"
            className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-vice-pink hover:underline"
          >
            Open Anime collection
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 lg:grid-cols-3">
          {data.animeHighlights.slice(0, 3).map((item) => (
            <Link
              key={item.id}
              to={`/anime/${item.id}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container transition-colors hover:border-vice-pink"
            >
              <div className="relative aspect-video overflow-hidden">
                <ImageWithFallback
                  src={item.bannerUrl ?? item.coverUrl}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-orbital-drift group-hover:scale-105"
                  fallbackIcon="auto_stories"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/40 to-transparent" />
                <span className="absolute left-2 top-2 rounded-full border border-outline-variant bg-surface/80 px-2 py-0.5 font-label text-label-sm text-on-surface backdrop-blur">
                  {ANIME_STATUS_LABELS[item.status]}
                </span>
                <h3 className="absolute inset-x-2 bottom-2 line-clamp-2 font-display text-title-md text-on-surface">
                  {item.title}
                </h3>
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2 font-label text-label-sm text-on-surface-variant">
                <span>
                  {item.episodesWatched}
                  {item.episodesTotal ? `/${item.episodesTotal}` : ''} eps
                </span>
                <span>
                  {item.externalScore !== null
                    ? `AniList ${item.externalScore}`
                    : (item.genres[0] ?? 'No score')}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {data.needsConfirmation.length > 0 && (
        <section className="flex flex-col gap-gutter-lg" aria-labelledby="confirm-heading">
          <div>
            <h2 id="confirm-heading" className="font-headline text-headline-md text-on-surface">
              Awaiting Confirmation
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Played records that need your confirmation before they shine as completed.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 lg:grid-cols-3">
            {data.needsConfirmation.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                variant="compact"
                action={
                  <button
                    type="button"
                    onClick={() => setConfirmGame(game)}
                    className="shrink-0 rounded-full bg-vice-pink px-gutter-md py-gutter-xs font-label text-label-md text-on-vice-pink transition-opacity hover:opacity-90"
                  >
                    Confirm
                  </button>
                }
              />
            ))}
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 items-stretch gap-gutter-lg lg:grid-cols-12">
        <article className="vice-bloom-pink flex flex-col justify-between gap-gutter-md rounded-xl border border-vice-pink/40 bg-surface-container p-gutter-lg lg:col-span-6">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="rounded-full border border-vice-pink/50 bg-primary-container px-gutter-md py-gutter-xs font-label text-label-md text-on-primary-container">
                {next
                  ? next.status === 'wishlist'
                    ? 'NEXT ADVENTURE · WISHLIST CANDIDATE'
                    : next.status === 'backlog'
                      ? 'NEXT ADVENTURE · FROM YOUR BACKLOG'
                      : 'NEXT ADVENTURE'
                  : 'NEXT ADVENTURE'}
              </span>
            </div>

            {next ? (
              <div className="grid grid-cols-1 items-center gap-gutter-md sm:grid-cols-12">
                <div className="h-36 overflow-hidden rounded-md border border-vice-pink/40 sm:col-span-5">
                  <ImageWithFallback
                    src={next.heroUrl ?? next.coverUrl}
                    alt={next.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs sm:col-span-7">
                  <h3 className="font-headline text-headline-md text-on-surface">{next.title}</h3>
                  <p className="line-clamp-3 font-body text-body-md text-on-surface-variant">
                    {next.description ?? 'No description cached for this title yet.'}
                  </p>
                </div>
              </div>
            ) : (
              <EmptyState
                icon="rocket_launch"
                title="Your next adventure is uncharted"
                message="Add a game to your wishlist or backlog and it will appear here."
              />
            )}
          </div>

          {next && (
            <div className="flex items-center justify-between gap-gutter-md border-t border-outline-variant pt-gutter-sm">
              <span className="font-label text-label-md text-on-surface-variant">
                {next.genres[0] ?? 'Uncategorised'} · {next.playtimeHours !== null ? `${next.playtimeHours} hrs` : 'No playtime recorded'}
              </span>
              <Link
                to={`/vault/${next.id}`}
                className="rounded-full bg-vice-pink px-gutter-md py-gutter-xs font-label text-label-md text-on-vice-pink transition-opacity hover:opacity-90"
              >
                Open details
              </Link>
            </div>
          )}
        </article>

        <article className="flex flex-col justify-between gap-gutter-md rounded-xl border border-outline-variant bg-surface-container p-gutter-lg lg:col-span-6">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-lg text-on-surface">Transmission</h2>
              <Link
                to="/transmission"
                className="font-label text-label-md text-electric-cyan hover:underline"
              >
                Open feed
              </Link>
            </div>

            {data.latestNews.length > 0 ? (
              <div className="flex flex-col gap-gutter-sm">
                {data.latestNews.map((article) => (
                  <a
                    key={article.id}
                    href={article.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="flex items-start justify-between gap-gutter-md rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md transition-colors hover:border-vice-pink"
                  >
                    <span className="flex min-w-0 flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm uppercase tracking-wide text-sunset-coral">
                        {article.mediaType === 'anime' ? 'ANIME' : 'GAMING'} · {article.source} ·{' '}
                        {formatDate(article.publishedAt)}
                      </span>
                      <span className="line-clamp-2 font-title text-title-md text-on-surface">
                        {article.title}
                      </span>
                    </span>
                    <span
                      className="material-symbols-outlined shrink-0 text-title-md text-on-surface-variant"
                      aria-hidden="true"
                    >
                      open_in_new
                    </span>
                  </a>
                ))}
              </div>
            ) : (
              <EmptyState
                icon="rss_feed"
                title="The feed is quiet"
                message="Open Transmission and refresh to pull the latest gaming news."
              />
            )}
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-2">
        <div className="flex flex-col gap-gutter-md">
          <div className="flex items-end justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-on-surface">Recently Added</h2>
            <Link to="/vault?sort=recent" className="font-label text-label-md text-vice-pink hover:underline">
              View vault
            </Link>
          </div>
          <div className="flex flex-col gap-gutter-sm">
            {data.recentlyAdded.slice(0, 4).map((game) => (
              <GameCard key={game.id} game={game} variant="compact" />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-gutter-md">
          <div className="flex items-end justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-title-lg text-on-surface">Recently in Your Orbit</h2>
              <p className="font-body text-label-sm text-on-surface-variant">Ordered by your latest updates</p>
            </div>
          </div>
          <div className="flex flex-col gap-gutter-sm">
            {mixedRecent.map((entry) =>
              entry.kind === 'game' && entry.game ? (
                <GameCard key={`game-${entry.game.id}`} game={entry.game} variant="compact" />
              ) : entry.anime ? (
                <AnimeCompactRow key={`anime-${entry.anime.id}`} item={entry.anime} />
              ) : null,
            )}
          </div>
        </div>
      </section>

      <ConfirmCompletionDialog game={confirmGame} onClose={() => setConfirmGame(null)} />
    </>
  );
}

function AnimeCompactRow({ item }: { item: AnimeRecord }) {
  return (
    <article className="flex items-center gap-gutter-sm rounded-lg border border-outline-variant bg-surface-container p-2 transition-colors hover:border-vice-pink">
      <Link to={`/anime/${item.id}`} className="flex min-w-0 flex-1 items-center gap-gutter-sm">
        <ImageWithFallback
          src={item.coverUrl ?? item.bannerUrl}
          alt={item.title}
          className="h-14 w-12 shrink-0 rounded object-cover"
          fallbackIcon="auto_stories"
        />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate font-title text-title-md text-on-surface">{item.title}</span>
          <span className="truncate font-body text-label-sm text-on-surface-variant">
            {item.episodesWatched}
            {item.episodesTotal ? `/${item.episodesTotal}` : ''} episodes ·{' '}
            {item.genres[0] ?? 'Anime'}
          </span>
          <span className="font-label text-label-sm text-vice-pink">
            {ANIME_STATUS_LABELS[item.status]}
          </span>
        </span>
      </Link>
    </article>
  );
}
