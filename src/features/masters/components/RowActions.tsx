import { Link } from 'react-router-dom';

interface Props { label: string; editTo?: string; onDelete?: () => void; onEdit?: () => void }

/** The legacy "Edit" (blue) and "Delete" (red) row buttons. Edit is omitted for lists that have none. */
export function RowActions({ label, editTo, onDelete, onEdit }: Props) {
  return (
    <div className="master-actions">
      {editTo && <Link className="btn btn--sm btn--primary" to={editTo} aria-label={`Edit ${label}`}>Edit</Link>}
      {onEdit && <button type="button" className="btn btn--sm btn--primary" aria-label={`Edit ${label}`} onClick={onEdit}>Edit</button>}
      {onDelete && <button type="button" className="btn btn--sm btn--danger" aria-label={`Delete ${label}`} onClick={onDelete}>Delete</button>}
    </div>
  );
}
