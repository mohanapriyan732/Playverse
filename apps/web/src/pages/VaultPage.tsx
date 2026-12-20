import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateGameInput, PersonalGame } from '@playverse/shared';
import { GAME_STATUSES, GAME_STATUS_LABELS } from '@playverse/shared';
import { api } from '../api/client';
import { AddGameModal } from '../components/AddGameModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState, ErrorState, PageLoading } from '../components/Feedback';
import { GameCard } from '../components/GameCard';
import { GameForm } from '../components/GameForm';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { Modal } from '../components/Modal';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/Toast';
import { Button, Select, btnGhost, inputClass } from '../components/ui';

const SORT_OPTIONS = [
  { value: 'recent', label: 'Recently updated' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'playtime', label: 'Most playtime' },
  { value: 'rating', label: 'Highest rating' },
];

export function VaultPage() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [status, setStatus] = useState(searchParams.get('status') ?? 'all');
  const [genre, setGenre] = useState(searchParams.get('genre') ?? 'all');
  const [sort, setSort] = useState(searchParams.get('sort') ?? 'recent');
  const [favoritesOnly, setFavoritesOnly] = useState(searchParams.get('favorite') === 'true');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const [addOpen, setAddOpen] = useState(searchParams.get('add') === '1');
  const [editing, setEditing] = useState<PersonalGame | null>(null);
  const [deleting, setDeleting] = useState<PersonalGame | null>(null);

  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (status !== 'all') params.set('status', status);
  if (genre !== 'all') params.set('genre', genre);
  if (favoritesOnly) params.set('favorite', 'true');
  params.set('sort', sort);
  const queryString = params.toString();

  const gamesQuery = useQuery({
    queryKey: ['games', queryString],
    queryFn: () => api.get<{ games: PersonalGame[] }>(`/games?${queryString}`),
  });

  const genresQuery = useQuery({
    queryKey: ['game-genres'],
    queryFn: () => api.get<{ genres: string[] }>('/games/genres'),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['games'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['game-genres'] });
  };

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: CreateGameInput }) =>
      api.patch<{ game: PersonalGame }>(`/games/${id}`, values),
    onSuccess: () => {
      toast('Game record updated.');
      invalidate();
      setEditing(null);
    },
    onError: (error) => toast(error instanceof Error ? error.message : 'Update failed.', 'error'),
  });

  const favoriteMutation = useMutation({
    mutationFn: (game: PersonalGame) =>
      api.patch<{ game: PersonalGame }>(`/games/${game.id}`, { favorite: !game.favorite }),
    onSuccess: (data) => {
      toast(data.game.favorite ? 'Added to favorites.' : 'Removed from favorites.');
      invalidate();
    },
    onError: (error) => toast(error instanceof Error ? error.message : 'Update failed.', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (game: PersonalGame) => api.delete(`/games/${game.id}`),
    onSuccess: () => {
      toast('Game removed from your vault.');
      invalidate();
      setDeleting(null);
    },
    onError: (error) => toast(error instanceof Error ? error.message : 'Delete failed.', 'error'),
  });

  const games = gamesQuery.data?.games ?? [];
  const hasFilters = Boolean(q.trim()) || status !== 'all' || genre !== 'all' || favoritesOnly;

  const clearFilters = () => {
    setQ('');
    setStatus('all');
    setGenre('all');
    setFavoritesOnly(false);
  };

  return (
    <>
      <PageHeader
        eyebrow="Your collection"
        title="Game Vault"
        description="Every world you own, played or dream of. Personal records stay yours — Steam ownership never counts as completion."
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            Add game
          </Button>
        }
      />

      <section
        aria-label="Vault filters"
        className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface-container p-gutter-md"
      >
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
              placeholder="Search titles, developers or genres…"
              aria-label="Search your vault"
              value={q}
              onChange={(event) => setQ(event.target.value)}
            />
          </div>

          <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            {GAME_STATUSES.map((value) => (
              <option key={value} value={value}>
                {GAME_STATUS_LABELS[value]}
              </option>
            ))}
          </Select>

          <Select aria-label="Filter by genre" value={genre} onChange={(e) => setGenre(e.target.value)}>
            <option value="all">All genres</option>
            {(genresQuery.data?.genres ?? []).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>

          <Select aria-label="Sort games" value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>

          <button
            type="button"
            aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((value) => !value)}
            className={`inline-flex items-center gap-1 rounded-full border px-gutter-md py-gutter-sm font-label text-label-md transition-colors duration-state-change ${
              favoritesOnly
                ? 'border-vice-pink bg-primary-container text-on-primary-container'
                : 'border-outline-variant text-on-surface-variant hover:border-vice-pink hover:text-vice-pink'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              star
            </span>
            Favorites
          </button>

          <div className="flex items-center gap-1 rounded-full border border-outline-variant p-1" role="group" aria-label="View mode">
            <button
              type="button"
              aria-pressed={view === 'grid'}
              aria-label="Grid view"
              onClick={() => setView('grid')}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${view === 'grid' ? 'bg-vice-pink text-on-vice-pink' : 'text-on-surface-variant hover:text-on-surface'}`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                grid_view
              </span>
            </button>
            <button
              type="button"
              aria-pressed={view === 'list'}
              aria-label="List view"
              onClick={() => setView('list')}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${view === 'list' ? 'bg-vice-pink text-on-vice-pink' : 'text-on-surface-variant hover:text-on-surface'}`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                view_agenda
              </span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <p className="font-label text-label-sm text-on-surface-variant" aria-live="polite">
            {gamesQuery.isSuccess ? `${games.length} game${games.length === 1 ? '' : 's'} in view` : 'Loading…'}
          </p>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className={btnGhost}>
              Clear filters
            </button>
          )}
        </div>
      </section>

      {gamesQuery.isLoading && <PageLoading rows={2} />}
      {gamesQuery.isError && (
        <ErrorState
          message={gamesQuery.error instanceof Error ? gamesQuery.error.message : 'Could not load your vault.'}
          onRetry={() => void gamesQuery.refetch()}
        />
      )}

      {gamesQuery.isSuccess &&
        (games.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon="filter_alt_off"
              title="No games match these filters"
              message="Loosen the filters or search for another title."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon="sports_esports"
              title="Your vault is empty"
              message="Add a game from the Steam catalog or create a manual record to start your collection."
              action={<Button onClick={() => setAddOpen(true)}>Add your first game</Button>}
            />
          )
        ) : view === 'grid' ? (
          <div className="grid grid-cols-2 gap-gutter-md sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {games.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                variant="poster"
                footer={
                  <>
                    <span className="truncate font-label text-label-sm text-on-surface-variant">
                      {game.playtimeHours !== null ? `${game.playtimeHours} hrs` : (game.genres[0] ?? 'No log')}
                    </span>
                    <span className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={game.favorite ? `Remove ${game.title} from favorites` : `Favorite ${game.title}`}
                        aria-pressed={game.favorite}
                        onClick={() => favoriteMutation.mutate(game)}
                        className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${game.favorite ? 'text-vice-pink' : 'text-on-surface-variant hover:text-vice-pink'}`}
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          {game.favorite ? 'star' : 'star_border'}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${game.title}`}
                        onClick={() => setEditing(game)}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:text-electric-cyan"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          edit
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${game.title}`}
                        onClick={() => setDeleting(game)}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:text-error"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </span>
                  </>
                }
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-sm">
            {games.map((game) => (
              <div
                key={game.id}
                className="flex flex-wrap items-center gap-gutter-sm rounded-lg border border-outline-variant bg-surface-container p-2 transition-colors hover:border-vice-pink sm:flex-nowrap"
              >
                <ImageWithFallback
                  src={game.coverUrl ?? game.heroUrl}
                  alt={game.title}
                  className="h-16 w-12 shrink-0 rounded object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-title text-title-md text-on-surface">{game.title}</p>
                  <p className="truncate font-body text-label-sm text-on-surface-variant">
                    {game.developer ?? 'Unknown developer'}
                    {game.playtimeHours !== null ? ` · ${game.playtimeHours} hrs` : ''}
                    {game.rating !== null ? ` · ★ ${game.rating}/10` : ''}
                    {game.ngPlusCount > 0 ? ` · NG+${game.ngPlusCount}` : ''}
                  </p>
                  {game.notes && (
                    <p className="truncate font-body text-label-sm text-on-surface-variant/80">{game.notes}</p>
                  )}
                </div>
                <StatusBadge status={game.status} short />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Edit ${game.title}`}
                    onClick={() => setEditing(game)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:text-electric-cyan"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      edit
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${game.title}`}
                    onClick={() => setDeleting(game)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:text-error"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}

      <AddGameModal open={addOpen} onClose={() => setAddOpen(false)} />

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `Edit ${editing.title}` : 'Edit game'}
        size="lg"
      >
        {editing && (
          <GameForm
            initial={editing}
            submitLabel="Save changes"
            pending={updateMutation.isPending}
            onSubmit={(values) => updateMutation.mutate({ id: editing.id, values })}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Remove from vault?"
        message={
          deleting
            ? `“${deleting.title}” and its personal record will be permanently removed. This cannot be undone.`
            : ''
        }
        confirmLabel="Remove game"
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await deleteMutation.mutateAsync(deleting);
        }}
      />
    </>
  );
}
