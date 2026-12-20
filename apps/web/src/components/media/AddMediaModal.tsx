import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateAnimeInput,
  CreateMangaInput,
  MediaSearchResponse,
  MediaSearchResult,
} from '@playverse/shared';
import { api } from '../../api/client';
import { EmptyState, Spinner } from '../Feedback';
import { ImageWithFallback } from '../ImageWithFallback';
import { Modal } from '../Modal';
import { useToast } from '../Toast';
import { Button, TextInput } from '../ui';
import { AnimeForm, MangaForm } from './MediaForms';

type Kind = 'anime' | 'manga';

interface MediaDetails extends MediaSearchResult {
  studio?: string | null;
  episodesTotal?: number | null;
  chaptersTotal?: number | null;
  volumes?: number | null;
  author?: string | null;
  artist?: string | null;
  publicationStatus?: string | null;
  trailerUrl?: string | null;
}

export function AddMediaModal({
  open,
  kind,
  onClose,
}: {
  open: boolean;
  kind: Kind;
  onClose: () => void;
}) {
  const [step, setStep] = useState<'search' | 'form'>('search');
  const [term, setTerm] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const queryClient = useQueryClient();
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    setStep('search');
    setTerm('');
    setSubmitted('');
    setDraft(null);
  }, [open]);

  const search = useQuery({
    queryKey: ['media-search', kind, submitted],
    queryFn: () =>
      api.get<MediaSearchResponse>(`/media/search?type=${kind}&q=${encodeURIComponent(submitted)}`),
    enabled: submitted.length >= 2,
  });

  const create = useMutation({
    mutationFn: (values: CreateAnimeInput | CreateMangaInput) => api.post(`/${kind}`, values),
    onSuccess: () => {
      toast(`${kind === 'anime' ? 'Anime' : 'Manga'} added to your collection.`);
      void queryClient.invalidateQueries({ queryKey: [kind] });
      void queryClient.invalidateQueries({ queryKey: ['anime-universe'] });
      onClose();
    },
    onError: (error) =>
      toast(error instanceof Error ? error.message : 'Could not add the title.', 'error'),
  });

  const choose = async (result: MediaSearchResult) => {
    setLoadingDetails(true);
    try {
      const data = await api.get<{ details: MediaDetails }>(
        `/media/details?type=${kind}&id=${result.providerId}`,
      );
      const details = data.details;
      setDraft(
        kind === 'anime'
          ? {
              title: details.title,
              coverUrl: details.coverUrl,
              bannerUrl: details.bannerUrl,
              description: details.description,
              genres: details.genres,
              format: details.format,
              releaseYear: details.year,
              studio: details.studio ?? null,
              episodesTotal: details.episodesTotal ?? null,
              trailerUrl: details.trailerUrl ?? null,
              provider: 'anilist',
              providerId: details.providerId,
              assetSource: 'AniList (official artwork)',
              status: 'plan',
            }
          : {
              title: details.title,
              coverUrl: details.coverUrl,
              bannerUrl: details.bannerUrl,
              description: details.description,
              genres: details.genres,
              author: details.author ?? null,
              artist: details.artist ?? null,
              publicationStatus: details.publicationStatus ?? null,
              chaptersTotal: details.chaptersTotal ?? null,
              volumes: details.volumes ?? null,
              releaseYear: details.year,
              provider: 'anilist',
              providerId: details.providerId,
              assetSource: 'AniList (official artwork)',
              status: 'plan',
            },
      );
      setStep('form');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not load metadata.', 'error');
    } finally {
      setLoadingDetails(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={step === 'search' ? `Add ${kind}` : `New ${kind} record`}
      description={
        step === 'search'
          ? 'Search AniList, pick the correct title, then review the retrieved metadata before saving.'
          : 'Retrieved metadata is prefilled. Personal fields are yours to edit.'
      }
      size="lg"
    >
      {step === 'search' ? (
        <div className="flex flex-col gap-gutter-md">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setSubmitted(term.trim());
            }}
            className="flex flex-col gap-gutter-sm sm:flex-row"
          >
            <TextInput
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder={`Search ${kind} by title…`}
              aria-label={`Search ${kind} catalog`}
            />
            <Button type="submit" disabled={term.trim().length < 2}>Search</Button>
          </form>

          <div className="flex max-h-96 flex-col gap-gutter-sm overflow-y-auto scrollbar-neon">
            {search.isFetching && <Spinner label="Scanning AniList…" />}
            {search.isError && (
              <p className="rounded-md border border-error/50 bg-error/10 p-gutter-sm font-body text-body-md text-error">
                {search.error instanceof Error ? search.error.message : 'Search failed.'}
              </p>
            )}
            {search.data?.results.map((result) => (
              <div
                key={result.providerId}
                className="flex items-center gap-gutter-sm rounded-lg border border-outline-variant bg-surface-container-low p-2"
              >
                <ImageWithFallback
                  src={result.coverUrl}
                  alt={result.title}
                  className="h-16 w-12 shrink-0 rounded object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-title text-title-md text-on-surface">{result.title}</p>
                  <p className="truncate font-body text-label-sm text-on-surface-variant">
                    {result.subtitle ?? 'Metadata available on selection'}
                  </p>
                </div>
                {result.owned ? (
                  <span className="shrink-0 rounded-full border border-outline-variant px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant">
                    In collection
                  </span>
                ) : (
                  <Button
                    variant="secondary"
                    disabled={loadingDetails}
                    onClick={() => void choose(result)}
                  >
                    {loadingDetails ? 'Loading…' : 'Use'}
                  </Button>
                )}
              </div>
            ))}
            {search.data && search.data.results.length === 0 && !search.isFetching && (
              <EmptyState
                icon="search_off"
                title="No matching titles"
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
      ) : kind === 'anime' ? (
        <AnimeForm
          initial={draft as never}
          submitLabel="Add anime"
          pending={create.isPending}
          onSubmit={(values) => create.mutate(values)}
          onCancel={() => setStep('search')}
        />
      ) : (
        <MangaForm
          initial={draft as never}
          submitLabel="Add manga"
          pending={create.isPending}
          onSubmit={(values) => create.mutate(values)}
          onCancel={() => setStep('search')}
        />
      )}
    </Modal>
  );
}
