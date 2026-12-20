import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { NewsArticle, NewsCategory, NewsListResult } from '@playverse/shared';
import { NEWS_CATEGORIES, NEWS_CATEGORY_LABELS } from '@playverse/shared';
import { api } from '../api/client';
import { BookmarkButton } from '../components/BookmarkButton';
import { EmptyState, ErrorState, PageLoading, Spinner } from '../components/Feedback';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PageHeader } from '../components/PageHeader';
import { useToast } from '../components/Toast';
import { Button, inputClass } from '../components/ui';
import { formatDate, timeAgo } from '../lib/format';

type SpecialFilter = 'all' | 'library' | 'bookmarked';

export function TransmissionPage() {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<'all' | NewsCategory>('all');
  const [special, setSpecial] = useState<SpecialFilter>('all');
  const [mediaType, setMediaType] = useState<'all' | 'gaming' | 'anime'>('all');
  const queryClient = useQueryClient();
  const toast = useToast();
  const autoRefreshed = useRef(false);

  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (category !== 'all') params.set('category', category);
  if (mediaType !== 'all') params.set('mediaType', mediaType);
  if (special === 'library') params.set('library', 'true');
  if (special === 'bookmarked') params.set('bookmarked', 'true');
  params.set('limit', '120');

  const newsQuery = useQuery({
    queryKey: ['news', params.toString()],
    queryFn: () => api.get<NewsListResult>(`/news?${params.toString()}`),
  });

  const refreshMutation = useMutation({
    mutationFn: () => api.post<{ added: number; total: number; errors: string[] }>('/news/refresh'),
    onSuccess: (result) => {
      toast(
        result.added > 0
          ? `${result.added} new transmission${result.added === 1 ? '' : 's'} received.`
          : 'Feed up to date — no new stories.',
      );
      if (result.errors.length > 0) {
        toast(`${result.errors.length} source(s) could not be reached. Cached stories are still shown.`, 'error');
      }
      void queryClient.invalidateQueries({ queryKey: ['news'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (error) =>
      toast(error instanceof Error ? error.message : 'Could not refresh the feed.', 'error'),
  });

  useEffect(() => {
    if (!newsQuery.data) return;
    if (newsQuery.data.articles.length === 0 && !newsQuery.data.fetchedAt && !autoRefreshed.current) {
      autoRefreshed.current = true;
      refreshMutation.mutate();
    }
  }, [newsQuery.data, refreshMutation]);

  const articles = newsQuery.data?.articles ?? [];
  const fetchedAt = newsQuery.data?.fetchedAt ?? null;
  const stale = newsQuery.data?.stale ?? true;

  return (
    <>
      <PageHeader
        eyebrow="Gaming & anime news"
        title="Transmission"
        description="Live dispatches from Steam, AniList-related outlets and established gaming and anime publications. Every story keeps its real source, date and link."
        actions={
          <Button variant="secondary" onClick={() => refreshMutation.mutate()} disabled={refreshMutation.isPending}>
            <span
              className={`material-symbols-outlined text-title-md ${refreshMutation.isPending ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              sync
            </span>
            {refreshMutation.isPending ? 'Receiving…' : 'Refresh feed'}
          </Button>
        }
      />

      <section className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-container p-gutter-md" aria-label="News filters">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="relative min-w-[220px] flex-1">
            <span
              className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-title-md text-on-surface-variant"
              aria-hidden="true"
            >
              search
            </span>
            <input
              className={`${inputClass} pl-9`}
              placeholder="Search headlines, summaries or games…"
              aria-label="Search news"
              value={q}
              onChange={(event) => setQ(event.target.value)}
            />
          </div>
          <button
            type="button"
            aria-pressed={special === 'library'}
            onClick={() => setSpecial(special === 'library' ? 'all' : 'library')}
            className={`inline-flex items-center gap-1 rounded-full border px-gutter-md py-gutter-sm font-label text-label-md transition-colors ${
              special === 'library'
                ? 'border-electric-cyan bg-secondary-container text-on-secondary-container'
                : 'border-outline-variant text-on-surface-variant hover:border-electric-cyan hover:text-electric-cyan'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              subscriptions
            </span>
            From your library
          </button>
          <button
            type="button"
            aria-pressed={special === 'bookmarked'}
            onClick={() => setSpecial(special === 'bookmarked' ? 'all' : 'bookmarked')}
            className={`inline-flex items-center gap-1 rounded-full border px-gutter-md py-gutter-sm font-label text-label-md transition-colors ${
              special === 'bookmarked'
                ? 'border-vice-pink bg-primary-container text-on-primary-container'
                : 'border-outline-variant text-on-surface-variant hover:border-vice-pink hover:text-vice-pink'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              bookmark
            </span>
            Bookmarks
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs" role="group" aria-label="News categories">
          <div className="flex items-center gap-1 rounded-full border border-outline-variant p-1" role="group" aria-label="News medium">
            {(['all', 'gaming', 'anime'] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={mediaType === value}
                onClick={() => setMediaType(value)}
                className={`rounded-full px-gutter-md py-1 font-label text-label-sm capitalize transition-colors ${
                  mediaType === value
                    ? 'bg-electric-cyan text-on-electric-cyan'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {value === 'all' ? 'All media' : value}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-pressed={category === 'all'}
            onClick={() => setCategory('all')}
            className={`rounded-full px-gutter-md py-1 font-label text-label-sm transition-colors ${
              category === 'all'
                ? 'bg-vice-pink text-on-vice-pink'
                : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
            }`}
          >
            All
          </button>
          {NEWS_CATEGORIES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={category === value}
              onClick={() => setCategory(category === value ? 'all' : value)}
              className={`rounded-full px-gutter-md py-1 font-label text-label-sm transition-colors ${
                category === value
                  ? 'bg-vice-pink text-on-vice-pink'
                  : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {NEWS_CATEGORY_LABELS[value]}
            </button>
          ))}
        </div>

        <p className="flex flex-wrap items-center gap-gutter-xs font-label text-label-sm text-on-surface-variant" aria-live="polite">
          {fetchedAt ? (
            <>
              <span>Last received {timeAgo(fetchedAt)}</span>
              {stale && (
                <span className="rounded-full border border-warning/60 px-2 py-0.5 text-warning">
                  Cached feed may be stale
                </span>
              )}
              <span>· {articles.length} stories in view</span>
            </>
          ) : (
            <span>No cached feed yet.</span>
          )}
        </p>
      </section>

      {newsQuery.isLoading && <PageLoading rows={3} />}
      {newsQuery.isError && (
        <ErrorState
          message={newsQuery.error instanceof Error ? newsQuery.error.message : 'Could not load the transmission feed.'}
          onRetry={() => void newsQuery.refetch()}
        />
      )}

      {newsQuery.isSuccess &&
        (articles.length === 0 ? (
          <EmptyState
            icon="rss_feed"
            title={q || category !== 'all' || special !== 'all' ? 'No stories match' : 'The feed is quiet'}
            message={
              q || category !== 'all' || special !== 'all'
                ? 'Try a broader search or clear the filters.'
                : 'Refresh the feed to pull the latest gaming news from Steam and your favorite outlets.'
            }
            action={
              <Button variant="secondary" onClick={() => refreshMutation.mutate()} disabled={refreshMutation.isPending}>
                Refresh feed
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 xl:grid-cols-3">
            {articles.map((article: NewsArticle) => (
              <article
                key={article.id}
                className="flex flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container transition-colors hover:border-vice-pink"
              >
                <div className="relative aspect-video overflow-hidden">
                  <ImageWithFallback
                    src={article.imageUrl}
                    alt=""
                    fallbackIcon="newspaper"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-surface/80 to-transparent" />
                  <span className="absolute left-2 top-2 rounded-full border border-outline-variant bg-surface/80 px-2 py-0.5 font-label text-label-sm text-on-surface backdrop-blur">
                    {article.source}
                  </span>
                  <span className="absolute right-2 top-2 rounded-full border border-vice-pink/50 bg-primary-container/80 px-2 py-0.5 font-label text-label-sm text-on-primary-container backdrop-blur">
                    {NEWS_CATEGORY_LABELS[article.category]}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-gutter-sm p-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <time dateTime={article.publishedAt} className="font-label text-label-sm text-on-surface-variant">
                      {formatDate(article.publishedAt)}
                    </time>
                    <BookmarkButton article={article} />
                  </div>

                  <h2 className="font-display text-title-md text-on-surface">
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="line-clamp-3 hover:text-vice-pink"
                    >
                      {article.title}
                    </a>
                  </h2>

                  {article.summary && (
                    <p className="line-clamp-3 font-body text-body-md text-on-surface-variant">{article.summary}</p>
                  )}

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs">
                    {article.relatedGameTitle ? (
                      <span className="inline-flex min-w-0 items-center gap-1 font-label text-label-sm text-electric-cyan">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          sports_esports
                        </span>
                        <span className="truncate">{article.relatedGameTitle}</span>
                      </span>
                    ) : (
                      <span className="font-label text-label-sm text-on-surface-variant/60">General gaming</span>
                    )}
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 font-label text-label-sm text-on-surface-variant hover:text-vice-pink"
                    >
                      Read original
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        open_in_new
                      </span>
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ))}
    </>
  );
}
