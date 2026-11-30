import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import './empty-state.css';

interface Props { title: string; description?: ReactNode; action?: ReactNode }

export function EmptyState({ title, description, action }: Props) {
  return (
    <div className="empty-state">
      <Inbox aria-hidden="true" size={36} className="empty-state__icon" />
      <p className="empty-state__title">{title}</p>
      {description && <p className="empty-state__desc">{description}</p>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  );
}
