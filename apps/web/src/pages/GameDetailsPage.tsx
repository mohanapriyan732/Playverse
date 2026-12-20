import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateGameInput, NewsArticle, PersonalGame } from '@playverse/shared';
import { api } from '../api/client';
import { EmptyState, ErrorState, PageLoading } from '../components/Feedback';
import { GameForm } from '../components/GameForm';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/Toast';
import { Button, btnSecondary } from '../components/ui';
import { formatDate, formatHours } from '../lib/format';

function toEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname.startsWith('/embed/')) return url;
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname === 'youtu.be') {
      const id = parsed.pathname.replace('/', '');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('vimeo.com')) {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}

function RecordRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-gutter-sm border-b border-outline-variant/60 py-1.5 last:border-none">
      <span className="font-label text-label-md text-on-surface-variant">{label}</span>
      <span className="text-right font-body text-body-md text-on-surface">{value}</span>
    </div>
  );
}

export function GameDetailsPage() {
  const { gameId } = useParams();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const gameQuery = useQuery({
    queryKey: ['game', gameId],
    queryFn: () => api.get<{ game: PersonalGame }>(`/games/${gameId}`),
    enabled: Boolean(gameId),
  });

  const game = gameQuery.data?.game;

  const newsQuery = useQuery({
    queryKey: ['news', 'game', game?.title],
    queryFn: () =>
      api.get<{ articles: NewsArticle[] }>(`/news?q=${encodeURIComponent(game!.title)}&limit=6`),
    enabled: Boolean(game?.title),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['game', gameId] });
    void queryClient.invalidateQueries({ queryKey: ['games'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const updateMutation = useMutation({
    mutationFn: (values: CreateGameInput) =>
      api.patch<{ game: PersonalGame }>(`/games/${gameId}`, values),
    onSuccess: () => {
      toast('Game record updated.');
      invalidate();
      setEditing(false);
    },
    onError: (error) => toast(error instanceof Error ? error.message : 'Update failed.', 'error'),
  });

  const favoriteMutation = useMutation({
    mutationFn: () => api.patch<{ game: PersonalGame }>(`/games/${gameId}`, { favorite: !game?.favorite }),
    onSuccess: (data) => {
      toast(data.game.favorite ? 'Added to favorites.' : 'Removed from favorites.');
      invalidate();
    },
    onError: (error) => toast(error instanceof Error ? error.message : 'Update failed.', 'error'),
  });

  if (gameQuery.isLoading) return <PageLoading rows={2} />;
  if (gameQuery.isError || !game) {
    return (
      <ErrorState
        message={gameQuery.error instanceof Error ? gameQuery.error.message : 'Game not found.'}
        onRetry={() => void gameQuery.refetch()}
      />
    );
  }

  const gameNews = (newsQuery.data?.articles ?? [])
    .filter((article) => !article.relatedGameTitle || article.relatedGameTitle === game.title)
    .slice(0, 4);

  const embed = game.trailerUrl ? toEmbedUrl(game.trailerUrl) : null;
  const steamUrl = game.steamAppId ? `https://store.steampowered.com/app/${game.steamAppId}/` : null;

  return (
    <>
      <Link
        to="/vault"
        className="inline-flex w-fit items-center gap-1 font-label text-label-md text-on-surface-variant transition-colors hover:text-vice-pink"
      >
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
          arrow_back
        </span>
        Back to Game Vault
      </Link>

      <section className="relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-xl border border-vice-pink/50 bg-surface-container p-gutter-lg lg:p-gutter-xl">
        <ImageWithFallback
          src={game.heroUrl ?? game.coverUrl}
          alt={`${game.title} key art`}
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-surface via-surface/60 to-vice-pink/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/70 to-transparent" />

        <div className="relative z-10 flex flex-wrap items-end gap-gutter-lg">
          <div className="hidden w-36 shrink-0 overflow-hidden rounded-lg border border-vice-pink/40 shadow-2xl sm:block lg:w-44">
            <ImageWithFallback
              src={game.coverUrl ?? game.heroUrl}
              alt={`${game.title} cover`}
              className="aspect-[2/3] w-full object-cover"
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <StatusBadge status={game.status} />
              {game.favorite && (
                <span className="rounded-full border border-vice-pink/60 bg-surface/70 px-3 py-0.5 font-label text-label-sm text-vice-pink">
                  Favorite
                </span>
              )}
              {game.genres.map((genre) => (
                <span
                  key={genre}
                  className="rounded-full border border-outline-variant bg-surface/70 px-3 py-0.5 font-label text-label-sm text-on-surface-variant"
                >
                  {genre}
                </span>
              ))}
            </div>

            <h1 className="font-display text-headline-lg-mobile text-on-surface lg:text-display-lg">
              {game.title}
            </h1>

            <p className="font-body text-body-md text-on-surface-variant">
              {[game.developer, game.publisher].filter(Boolean).join(' · ') || 'Developer not recorded'}
              {game.releaseDate ? ` · Released ${game.releaseDate}` : ''}
            </p>

            <div className="flex flex-wrap items-center gap-gutter-sm pt-1">
              <Button variant="secondary" onClick={() => setEditing(true)}>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  edit
                </span>
                Edit record
              </Button>
              <Button
                variant="ghost"
                aria-pressed={game.favorite}
                onClick={() => favoriteMutation.mutate()}
                disabled={favoriteMutation.isPending}
              >
                <span
                  className={`material-symbols-outlined text-title-md ${game.favorite ? 'text-vice-pink' : ''}`}
                  aria-hidden="true"
                >
                  {game.favorite ? 'star' : 'star_border'}
                </span>
                {game.favorite ? 'Favorited' : 'Favorite'}
              </Button>
              {steamUrl && (
                <a
                  href={steamUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 font-label text-label-md text-electric-cyan hover:underline"
                >
                  View on Steam
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    open_in_new
                  </span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
        <div className="flex flex-col gap-gutter-lg lg:col-span-8">
          <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
            <h2 className="font-headline text-title-lg text-on-surface">About this world</h2>
            <p className="font-body text-body-lg text-on-surface-variant">
              {game.description ?? 'No description has been recorded for this game yet.'}
            </p>
          </section>

          <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
            <h2 className="font-headline text-title-lg text-on-surface">Screenshots</h2>
            {game.screenshots.length > 0 ? (
              <div className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
                {game.screenshots.map((shot, index) => (
                  <button
                    key={shot}
                    type="button"
                    onClick={() => setLightbox(shot)}
                    className="group overflow-hidden rounded-md border border-outline-variant focus-visible:outline focus-visible:outline-2 focus-visible:outline-vice-pink"
                    aria-label={`Open screenshot ${index + 1}`}
                  >
                    <ImageWithFallback
                      src={shot}
                      alt={`${game.title} screenshot ${index + 1}`}
                      className="aspect-video w-full object-cover transition-transform duration-orbital-drift group-hover:scale-105"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <p className="font-body text-body-md text-on-surface-variant">
                No screenshots cached for this title.
              </p>
            )}
          </section>

          <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
            <h2 className="font-headline text-title-lg text-on-surface">Official trailer</h2>
            {embed ? (
              <div className="aspect-video overflow-hidden rounded-md border border-outline-variant bg-black">
                <iframe
                  src={embed}
                  title={`${game.title} official trailer`}
                  className="h-full w-full"
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
            ) : game.trailerUrl ? (
              <a
                href={game.trailerUrl}
                target="_blank"
                rel="noreferrer noopener"
                className={btnSecondary}
              >
                Watch trailer
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  open_in_new
                </span>
              </a>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-md border border-dashed border-outline-variant p-gutter-md">
                <p className="font-body text-body-md text-on-surface-variant">
                  No trailer URL recorded. Add one from the edit form.
                </p>
                {steamUrl && (
                  <a
                    href={steamUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="font-label text-label-md text-electric-cyan hover:underline"
                  >
                    Trailers on Steam
                  </a>
                )}
              </div>
            )}
          </section>

          <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-lg text-on-surface">Game news</h2>
              <Link to="/transmission" className="font-label text-label-md text-electric-cyan hover:underline">
                Transmission
              </Link>
            </div>
            {newsQuery.isLoading && <p className="font-body text-body-md text-on-surface-variant">Scanning the feed…</p>}
            {newsQuery.isError && (
              <p className="font-body text-body-md text-error">Could not load news for this game.</p>
            )}
            {(gameNews).length > 0 ? (
              <div className="flex flex-col gap-gutter-sm">
                {gameNews.map((article) => (
                  <a
                    key={article.id}
                    href={article.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="flex items-start justify-between gap-gutter-md rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md transition-colors hover:border-vice-pink"
                  >
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="font-label text-label-sm uppercase tracking-wide text-sunset-coral">
                        {article.source} · {formatDate(article.publishedAt)}
                      </span>
                      <span className="line-clamp-2 font-title text-title-md text-on-surface">{article.title}</span>
                      {article.summary && (
                        <span className="line-clamp-2 font-body text-body-md text-on-surface-variant">
                          {article.summary}
                        </span>
                      )}
                    </span>
                    <span className="material-symbols-outlined shrink-0 text-title-md text-on-surface-variant" aria-hidden="true">
                      open_in_new
                    </span>
                  </a>
                ))}
              </div>
            ) : (
              !newsQuery.isLoading && (
                <p className="font-body text-body-md text-on-surface-variant">
                  No matching articles in the cached feed yet. Refresh Transmission to pull new stories.
                </p>
              )
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-gutter-md lg:col-span-4">
          <section className="flex flex-col gap-gutter-sm rounded-xl border border-vice-pink/40 bg-surface-container p-gutter-lg vice-bloom-pink">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-lg text-on-surface">Your record</h2>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="font-label text-label-md text-vice-pink hover:underline"
              >
                Edit
              </button>
            </div>

            <div className="flex flex-col">
              <RecordRow label="Status" value={game.status.replaceAll('_', ' ')} />
              <RecordRow label="Playtime" value={formatHours(game.playtimeHours)} />
              <RecordRow label="Rating" value={game.rating !== null ? `${game.rating}/10` : 'Not rated'} />
              <RecordRow label="Completed" value={game.completionDate ? formatDate(game.completionDate) : 'Not recorded'} />
              <RecordRow label="NG+" value={String(game.ngPlusCount)} />
              <RecordRow label="Difficulty" value={game.difficulty ?? 'Not recorded'} />
            </div>

            <div className="rounded-lg border border-outline-variant bg-surface-container-low p-gutter-sm">
              <p className="font-label text-label-sm uppercase tracking-wide text-on-surface-variant">Notes</p>
              <p className="mt-1 whitespace-pre-wrap font-body text-body-md text-on-surface">
                {game.notes ?? 'No personal notes yet.'}
              </p>
            </div>
          </section>

          <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
            <h2 className="font-headline text-title-lg text-on-surface">Metadata</h2>
            <div className="flex flex-col">
              <RecordRow label="Developer" value={game.developer ?? 'Unknown'} />
              <RecordRow label="Publisher" value={game.publisher ?? 'Unknown'} />
              <RecordRow label="Released" value={game.releaseDate ?? 'Unknown'} />
              <RecordRow label="Platforms" value={game.platforms.join(', ') || 'Not listed'} />
              <RecordRow
                label="Community score"
                value={
                  game.externalScore !== null
                    ? `${game.externalScore} · ${game.externalScoreSource ?? 'external'}`
                    : 'Not available'
                }
              />
              <RecordRow label="Added" value={formatDate(game.createdAt)} />
            </div>
            {game.assetSource && (
              <p className="font-body text-label-sm text-on-surface-variant/80">
                Artwork &amp; metadata: {game.assetSource}. © their respective owners.
              </p>
            )}
          </section>
        </aside>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title={`Edit ${game.title}`} size="lg">
        <GameForm
          initial={game}
          submitLabel="Save changes"
          pending={updateMutation.isPending}
          onSubmit={(values) => updateMutation.mutate(values)}
          onCancel={() => setEditing(false)}
        />
      </Modal>

      <Modal open={lightbox !== null} onClose={() => setLightbox(null)} title="Screenshot" size="lg">
        {lightbox && (
          <ImageWithFallback
            src={lightbox}
            alt={`${game.title} screenshot`}
            className="max-h-[70vh] w-full rounded-md object-contain"
          />
        )}
      </Modal>
    </>
  );
}
