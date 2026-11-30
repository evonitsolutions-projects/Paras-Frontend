import type { ReactNode } from 'react';
import './status-badge.css';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function StatusBadge({ variant = 'neutral', children }: { variant?: BadgeVariant; children: ReactNode }) {
  return <span className={`badge badge--${variant}`}>{children}</span>;
}
