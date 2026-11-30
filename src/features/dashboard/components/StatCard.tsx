import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export type StatTone = 'accent' | 'info' | 'success' | 'warning' | 'danger';

interface Props { label: string; value?: ReactNode; to: string; icon: ReactNode; tone?: StatTone }

/** One legacy "small-box" tile: big number (optional), label, icon; the whole tile is the link. */
export function StatCard({ label, value, to, icon, tone = 'accent' }: Props) {
  const hasValue = value !== undefined;
  return (
    <Link to={to} className={`stat-card stat-card--${tone}${hasValue ? '' : ' stat-card--nav'}`}>
      <span className="stat-card__icon" aria-hidden="true">{icon}</span>
      <span className="stat-card__body">
        {hasValue && <span className="stat-card__value">{value}</span>}
        <span className="stat-card__label">{label}</span>
      </span>
      <ChevronRight className="stat-card__chev" size={18} aria-hidden="true" />
    </Link>
  );
}
