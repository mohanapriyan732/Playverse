import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AnimeRecord, CreateAnimeInput, CreateMangaInput, MangaRecord } from '@playverse/shared';
import { ANIME_STATUSES, ANIME_STATUS_LABELS, MANGA_STATUSES, MANGA_STATUS_LABELS } from '@playverse/shared';
import { api } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState, ErrorState, PageLoading } from '../components/Feedback';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { AddMediaModal } from '../components/media/AddMediaModal';
import { AnimeForm, MangaForm } from '../components/media/MediaForms';
import { Modal } from '../components/Modal';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { useToast } from '../components/Toast';
import { Button, Select, btnGhost, inputClass } from '../components/ui';

type Tab = 'anime' | 'manga';

export function AnimePage() {
  const [tab, setTab] = useState<Tab>('anime');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [editingAnime, setEditingAnime] = useState<AnimeRecord | null>(null);
  const [editingManga, setEditingManga] = useState<MangaRecord | null>(null);
  const [deleting, setDeleting] = useState<{ kind: Tab; id: string; title: string } | null>(null);
  const queryClient = useQueryClient();
  const toast = useToast();

  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (status !== 'all') params.set('status', status);
  if (favoritesOnly) params.set('favorite', 'true');
  const queryString = params.toString();

  const animeQuery = useQuery({
    queryKey: ['anime', queryString],
    queryFn: () => api.get<{ anime: AnimeRecord[] }>(`/anime?${queryString}`),
    enabled: tab === 'anime',
  });
  const mangaQuery = useQuery({
    queryKey: ['manga', queryString],
    queryFn: () => api.get<{ manga: MangaRecord[] }>(`/manga?${queryString}`),
    enabled: tab === 'manga',
  });
  const animeStatsQuery = useQuery({
    queryKey: ['anime', 'stats'],
    queryFn: () => api.get<{ anime: AnimeRecord[] }>('/anime'),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['anime'] });
    void queryClient.invalidateQueries({ queryKey: ['manga'] });
    void queryClient.invalidateQueries({ queryKey: ['anime-universe'] });
  };

  const updateAnime = useMutation({
    mutationFn: ({ id, values }: { id: string; values: CreateAnimeInput }) => api.patch(`/anime/${id}`, values),
    onSuccess: () => { toast('Anime record updated.'); invalidate(); setEditingAnime(null); },
    onError: (error) => toast(error instanceof Error ? error.message : 'Update failed.', 'error'),
  });
  const updateManga = useMutation({
    mutationFn: ({ id, values }: { id: string; values: CreateMangaInput }) => api.patch(`/manga/${id}`, values),
    onSuccess: () => { toast('Manga record updated.'); invalidate(); setEditingManga(null); },
    onError: (error) => toast(error instanceof Error ? error.message : 'Update failed.', 'error'),
  });
  const deleteMutation = useMutation({
    mutationFn: (target: { kind: Tab; id: string }) => api.delete(`/${target.kind}/${target.id}`),
    onSuccess: () => { toast('Removed from your collection.'); invalidate(); setDeleting(null); },
    onError: (error) => toast(error instanceof Error ? error.message : 'Delete failed.', 'error'),
  });

  const animeList = animeQuery.data?.anime ?? [];
  const mangaList = mangaQuery.data?.manga ?? [];
  const statsSource = animeStatsQuery.data?.anime ?? [];
  const stats = {
    total: statsSource.length,
    completed: statsSource.filter((item) => item.status === 'completed').length,
    watching: statsSource.filter((item) => item.status === 'watching').length,
    plan: statsSource.filter((item) => item.status === 'plan').length,
    favorites: statsSource.filter((item) => item.favorite).length,
    episodes: statsSource.reduce((sum, item) => sum + item.episodesWatched, 0),
  };

  const statusOptions = tab === 'anime' ? ANIME_STATUSES : MANGA_STATUSES;
  const statusLabels = (tab === 'anime' ? ANIME_STATUS_LABELS : MANGA_STATUS_LABELS) as Record<string, string>;
  const loading = tab === 'anime' ? animeQuery.isLoading : mangaQuery.isLoading;
  const failed = tab === 'anime' ? animeQuery.isError : mangaQuery.isError;
  const error = tab === 'anime' ? animeQuery.error : mangaQuery.error;

  return (
    <>
      <PageHeader
        eyebrow="Your collection"
        title="Anime & Manga"
        description="Your anime and manga histories, separate from your games. Metadata is retrieved from AniList; personal records stay yours."
        actions={<Button onClick={() => setAddOpen(true)}><span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>Add {tab}</Button>}
      />

      <section className="flex flex-col gap-gutter-md" aria-label="Anime statistics">
        <div className="grid grid-cols-2 gap-gutter-md lg:grid-cols-4">
          <StatCard label="Anime Worlds" value={stats.total} icon="auto_stories" accent="text-vice-pink" />
          <StatCard label="Completed" value={stats.completed} icon="task_alt" accent="text-warning" />
          <StatCard label="Watching" value={stats.watching} icon="live_tv" accent="text-electric-cyan" />
          <StatCard label="Episodes Logged" value={stats.episodes} icon="playlist_play" />
        </div>
      </section>

      <div className="flex items-center gap-1 rounded-full border border-outline-variant p-1" role="tablist" aria-label="Media type">
        {(['anime', 'manga'] as Tab[]).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => { setTab(value); setStatus('all'); }}
            className={`rounded-full px-gutter-lg py-1 font-label text-label-md capitalize transition-colors ${tab === value ? 'bg-vice-pink text-on-vice-pink' : 'text-on-surface-variant hover:text-on-surface'}`}
          >
            {value}
          </button>
        ))}
      </div>

      <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-container p-gutter-md" aria-label="Collection filters">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="relative min-w-[220px] flex-1">
            <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-title-md text-on-surface-variant" aria-hidden="true">search</span>
            <input
              className={`${inputClass} pl-9`}
              placeholder={`Search ${tab}…`}
              aria-label={`Search ${tab}`}
              value={q}
              onChange={(event) => setQ(event.target.value)}
            />
          </div>
          <Select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All statuses</option>
            {statusOptions.map((value) => (
              <option key={value} value={value}>{statusLabels[value]}</option>
            ))}
          </Select>
          <button
            type="button"
            aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((value) => !value)}
            className={`inline-flex items-center gap-1 rounded-full border px-gutter-md py-gutter-sm font-label text-label-md transition-colors ${favoritesOnly ? 'border-vice-pink bg-primary-container text-on-primary-container' : 'border-outline-variant text-on-surface-variant hover:border-vice-pink hover:text-vice-pink'}`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">star</span>
            Favorites
          </button>
          {(q || status !== 'all' || favoritesOnly) && (
            <button type="button" className={btnGhost} onClick={() => { setQ(''); setStatus('all'); setFavoritesOnly(false); }}>
              Clear filters
            </button>
          )}
        </div>
        <p className="font-label text-label-sm text-on-surface-variant" aria-live="polite">
          {tab === 'anime' ? `${animeList.length} anime in view` : `${mangaList.length} manga in view`}
        </p>
      </section>

      {loading && <PageLoading rows={2} />}
      {failed && (
        <ErrorState
          message={error instanceof Error ? error.message : 'Could not load your collection.'}
          onRetry={() => void (tab === 'anime' ? animeQuery.refetch() : mangaQuery.refetch())}
        />
      )}

      {tab === 'anime' && animeQuery.isSuccess && (
        animeList.length === 0 ? (
          <EmptyState icon="auto_stories" title="No anime here yet" message="Add a title from AniList or create a manual record." action={<Button onClick={() => setAddOpen(true)}>Add anime</Button>} />
        ) : (
          <div className="grid grid-cols-2 gap-gutter-md sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {animeList.map((item) => (
              <MediaPoster
                key={item.id}
                title={item.title}
                cover={item.coverUrl}
                status={ANIME_STATUS_LABELS[item.status]}
                progress={item.episodesTotal ? `${item.episodesWatched}/${item.episodesTotal} eps` : `${item.episodesWatched} eps watched`}
                rating={item.rating}
                favorite={item.favorite}
                needsReview={item.needsReview}
                to={`/anime/${item.id}`}
                onEdit={() => setEditingAnime(item)}
                onDelete={() => setDeleting({ kind: 'anime', id: item.id, title: item.title })}
              />
            ))}
          </div>
        )
      )}

      {tab === 'manga' && mangaQuery.isSuccess && (
        mangaList.length === 0 ? (
          <EmptyState icon="menu_book" title="No manga here yet" message="Add a title from AniList or create a manual record." action={<Button onClick={() => setAddOpen(true)}>Add manga</Button>} />
        ) : (
          <div className="grid grid-cols-2 gap-gutter-md sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {mangaList.map((item) => (
              <MediaPoster
                key={item.id}
                title={item.title}
                cover={item.coverUrl}
                status={MANGA_STATUS_LABELS[item.status]}
                progress={item.chaptersTotal ? `${item.chaptersRead}/${item.chaptersTotal} ch` : `${item.chaptersRead} ch read`}
                rating={item.rating}
                favorite={item.favorite}
                needsReview={item.needsReview}
                to={`/manga/${item.id}`}
                onEdit={() => setEditingManga(item)}
                onDelete={() => setDeleting({ kind: 'manga', id: item.id, title: item.title })}
              />
            ))}
          </div>
        )
      )}

      <AddMediaModal open={addOpen} kind={tab} onClose={() => setAddOpen(false)} />

      <Modal open={editingAnime !== null} onClose={() => setEditingAnime(null)} title={editingAnime ? `Edit ${editingAnime.title}` : 'Edit anime'} size="lg">
        {editingAnime && (
          <AnimeForm
            initial={editingAnime}
            submitLabel="Save changes"
            pending={updateAnime.isPending}
            onSubmit={(values) => updateAnime.mutate({ id: editingAnime.id, values })}
            onCancel={() => setEditingAnime(null)}
          />
        )}
      </Modal>

      <Modal open={editingManga !== null} onClose={() => setEditingManga(null)} title={editingManga ? `Edit ${editingManga.title}` : 'Edit manga'} size="lg">
        {editingManga && (
          <MangaForm
            initial={editingManga}
            submitLabel="Save changes"
            pending={updateManga.isPending}
            onSubmit={(values) => updateManga.mutate({ id: editingManga.id, values })}
            onCancel={() => setEditingManga(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Remove from collection?"
        message={deleting ? `“${deleting.title}” and its personal record will be permanently removed.` : ''}
        confirmLabel="Remove"
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await deleteMutation.mutateAsync({ kind: deleting.kind, id: deleting.id });
        }}
      />
    </>
  );
}

function MediaPoster({
  title,
  cover,
  status,
  progress,
  rating,
  favorite,
  needsReview,
  to,
  onEdit,
  onDelete,
}: {
  title: string;
  cover: string | null;
  status: string;
  progress: string;
  rating: number | null;
  favorite: boolean;
  needsReview: boolean;
  to: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const initials = title
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container transition-colors hover:border-vice-pink">
      <Link to={to} className="relative block aspect-[2/3] overflow-hidden">
        <ImageWithFallback src={cover} alt={title} className="h-full w-full object-cover transition-transform duration-orbital-drift group-hover:scale-105" fallbackIcon="auto_stories" fallbackText={initials} />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-surface/95 to-transparent" />
        <span className="absolute left-2 top-2 max-w-[calc(100%-1rem)] truncate rounded-full border border-outline-variant bg-surface/80 px-2 py-0.5 font-label text-label-sm text-on-surface backdrop-blur">
          {status}
        </span>
        {favorite && (
          <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border border-vice-pink/60 bg-surface/80 text-vice-pink backdrop-blur">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">star</span>
          </span>
        )}
        {needsReview && (
          <span className="absolute bottom-2 right-2 rounded-full border border-warning/70 bg-surface/85 px-2 py-0.5 font-label text-label-sm text-warning backdrop-blur">
            Review
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-2">
          <h3 className="line-clamp-2 font-display text-title-md text-on-surface">{title}</h3>
          <p className="truncate font-label text-label-sm text-on-surface-variant">{progress}</p>
        </div>
      </Link>
      <div className="flex items-center justify-between gap-2 border-t border-outline-variant px-2 py-1.5">
        <span className="font-label text-label-sm text-on-surface-variant">{rating !== null ? `★ ${rating}/10` : 'Not rated'}</span>
        <span className="flex items-center gap-1">
          <button type="button" onClick={onEdit} aria-label={`Edit ${title}`} className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant hover:text-electric-cyan">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">edit</span>
          </button>
          <button type="button" onClick={onDelete} aria-label={`Remove ${title}`} className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant hover:text-error">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">delete</span>
          </button>
        </span>
      </div>
    </article>
  );
}
