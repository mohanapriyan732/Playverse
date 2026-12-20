import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { PersonalGame } from '@playverse/shared';
import { api } from '../api/client';
import { Modal } from './Modal';
import { Button, TextInput, labelClass } from './ui';
import { useToast } from './Toast';

/**
 * Completion is always user-confirmed. This dialog never infers completion
 * from playtime or ownership.
 */
export function ConfirmCompletionDialog({
  game,
  onClose,
}: {
  game: PersonalGame | null;
  onClose: () => void;
}) {
  const [completionDate, setCompletionDate] = useState('');
  const queryClient = useQueryClient();
  const toast = useToast();

  const mutation = useMutation({
    mutationFn: (status: 'completed' | 'played_unconfirmed') =>
      api.patch(`/games/${game!.id}`, {
        status,
        completionDate: status === 'completed' && completionDate ? completionDate : null,
      }),
    onSuccess: () => {
      toast(game ? `${game.title} marked as completed.` : 'Record updated.');
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['games'] });
      setCompletionDate('');
      onClose();
    },
    onError: (error) =>
      toast(error instanceof Error ? error.message : 'Could not update the record.', 'error'),
  });

  return (
    <Modal
      open={game !== null}
      onClose={onClose}
      title="Confirm completion"
      description={game ? `Is ${game.title} actually finished?` : undefined}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            variant="secondary"
            onClick={() => mutation.mutate('played_unconfirmed')}
            disabled={mutation.isPending}
          >
            Keep as played
          </Button>
          <Button onClick={() => mutation.mutate('completed')} disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving…' : 'Mark completed'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-gutter-md">
        <p className="font-body text-body-md text-on-surface-variant">
          Confirmed completions glow in your galaxy. Playtime and ownership never count as completion
          on their own.
        </p>
        <label className="flex flex-col gap-1">
          <span className={labelClass}>Completion date (optional)</span>
          <TextInput
            type="date"
            value={completionDate}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(event) => setCompletionDate(event.target.value)}
          />
        </label>
      </div>
    </Modal>
  );
}
