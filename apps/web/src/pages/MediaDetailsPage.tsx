import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AnimeRecord, CreateAnimeInput, CreateMangaInput, MangaRecord } from '@playverse/shared';
import { ANIME_STATUS_LABELS, MANGA_STATUS_LABELS } from '@playverse/shared';
import { api } from '../api/client';
import { ErrorState, PageLoading } from '../components/Feedback';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { AnimeForm, MangaForm } from '../components/media/MediaForms';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { Button, btnSecondary } from '../components/ui';
import { formatDate } from '../lib/format';

type Kind = 'anime' | 'manga';

function compact(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function toEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname === 'youtu.be') {
      const id = parsed.pathname.replace('/', '');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-gutter-sm border-b border-outline-variant/60 py-1.5 last:border-none">
      <span className="font-label text-label-md text-on-surface-variant">{label}</span>
      <span className="text-right font-body text-body-md text-on-surface">{value}</span>
    </div>
  );
}

function StatusPill({ status, kind }: { status: string; kind: Kind }) {
  const label =
    kind === 'anime'
      ? ANIME_STATUS_LABELS[status as keyof typeof ANIME_STATUS_LABELS]
      : MANGA_STATUS_LABELS[status as keyof typeof MANGA_STATUS_LABELS];
  const tone =
    status === 'completed'
      ? 'border-warning/70 bg-warning/10 text-warning'
      : status === 'watching' || status === 'reading'
        ? 'border-electric-cyan/70 bg-secondary-container/60 text-on-secondary-container'
        : status === 'caught_up'
          ? 'border-vice-pink/70 bg-primary-container/60 text-on-primary-container'
          : 'border-outline-variant bg-surface-container-high text-on-surface-variant';
  return <span className={`inline-flex rounded-full border px-gutter-md py-gutter-xs font-label text-label-md ${tone}`}>{label}</span>;
}

export function MediaDetailsPage({ kind }: { kind: Kind }) {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = useState(false);

  const detailQuery = useQuery({
    queryKey: [kind, 'detail', id],
    queryFn: () => api.get<{ anime: AnimeRecord } | { manga: MangaRecord }>(`/${kind}/${id}`),
    enabled: Boolean(id),
  });

  const otherQuery = useQuery({
    queryKey: [kind === 'anime' ? 'manga' : 'anime', 'adaptation-index'],
    queryFn: async (): Promise<{ id: string; title: string }[]> => {
      if (kind === 'anime') {
        const data = await api.get<{ manga: MangaRecord[] }>('/manga');
        return data.manga.map((item) => ({ id: item.id, title: item.title }));
      }
      const data = await api.get<{ anime: AnimeRecord[] }>('/anime');
      return data.anime.map((item) => ({ id: item.id, title: item.title }));
    },
  });

  const record = detailQuery.data
    ? 'anime' in detailQuery.data
      ? detailQuery.data.anime
      : detailQuery.data.manga
    : null;

  const update = useMutation({
    mutationFn: (values: CreateAnimeInput | CreateMangaInput) => api.patch(`/${kind}/${id}`, values),
    onSuccess: () => {
      toast('Record updated.');
      void queryClient.invalidateQueries({ queryKey: [kind] });
      void queryClient.invalidateQueries({ queryKey: ['anime-universe'] });
      setEditing(false);
    },
    onError: (error) => toast(error instanceof Error ? error.message : 'Update failed.', 'error'),
  });

  const favorite = useMutation({
    mutationFn: () => api.patch(`/${kind}/${id}`, { favorite: !record?.favorite }),
    onSuccess: () => {
      toast(record?.favorite ? 'Removed from favorites.' : 'Added to favorites.');
      void queryClient.invalidateQueries({ queryKey: [kind] });
    },
    onError: (error) => toast(error instanceof Error ? error.message : 'Update failed.', 'error'),
  });

  if (detailQuery.isLoading) return <PageLoading rows={2} />;
  if (detailQuery.isError || !record) {
    return (
      <ErrorState
        message={detailQuery.error instanceof Error ? detailQuery.error.message : 'Title not found.'}
        onRetry={() => void detailQuery.refetch()}
      />
    );
  }

  const isAnime = kind === 'anime';
  const anime = isAnime ? (record as AnimeRecord) : null;
  const manga = !isAnime ? (record as MangaRecord) : null;
  const cover = record.coverUrl;
  const banner = record.bannerUrl ?? record.coverUrl;
  const embed = anime?.trailerUrl ? toEmbedUrl(anime.trailerUrl) : null;
  const relatedList = otherQuery.data ?? [];
  const related = relatedList.find((item) => compact(item.title) === compact(record.title));

  const progressRead = isAnime ? (anime?.episodesWatched ?? 0) : (manga?.chaptersRead ?? 0);
  const progressTotal = isAnime ? anime?.episodesTotal ?? null : manga?.chaptersTotal ?? null;
  const progressPercent = progressTotal ? Math.min(100, Math.round((progressRead / progressTotal) * 100)) : null;

  return (
    <>
      <Link to="/anime" className="inline-flex w-fit items-center gap-1 font-label text-label-md text-on-surface-variant hover:text-vice-pink">
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
        Back to Anime &amp; Manga
      </Link>

      <section className="relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-xl border border-vice-pink/50 bg-surface-container p-gutter-lg lg:p-gutter-xl">
        <ImageWithFallback src={banner} alt={`${record.title} artwork`} className="absolute inset-0 h-full w-full object-cover opacity-60" fallbackIcon="auto_stories" />
        <div className="absolute inset-0 bg-gradient-to-tr from-surface via-surface/60 to-vice-pink/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/70 to-transparent" />

        <div className="relative z-10 flex flex-wrap items-end gap-gutter-lg">
          <div className="hidden w-36 shrink-0 overflow-hidden rounded-lg border border-vice-pink/40 shadow-2xl sm:block lg:w-44">
            <ImageWithFallback src={cover} alt={`${record.title} cover`} className="aspect-[2/3] w-full object-cover" fallbackIcon="auto_stories" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <StatusPill status={record.status} kind={kind} />
              {record.needsReview && (
                <span className="rounded-full border border-warning/70 bg-surface/70 px-3 py-0.5 font-label text-label-sm text-warning">Metadata needs review</span>
              )}
              {record.favorite && (
                <span className="rounded-full border border-vice-pink/60 bg-surface/70 px-3 py-0.5 font-label text-label-sm text-vice-pink">Favorite</span>
              )}
              {record.genres.slice(0, 4).map((genre) => (
                <span key={genre} className="rounded-full border border-outline-variant bg-surface/70 px-3 py-0.5 font-label text-label-sm text-on-surface-variant">{genre}</span>
              ))}
            </div>
            <h1 className="font-display text-headline-lg-mobile text-on-surface lg:text-display-lg">{record.title}</h1>
            <p className="font-body text-body-md text-on-surface-variant">
              {isAnime
                ? [anime?.studio, anime?.format, anime?.releaseYear ? String(anime.releaseYear) : null].filter(Boolean).join(' · ') || 'Metadata not recorded'
                : [manga?.author && `Story: ${manga.author}`, manga?.artist && `Art: ${manga.artist}`, manga?.releaseYear ? String(manga.releaseYear) : null].filter(Boolean).join(' · ') || 'Metadata not recorded'}
            </p>
            <div className="flex flex-wrap items-center gap-gutter-sm pt-1">
              <Button variant="secondary" onClick={() => setEditing(true)}>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">edit</span>
                Edit record
              </Button>
              <Button variant="ghost" onClick={() => favorite.mutate()} disabled={favorite.isPending} aria-pressed={record.favorite}>
                <span className={`material-symbols-outlined text-title-md ${record.favorite ? 'text-vice-pink' : ''}`} aria-hidden="true">{record.favorite ? 'star' : 'star_border'}</span>
                {record.favorite ? 'Favorited' : 'Favorite'}
              </Button>
              {record.providerId && (
                <a href={`https://anilist.co/${kind}/${record.providerId}`} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 font-label text-label-md text-electric-cyan hover:underline">
                  View on AniList
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">open_in_new</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
        <div className="flex flex-col gap-gutter-lg lg:col-span-8">
          <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
            <h2 className="font-headline text-title-lg text-on-surface">Synopsis</h2>
            <p className="font-body text-body-lg text-on-surface-variant">{record.description ?? 'No description has been retrieved for this title yet. Use Edit record to add one.'}</p>
          </section>

          {embed && (
            <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
              <h2 className="font-headline text-title-lg text-on-surface">Official trailer</h2>
              <div className="aspect-video overflow-hidden rounded-md border border-outline-variant bg-black">
                <iframe src={embed} title={`${record.title} trailer`} className="h-full w-full" loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
              </div>
            </section>
          )}

          {related && (
            <section className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-xl border border-electric-cyan/30 bg-surface-container p-gutter-lg">
              <div>
                <h2 className="font-headline text-title-md text-on-surface">
                  {kind === 'anime' ? 'Manga source / adaptation' : 'Anime adaptation'}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">{related.title}</p>
              </div>
              <Link to={`/${kind === 'anime' ? 'manga' : 'anime'}/${related.id}`} className={btnSecondary}>
                Open {kind === 'anime' ? 'manga' : 'anime'} record
              </Link>
            </section>
          )}

          <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
            <h2 className="font-headline text-title-lg text-on-surface">Watch progress</h2>
            <div className="flex items-center gap-gutter-sm">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-container-highest">
                <div className="h-full rounded-full bg-gradient-to-r from-vice-pink to-electric-cyan" style={{ width: `${progressPercent ?? (progressRead > 0 ? 12 : 0)}%` }} />
              </div>
              <span className="font-label text-label-md tabular-nums text-on-surface-variant">
                {progressRead}{progressTotal ? ` / ${progressTotal}` : ''} {isAnime ? 'episodes' : 'chapters'}
              </span>
            </div>
            {progressPercent === null && (
              <p className="font-body text-label-sm text-on-surface-variant">Total count unknown; update it from Edit record when known.</p>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-gutter-md lg:col-span-4">
          <section className="vice-bloom-pink flex flex-col gap-gutter-sm rounded-xl border border-vice-pink/40 bg-surface-container p-gutter-lg">
            <h2 className="font-headline text-title-lg text-on-surface">Your record</h2>
            <div className="flex flex-col">
              <Row label="Status" value={record.status.replaceAll('_', ' ')} />
              <Row label="Rating" value={record.rating !== null ? `${record.rating}/10` : 'Not rated'} />
              <Row label="Started" value={record.startDate ? formatDate(record.startDate) : 'Not recorded'} />
              <Row label="Completed" value={record.completionDate ? formatDate(record.completionDate) : 'Not recorded'} />
              {isAnime && <Row label="Seasons" value={String(anime?.seasons ?? 1)} />}
              {isAnime && <Row label="Rewatches" value={String(anime?.rewatchCount ?? 0)} />}
              {!isAnime && <Row label="Volumes" value={manga?.volumes ? String(manga.volumes) : 'Unknown'} />}
              {!isAnime && <Row label="Publication" value={manga?.publicationStatus ?? 'Unknown'} />}
            </div>
            <div className="rounded-lg border border-outline-variant bg-surface-container-low p-gutter-sm">
              <p className="font-label text-label-sm uppercase tracking-wide text-on-surface-variant">Notes</p>
              <p className="mt-1 whitespace-pre-wrap font-body text-body-md text-on-surface">{record.notes ?? 'No personal notes yet.'}</p>
            </div>
          </section>

          <section className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container p-gutter-lg">
            <h2 className="font-headline text-title-lg text-on-surface">Metadata</h2>
            <div className="flex flex-col">
              <Row label="Provider" value={record.provider ?? 'Manual'} />
              <Row label="Format" value={(isAnime ? anime?.format : 'Manga') ?? 'Unknown'} />
              <Row label="Released" value={record.releaseYear ? String(record.releaseYear) : 'Unknown'} />
              <Row
                label={isAnime ? 'AniList score' : 'Community score'}
                value={
                  isAnime && anime?.externalScore != null
                    ? `${anime.externalScore}/100 · ${anime.externalScoreSource ?? 'AniList'}`
                    : 'Not available'
                }
              />
              <Row label="Added" value={formatDate(record.createdAt)} />
            </div>
            {record.assetSource && (
              <p className="font-body text-label-sm text-on-surface-variant/80">
                Artwork &amp; metadata: {record.assetSource}. © their respective owners.
              </p>
            )}
          </section>
        </aside>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title={`Edit ${record.title}`} size="lg">
        {isAnime ? (
          <AnimeForm initial={anime!} submitLabel="Save changes" pending={update.isPending} onSubmit={(values) => update.mutate(values)} onCancel={() => setEditing(false)} />
        ) : (
          <MangaForm initial={manga!} submitLabel="Save changes" pending={update.isPending} onSubmit={(values) => update.mutate(values)} onCancel={() => setEditing(false)} />
        )}
      </Modal>
    </>
  );
}
