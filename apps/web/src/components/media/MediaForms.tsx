import { useState, type FormEvent } from 'react';
import type { AnimeRecord, CreateAnimeInput, CreateMangaInput, MangaRecord } from '@playverse/shared';
import { ANIME_STATUSES, ANIME_STATUS_LABELS, MANGA_STATUSES, MANGA_STATUS_LABELS } from '@playverse/shared';
import { Button, Select, TextInput, Textarea, labelClass } from '../ui';

interface FormShellProps {
  submitLabel: string;
  pending?: boolean;
  onCancel: () => void;
}

export interface AnimeFormInitial extends Partial<AnimeRecord> {}

export function AnimeForm({
  initial,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: FormShellProps & {
  initial?: AnimeFormInitial | null;
  onSubmit: (values: CreateAnimeInput) => void;
}) {
  const [v, setV] = useState({
    title: initial?.title ?? '',
    status: initial?.status ?? ('plan' as const),
    episodesWatched: String(initial?.episodesWatched ?? 0),
    episodesTotal: initial?.episodesTotal?.toString() ?? '',
    seasons: String(initial?.seasons ?? 1),
    rating: initial?.rating?.toString() ?? '',
    startDate: initial?.startDate ?? '',
    completionDate: initial?.completionDate ?? '',
    rewatchCount: String(initial?.rewatchCount ?? 0),
    favorite: initial?.favorite ?? false,
    studio: initial?.studio ?? '',
    format: initial?.format ?? '',
    releaseYear: initial?.releaseYear?.toString() ?? '',
    coverUrl: initial?.coverUrl ?? '',
    bannerUrl: initial?.bannerUrl ?? '',
    trailerUrl: initial?.trailerUrl ?? '',
    notes: initial?.notes ?? '',
  });
  const set = <K extends keyof typeof v>(key: K, value: (typeof v)[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({
      title: v.title.trim(),
      status: v.status,
      episodesWatched: Number(v.episodesWatched) || 0,
      episodesTotal: v.episodesTotal === '' ? null : Number(v.episodesTotal),
      seasons: Number(v.seasons) || 1,
      rating: v.rating === '' ? null : Number(v.rating),
      startDate: v.startDate || null,
      completionDate: v.completionDate || null,
      rewatchCount: Number(v.rewatchCount) || 0,
      favorite: v.favorite,
      studio: v.studio.trim() || null,
      format: v.format.trim() || null,
      releaseYear: v.releaseYear === '' ? null : Number(v.releaseYear),
      coverUrl: v.coverUrl.trim() || null,
      bannerUrl: v.bannerUrl.trim() || null,
      trailerUrl: v.trailerUrl.trim() || null,
      notes: v.notes.trim() || null,
      provider: initial?.provider ?? null,
      providerId: initial?.providerId ?? null,
      description: initial?.description ?? null,
      genres: initial?.genres ?? [],
      needsReview: initial?.needsReview ?? false,
      assetSource: initial?.assetSource ?? null,
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-gutter-md">
      <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className={labelClass}>Title *</span>
          <TextInput required maxLength={300} value={v.title} onChange={(e) => set('title', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Status</span>
          <Select value={v.status} onChange={(e) => set('status', e.target.value as typeof v.status)}>
            {ANIME_STATUSES.map((s) => <option key={s} value={s}>{ANIME_STATUS_LABELS[s]}</option>)}
          </Select>
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Seasons</span>
          <TextInput type="number" min={1} max={100} value={v.seasons} onChange={(e) => set('seasons', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Episodes watched</span>
          <TextInput type="number" min={0} value={v.episodesWatched} onChange={(e) => set('episodesWatched', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Total episodes</span>
          <TextInput type="number" min={0} value={v.episodesTotal} onChange={(e) => set('episodesTotal', e.target.value)} placeholder="Unknown" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Rating (0–10)</span>
          <TextInput type="number" min={0} max={10} step={0.5} value={v.rating} onChange={(e) => set('rating', e.target.value)} placeholder="Not rated" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Rewatches</span>
          <TextInput type="number" min={0} max={999} value={v.rewatchCount} onChange={(e) => set('rewatchCount', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Start date</span>
          <TextInput type="date" value={v.startDate} onChange={(e) => set('startDate', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Completion date</span>
          <TextInput type="date" value={v.completionDate} onChange={(e) => set('completionDate', e.target.value)} />
        </label>
        <label className="flex items-center gap-gutter-sm pt-5">
          <input type="checkbox" checked={v.favorite} onChange={(e) => set('favorite', e.target.checked)} className="h-4 w-4 rounded border-outline-variant bg-surface-container-low text-vice-pink focus:ring-vice-pink" />
          <span className="font-label text-label-md text-on-surface">Favorite</span>
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Studio</span>
          <TextInput maxLength={200} value={v.studio} onChange={(e) => set('studio', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Format</span>
          <TextInput maxLength={40} value={v.format} onChange={(e) => set('format', e.target.value)} placeholder="TV, MOVIE, OVA…" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Release year</span>
          <TextInput type="number" min={1900} max={2100} value={v.releaseYear} onChange={(e) => set('releaseYear', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Cover URL</span>
          <TextInput type="url" value={v.coverUrl} onChange={(e) => set('coverUrl', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Banner URL</span>
          <TextInput type="url" value={v.bannerUrl} onChange={(e) => set('bannerUrl', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className={labelClass}>Trailer URL</span>
          <TextInput type="url" value={v.trailerUrl} onChange={(e) => set('trailerUrl', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className={labelClass}>Personal notes</span>
          <Textarea maxLength={20000} value={v.notes} onChange={(e) => set('notes', e.target.value)} />
        </label>
      </div>
      <div className="flex justify-end gap-gutter-sm border-t border-outline-variant pt-gutter-md">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>Cancel</Button>
        <Button type="submit" disabled={pending}>{pending ? 'Saving…' : submitLabel}</Button>
      </div>
    </form>
  );
}

export interface MangaFormInitial extends Partial<MangaRecord> {}

export function MangaForm({
  initial,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: FormShellProps & {
  initial?: MangaFormInitial | null;
  onSubmit: (values: CreateMangaInput) => void;
}) {
  const [v, setV] = useState({
    title: initial?.title ?? '',
    status: initial?.status ?? ('plan' as const),
    chaptersRead: String(initial?.chaptersRead ?? 0),
    chaptersTotal: initial?.chaptersTotal?.toString() ?? '',
    volumes: initial?.volumes?.toString() ?? '',
    rating: initial?.rating?.toString() ?? '',
    startDate: initial?.startDate ?? '',
    completionDate: initial?.completionDate ?? '',
    favorite: initial?.favorite ?? false,
    author: initial?.author ?? '',
    artist: initial?.artist ?? '',
    publicationStatus: initial?.publicationStatus ?? '',
    releaseYear: initial?.releaseYear?.toString() ?? '',
    coverUrl: initial?.coverUrl ?? '',
    bannerUrl: initial?.bannerUrl ?? '',
    notes: initial?.notes ?? '',
  });
  const set = <K extends keyof typeof v>(key: K, value: (typeof v)[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({
      title: v.title.trim(),
      status: v.status,
      chaptersRead: Number(v.chaptersRead) || 0,
      chaptersTotal: v.chaptersTotal === '' ? null : Number(v.chaptersTotal),
      volumes: v.volumes === '' ? null : Number(v.volumes),
      rating: v.rating === '' ? null : Number(v.rating),
      startDate: v.startDate || null,
      completionDate: v.completionDate || null,
      favorite: v.favorite,
      author: v.author.trim() || null,
      artist: v.artist.trim() || null,
      publicationStatus: v.publicationStatus.trim() || null,
      releaseYear: v.releaseYear === '' ? null : Number(v.releaseYear),
      coverUrl: v.coverUrl.trim() || null,
      bannerUrl: v.bannerUrl.trim() || null,
      notes: v.notes.trim() || null,
      provider: initial?.provider ?? null,
      providerId: initial?.providerId ?? null,
      description: initial?.description ?? null,
      genres: initial?.genres ?? [],
      needsReview: initial?.needsReview ?? false,
      assetSource: initial?.assetSource ?? null,
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-gutter-md">
      <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className={labelClass}>Title *</span>
          <TextInput required maxLength={300} value={v.title} onChange={(e) => set('title', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Status</span>
          <Select value={v.status} onChange={(e) => set('status', e.target.value as typeof v.status)}>
            {MANGA_STATUSES.map((s) => <option key={s} value={s}>{MANGA_STATUS_LABELS[s]}</option>)}
          </Select>
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Rating (0–10)</span>
          <TextInput type="number" min={0} max={10} step={0.5} value={v.rating} onChange={(e) => set('rating', e.target.value)} placeholder="Not rated" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Chapters read</span>
          <TextInput type="number" min={0} value={v.chaptersRead} onChange={(e) => set('chaptersRead', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Total chapters</span>
          <TextInput type="number" min={0} value={v.chaptersTotal} onChange={(e) => set('chaptersTotal', e.target.value)} placeholder="Unknown" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Volumes</span>
          <TextInput type="number" min={0} value={v.volumes} onChange={(e) => set('volumes', e.target.value)} placeholder="Unknown" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Start date</span>
          <TextInput type="date" value={v.startDate} onChange={(e) => set('startDate', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Completion date</span>
          <TextInput type="date" value={v.completionDate} onChange={(e) => set('completionDate', e.target.value)} />
        </label>
        <label className="flex items-center gap-gutter-sm pt-5">
          <input type="checkbox" checked={v.favorite} onChange={(e) => set('favorite', e.target.checked)} className="h-4 w-4 rounded border-outline-variant bg-surface-container-low text-vice-pink focus:ring-vice-pink" />
          <span className="font-label text-label-md text-on-surface">Favorite</span>
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Author</span>
          <TextInput maxLength={300} value={v.author} onChange={(e) => set('author', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Artist</span>
          <TextInput maxLength={300} value={v.artist} onChange={(e) => set('artist', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Publication status</span>
          <TextInput maxLength={80} value={v.publicationStatus} onChange={(e) => set('publicationStatus', e.target.value)} placeholder="RELEASING, FINISHED…" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Release year</span>
          <TextInput type="number" min={1900} max={2100} value={v.releaseYear} onChange={(e) => set('releaseYear', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Cover URL</span>
          <TextInput type="url" value={v.coverUrl} onChange={(e) => set('coverUrl', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Banner URL</span>
          <TextInput type="url" value={v.bannerUrl} onChange={(e) => set('bannerUrl', e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className={labelClass}>Personal notes</span>
          <Textarea maxLength={20000} value={v.notes} onChange={(e) => set('notes', e.target.value)} />
        </label>
      </div>
      <div className="flex justify-end gap-gutter-sm border-t border-outline-variant pt-gutter-md">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>Cancel</Button>
        <Button type="submit" disabled={pending}>{pending ? 'Saving…' : submitLabel}</Button>
      </div>
    </form>
  );
}
