import type { GameStatus } from '@playverse/shared';
import { GAME_STATUS_LABELS, GAME_STATUS_SHORT } from '@playverse/shared';

const styles: Record<GameStatus, string> = {
  playing: 'border-electric-cyan/70 bg-secondary-container/80 text-on-secondary-container',
  completed: 'border-vice-pink/70 bg-primary-container/80 text-on-primary-container',
  played_unconfirmed: 'border-sunset-coral/70 bg-surface-container-high/90 text-sunset-coral',
  backlog: 'border-outline-variant bg-surface-container-high/90 text-on-surface-variant',
  wishlist: 'border-violet/70 bg-tertiary-container/50 text-on-tertiary-container',
};

export function StatusBadge({ status, short = false }: { status: GameStatus; short?: boolean }) {
  return (
    <span
      title={GAME_STATUS_LABELS[status]}
      className={`inline-flex max-w-full items-center rounded-full border px-gutter-md py-gutter-xs font-label text-label-md ${styles[status]}`}
    >
      <span className="truncate">{short ? GAME_STATUS_SHORT[status] : GAME_STATUS_LABELS[status]}</span>
    </span>
  );
}
