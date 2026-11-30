import { EmptyState } from '../../../components/EmptyState';

/** A failed load: the backend message with a Retry button (shared by the vehicle, HR and SMS pages). */
export function LoadError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert">
      <EmptyState
        title={message}
        action={onRetry && <button type="button" className="btn btn--sm" onClick={onRetry}>Retry</button>}
      />
    </div>
  );
}
