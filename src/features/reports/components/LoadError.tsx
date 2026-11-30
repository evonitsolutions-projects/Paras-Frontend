import { EmptyState } from '../../../components/EmptyState';

interface Props {
  /** Backend message (ApiError.message). */
  message: string;
  title?: string;
  onRetry?: () => void;
}

/** Load failure block shared by the parcel, tripsheet and report pages: the backend message plus Retry. */
export function LoadError({ message, title = 'Could not load the data', onRetry }: Props) {
  return (
    <div role="alert" className="no-print">
      <EmptyState
        title={title}
        description={message}
        action={onRetry && <button type="button" className="btn btn--primary" onClick={onRetry}>Retry</button>}
      />
    </div>
  );
}
