import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { NewsArticle } from '@playverse/shared';
import { api } from '../api/client';
import { useToast } from './Toast';

export function BookmarkButton({ article }: { article: NewsArticle }) {
  const [bookmarked, setBookmarked] = useState(article.bookmarked);
  const queryClient = useQueryClient();
  const toast = useToast();

  useEffect(() => setBookmarked(article.bookmarked), [article.bookmarked, article.id]);

  const mutation = useMutation({
    mutationFn: () => api.post<{ bookmarked: boolean }>(`/news/${article.id}/bookmark`),
    onSuccess: (data) => {
      setBookmarked(data.bookmarked);
      toast(data.bookmarked ? 'Saved to your bookmarks.' : 'Removed from bookmarks.');
      void queryClient.invalidateQueries({ queryKey: ['news'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (error) =>
      toast(error instanceof Error ? error.message : 'Could not update bookmark.', 'error'),
  });

  return (
    <button
      type="button"
      aria-pressed={bookmarked}
      aria-label={bookmarked ? `Remove bookmark for ${article.title}` : `Bookmark ${article.title}`}
      disabled={mutation.isPending}
      onClick={() => mutation.mutate()}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors duration-state-change ${
        bookmarked
          ? 'border-vice-pink bg-primary-container text-on-primary-container'
          : 'border-outline-variant text-on-surface-variant hover:border-vice-pink hover:text-vice-pink'
      }`}
    >
      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
        {bookmarked ? 'bookmark' : 'bookmark_border'}
      </span>
    </button>
  );
}
