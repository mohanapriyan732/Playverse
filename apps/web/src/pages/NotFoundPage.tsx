import { Link } from 'react-router-dom';
import { EmptyState } from '../components/Feedback';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <EmptyState
        icon="rocket_launch"
        title="Lost in deep space"
        message="This sector does not exist in your universe. Head back to the command centre."
        action={
          <Link
            to="/"
            className="mt-gutter-sm inline-flex items-center gap-gutter-sm rounded-full bg-vice-pink px-gutter-lg py-gutter-sm font-label text-label-lg text-on-vice-pink hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              home
            </span>
            Return home
          </Link>
        }
      />
    </div>
  );
}
