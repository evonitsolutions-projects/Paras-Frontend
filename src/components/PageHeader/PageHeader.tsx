import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import './page-header.css';

export interface Crumb { label: string; to?: string }
interface Props { title: string; subtitle?: ReactNode; breadcrumb?: Crumb[]; actions?: ReactNode }

export function PageHeader({ title, subtitle, breadcrumb, actions }: Props) {
  return (
    <div className="page-header no-print">
      <div className="page-header__text">
        {breadcrumb && breadcrumb.length > 0 && (
          <nav aria-label="Breadcrumb" className="page-header__crumbs">
            <ol>
              {breadcrumb.map((c, i) => {
                const last = i === breadcrumb.length - 1;
                return (
                  <li key={`${c.label}-${i}`}>
                    {c.to && !last ? <Link to={c.to}>{c.label}</Link> : <span aria-current={last ? 'page' : undefined}>{c.label}</span>}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}
        <h1 className="page-header__title">{title}</h1>
        {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </div>
  );
}
