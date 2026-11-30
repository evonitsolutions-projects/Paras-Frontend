import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <section className="page-state">
      <div className="page-state__code" aria-hidden="true">404</div>
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist or has moved.</p>
      <Link to="/" className="btn btn--primary">
        <ArrowLeft size={16} aria-hidden="true" /> Back to dashboard
      </Link>
    </section>
  );
}
