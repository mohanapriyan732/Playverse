import { useState, type FormEvent } from 'react';
import type { CreateGameInput, GameStatus, PersonalGame } from '@playverse/shared';
import { GAME_STATUSES, GAME_STATUS_LABELS } from '@playverse/shared';
import { Button, Select, TextInput, Textarea, labelClass } from './ui';

export interface GameFormInitial
  extends Partial<Omit<PersonalGame, 'genres' | 'platforms'>> {
  genres?: string[] | string;
  platforms?: string[] | string;
  title?: string;
}

interface Props {
  initial?: GameFormInitial | null;
  submitLabel: string;
  pending?: boolean;
  onSubmit: (values: CreateGameInput) => void;
  onCancel: () => void;
}

const listToText = (value: string[] | string | undefined) =>
  Array.isArray(value) ? value.join(', ') : (value ?? '');

const textToList = (value: string) =>
  value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

export function GameForm({ initial, submitLabel, pending = false, onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [status, setStatus] = useState<GameStatus>(initial?.status ?? 'backlog');
  const [playtime, setPlaytime] = useState(initial?.playtimeHours?.toString() ?? '');
  const [rating, setRating] = useState(initial?.rating?.toString() ?? '');
  const [completionDate, setCompletionDate] = useState(initial?.completionDate ?? '');
  const [difficulty, setDifficulty] = useState(initial?.difficulty ?? '');
  const [ngPlus, setNgPlus] = useState(initial?.ngPlusCount?.toString() ?? '0');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [favorite, setFavorite] = useState(initial?.favorite ?? false);

  const [developer, setDeveloper] = useState(initial?.developer ?? '');
  const [publisher, setPublisher] = useState(initial?.publisher ?? '');
  const [releaseDate, setReleaseDate] = useState(initial?.releaseDate ?? '');
  const [genres, setGenres] = useState(listToText(initial?.genres));
  const [platforms, setPlatforms] = useState(listToText(initial?.platforms));
  const [coverUrl, setCoverUrl] = useState(initial?.coverUrl ?? '');
  const [heroUrl, setHeroUrl] = useState(initial?.heroUrl ?? '');
  const [trailerUrl, setTrailerUrl] = useState(initial?.trailerUrl ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');

  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError('A title is required.');
      return;
    }
    setError(null);
    onSubmit({
      title: title.trim(),
      status,
      playtimeHours: playtime === '' ? null : Number(playtime),
      rating: rating === '' ? null : Number(rating),
      completionDate: completionDate || null,
      difficulty: difficulty.trim() || null,
      ngPlusCount: ngPlus === '' ? 0 : Number(ngPlus),
      notes: notes.trim() || null,
      favorite,
      developer: developer.trim() || null,
      publisher: publisher.trim() || null,
      releaseDate: releaseDate.trim() || null,
      genres: textToList(genres),
      platforms: textToList(platforms),
      coverUrl: coverUrl.trim() || null,
      heroUrl: heroUrl.trim() || null,
      trailerUrl: trailerUrl.trim() || null,
      description: description.trim() || null,
      steamAppId: initial?.steamAppId ?? null,
      source: initial?.source ?? 'manual',
      assetSource: initial?.assetSource ?? null,
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-gutter-lg">
      <section className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
        <h3 className="font-headline text-title-md text-vice-pink sm:col-span-2">Personal record</h3>

        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className={labelClass}>Title *</span>
          <TextInput required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Status</span>
          <Select value={status} onChange={(e) => setStatus(e.target.value as GameStatus)}>
            {GAME_STATUSES.map((value) => (
              <option key={value} value={value}>
                {GAME_STATUS_LABELS[value]}
              </option>
            ))}
          </Select>
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Playtime (hours)</span>
          <TextInput
            type="number"
            min={0}
            max={100000}
            step={0.5}
            value={playtime}
            onChange={(e) => setPlaytime(e.target.value)}
            placeholder="Not recorded"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Your rating (0–10)</span>
          <TextInput
            type="number"
            min={0}
            max={10}
            step={0.5}
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            placeholder="Not rated"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Completion date</span>
          <TextInput
            type="date"
            max={new Date().toISOString().slice(0, 10)}
            value={completionDate}
            onChange={(e) => setCompletionDate(e.target.value)}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Difficulty</span>
          <TextInput
            maxLength={60}
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            placeholder="e.g. Hard"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>NG+ count</span>
          <TextInput
            type="number"
            min={0}
            max={99}
            value={ngPlus}
            onChange={(e) => setNgPlus(e.target.value)}
          />
        </label>

        <label className="flex items-center gap-gutter-sm pt-5">
          <input
            type="checkbox"
            checked={favorite}
            onChange={(e) => setFavorite(e.target.checked)}
            className="h-4 w-4 rounded border-outline-variant bg-surface-container-low text-vice-pink focus:ring-vice-pink"
          />
          <span className="font-label text-label-md text-on-surface">Mark as favorite</span>
        </label>

        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className={labelClass}>Personal notes</span>
          <Textarea
            maxLength={20000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Bosses defeated, challenge runs, memories…"
          />
        </label>
      </section>

      <section className="grid grid-cols-1 gap-gutter-md border-t border-outline-variant pt-gutter-lg sm:grid-cols-2">
        <h3 className="font-headline text-title-md text-electric-cyan sm:col-span-2">Game metadata</h3>

        <label className="flex flex-col gap-1">
          <span className={labelClass}>Developer</span>
          <TextInput maxLength={200} value={developer} onChange={(e) => setDeveloper(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Publisher</span>
          <TextInput maxLength={200} value={publisher} onChange={(e) => setPublisher(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Release date</span>
          <TextInput maxLength={60} value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Genres (comma separated)</span>
          <TextInput value={genres} onChange={(e) => setGenres(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Platforms (comma separated)</span>
          <TextInput value={platforms} onChange={(e) => setPlatforms(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Cover image URL</span>
          <TextInput type="url" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Hero image URL</span>
          <TextInput type="url" value={heroUrl} onChange={(e) => setHeroUrl(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Trailer URL</span>
          <TextInput type="url" value={trailerUrl} onChange={(e) => setTrailerUrl(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className={labelClass}>Description</span>
          <Textarea maxLength={20000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
      </section>

      {error && (
        <p role="alert" className="font-body text-body-md text-error">
          {error}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-gutter-sm border-t border-outline-variant pt-gutter-md">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
