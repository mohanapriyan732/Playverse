import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CatalogGame, CreateGameInput } from '@playverse/shared';
import { api } from '../api/client';
import { EmptyState, Spinner } from './Feedback';
import { GameForm, type GameFormInitial } from './GameForm';
import { ImageWithFallback } from './ImageWithFallback';
import { Modal } from './Modal';
import { Button, TextInput } from './ui';
import { useToast } from './Toast';

export function AddGameModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState<'search' | 'form'>('search');
  const [term, setTerm] = useState('');
  const [submittedTerm, setSubmittedTerm] = useState('');
  const [draft, setDraft] = useState<GameFormInitial | null>(null);
  const queryClient = useQueryClient();
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    setStep('search');
    setTerm('');
    setSubmittedTerm('');
    setDraft(null);
  }, [open]);

  const search = useQuery({
    queryKey: ['catalog-search', submittedTerm],
    queryFn: () =>
      api.get<{ results: CatalogGame[] }>(`/catalog/search?q=${encodeURIComponent(submittedTerm)}`),
    enabled: submittedTerm.length >= 2,
  });

  const create = useMutation({
    mutationFn: (values: CreateGameInput) => api.post('/games', values),
    onSuccess: () => {
      toast('Game added to your vault.');
      void queryClient.invalidateQueries({ queryKey: ['games'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['game-genres'] });
      onClose();
    },
    onError: (error) =>
      toast(error instanceof Error ? error.message : 'Could not add the game.', 'error'),
  });

  const close = () => {
    create.reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={step === 'search' ? 'Add a game' : 'New game record'}
      description={
        step === 'search'
          ? 'Search the official Steam Store catalog, or enter a record manually.'
          : 'Personal fields are yours to edit. Nothing is inferred from ownership.'
      }
      size="lg"
    >
      {step === 'search' ? (
        <div className="flex flex-col gap-gutter-md">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setSubmittedTerm(term.trim());
            }}
            className="flex flex-col gap-gutter-sm sm:flex-row"
          >
            <TextInput
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Search the Steam Store… (e.g. Elden Ring)"
              aria-label="Search game catalog"
            />
            <Button type="submit" disabled={term.trim().length < 2}>
              Search
            </Button>
          </form>

          <div className="flex max-h-96 flex-col gap-gutter-sm overflow-y-auto scrollbar-neon">
            {search.isFetching && <Spinner label="Scanning the Steam catalog…" />}
            {search.isError && (
              <p className="rounded-md border border-error/50 bg-error/10 p-gutter-sm font-body text-body-md text-error">
                {search.error instanceof Error ? search.error.message : 'Catalog search failed.'}
              </p>
            )}
            {search.data?.results.map((game) => (
              <div
                key={game.steamAppId}
                className="flex items-center gap-gutter-sm rounded-lg border border-outline-variant bg-surface-container-low p-2"
              >
                <ImageWithFallback
                  src={game.coverUrl}
                  alt={game.title}
                  className="h-16 w-12 shrink-0 rounded object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-title text-title-md text-on-surface">{game.title}</p>
                  <p className="truncate font-body text-label-sm text-on-surface-variant">
                    {game.developer ?? 'Unknown developer'}
                    {game.releaseDate ? ` · ${game.releaseDate}` : ''}
                  </p>
                </div>
                {game.owned ? (
                  <span className="shrink-0 rounded-full border border-outline-variant px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant">
                    In vault
                  </span>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setDraft({
                        title: game.title,
                        coverUrl: game.coverUrl,
                        heroUrl: game.heroUrl,
                        developer: game.developer,
                        publisher: game.publisher,
                        releaseDate: game.releaseDate,
                        genres: game.genres,
                        platforms: game.platforms,
                        description: game.description,
                        steamAppId: game.steamAppId,
                        source: 'steam-metadata',
                        assetSource: 'Steam Store API (official artwork)',
                      });
                      setStep('form');
                    }}
                  >
                    Use
                  </Button>
                )}
              </div>
            ))}
            {search.data && search.data.results.length === 0 && !search.isFetching && (
              <EmptyState
                icon="search_off"
                title="No matching games"
                message="Try a different title, or add the record manually."
              />
            )}
          </div>

          <div className="border-t border-outline-variant pt-gutter-md">
            <Button
              variant="secondary"
              onClick={() => {
                setDraft(null);
                setStep('form');
              }}
            >
              Add manually
            </Button>
          </div>
        </div>
      ) : (
        <GameForm
          initial={draft}
          submitLabel="Add to vault"
          pending={create.isPending}
          onSubmit={(values) => create.mutate(values)}
          onCancel={() => setStep('search')}
        />
      )}
    </Modal>
  );
}
