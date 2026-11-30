import { EmptyState } from '../../../components/EmptyState';
import { Spinner } from '../../../components/Spinner';

interface Props { state: 'loading' | 'ready' | 'missing' | 'error'; error: string | null; entity: string }

/** Loading / not found / load error for an update page; renders nothing once the record is ready. */
export function RecordState({ state, error, entity }: Props) {
  if (state === 'loading') return <Spinner label={`Loading ${entity.toLowerCase()}`} />;
  if (state === 'missing') return <EmptyState title={`${entity} not found`} description="It may have been deleted." />;
  if (state === 'error') return <div role="alert"><EmptyState title={`Could not load the ${entity.toLowerCase()}`} description={error} /></div>;
  return null;
}
