import type { ReactNode } from 'react';

interface CardProps {
  title?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

const isCaps = (t: ReactNode) => typeof t === 'string' && /[A-Z]{3}/.test(t) && t === t.toUpperCase();

export function Card({ title, actions, className = '', children }: CardProps) {
  return (
    <section className={`card ${className}`.trim()}>
      {(title || actions) && (
        <header className="card__header card__header--flex">
          <h2 className={`card__title${isCaps(title) ? ' card__title--caps' : ''}`}>{title}</h2>
          {actions && <div className="card__actions">{actions}</div>}
        </header>
      )}
      <div className="card__body">{children}</div>
    </section>
  );
}
