import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { PersonalGame } from '@playverse/shared';
import { ImageWithFallback } from './ImageWithFallback';
import { StatusBadge } from './StatusBadge';

function metaLine(game: PersonalGame): string {
  const parts: string[] = [];
  if (game.playtimeHours !== null) parts.push(`${game.playtimeHours} hrs`);
  if (game.rating !== null) parts.push(`${game.rating}/10`);
  if (parts.length === 0) parts.push(game.genres[0] ?? 'No personal log yet');
  return parts.join(' · ');
}

interface GameCardProps {
  game: PersonalGame;
  variant?: 'tall' | 'poster' | 'compact';
  action?: ReactNode;
  footer?: ReactNode;
}

/**
 * One card system for spotlight (tall), vault (poster) and list (compact)
 * layouts. The whole surface links to game details; actions live above the
 * link layer so they stay individually keyboard-accessible.
 */
export function GameCard({ game, variant = 'poster', action, footer }: GameCardProps) {
  if (variant === 'tall') {
    return (
      <article className="group relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-xl border border-outline-variant bg-surface-container p-gutter-lg transition-colors hover:border-vice-pink duration-state-change">
        <ImageWithFallback
          src={game.heroUrl ?? game.coverUrl}
          alt={game.title}
          className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-orbital-drift group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/70 to-surface/10" />
        <Link to={`/vault/${game.id}`} className="absolute inset-0 z-10" aria-label={`Open ${game.title}`} />

        <header className="pointer-events-none relative z-20 flex items-center justify-between gap-gutter-sm">
          <StatusBadge status={game.status} />
          {action && <div className="pointer-events-auto">{action}</div>}
        </header>

        <div className="pointer-events-none relative z-20 flex flex-col gap-gutter-xs pt-gutter-xl">
          <h3 className="font-display text-title-lg text-on-surface">{game.title}</h3>
          <p className="line-clamp-2 font-body text-body-md text-on-surface-variant">
            {game.notes ?? game.description ?? 'Awaiting your log entry.'}
          </p>
          <div className="flex flex-wrap items-center gap-gutter-xs pt-1 font-label text-label-sm text-on-surface-variant">
            {game.ngPlusCount > 0 && (
              <span className="rounded-full border border-violet/60 bg-surface/70 px-2 py-0.5">NG+{game.ngPlusCount}</span>
            )}
            {game.playtimeHours !== null && (
              <span className="rounded-full border border-outline-variant bg-surface/70 px-2 py-0.5">
                {game.playtimeHours} hrs
              </span>
            )}
            {game.rating !== null && (
              <span className="rounded-full border border-outline-variant bg-surface/70 px-2 py-0.5">
                ★ {game.rating}/10
              </span>
            )}
            {game.favorite && (
              <span className="rounded-full border border-vice-pink/60 bg-surface/70 px-2 py-0.5 text-vice-pink">
                Favorite
              </span>
            )}
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'compact') {
    return (
      <article className="flex items-center gap-gutter-sm rounded-lg border border-outline-variant bg-surface-container p-2 transition-colors hover:border-vice-pink duration-state-change">
        <Link to={`/vault/${game.id}`} className="flex min-w-0 flex-1 items-center gap-gutter-sm">
          <ImageWithFallback
            src={game.coverUrl ?? game.heroUrl}
            alt={game.title}
            className="h-14 w-12 shrink-0 rounded object-cover"
          />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate font-title text-title-md text-on-surface">{game.title}</span>
            <span className="truncate font-body text-label-sm text-on-surface-variant">
              {metaLine(game)}
            </span>
            <span className="font-label text-label-sm text-electric-cyan">
              {game.status === 'playing'
                ? 'Active orbit'
                : game.status === 'completed'
                  ? 'Confirmed completed'
                  : game.status === 'played_unconfirmed'
                    ? 'Needs confirmation'
                    : game.status === 'wishlist'
                      ? 'Wishlist'
                      : 'Backlog'}
            </span>
          </span>
        </Link>
        {action}
      </article>
    );
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container transition-colors hover:border-vice-pink duration-state-change">
      <Link to={`/vault/${game.id}`} className="relative block aspect-[2/3] overflow-hidden">
        <ImageWithFallback
          src={game.coverUrl ?? game.heroUrl}
          alt={game.title}
          className="h-full w-full object-cover transition-transform duration-orbital-drift group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-surface/95 to-transparent" />
        <div className="absolute left-2 top-2">
          <StatusBadge status={game.status} short />
        </div>
        {game.favorite && (
          <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border border-vice-pink/60 bg-surface/80 text-vice-pink backdrop-blur">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              star
            </span>
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-3">
          <h3 className="line-clamp-2 font-display text-title-md text-on-surface">{game.title}</h3>
          <p className="mt-0.5 truncate font-label text-label-sm text-on-surface-variant">{metaLine(game)}</p>
        </div>
      </Link>
      {footer && (
        <div className="flex items-center justify-between gap-2 border-t border-outline-variant px-2 py-1.5">{footer}</div>
      )}
    </article>
  );
}
