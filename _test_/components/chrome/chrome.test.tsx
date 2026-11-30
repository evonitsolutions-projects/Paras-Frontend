import { render, screen } from '@testing-library/react';
import { PageHeader } from '../../../src/components/PageHeader';
import { Card } from '../../../src/components/Card';
import { StatusBadge } from '../../../src/components/StatusBadge';
import { EmptyState } from '../../../src/components/EmptyState';
import { Spinner } from '../../../src/components/Spinner';
import { MemoryRouter } from 'react-router-dom';

describe('PageHeader', () => {
  it('renders title h1, subtitle, breadcrumb and actions', () => {
    render(
      <MemoryRouter>
        <PageHeader title="Parcels" subtitle="All parcels" breadcrumb={[{ label: 'Home', to: '/' }, { label: 'Parcels' }]} actions={<button>Add</button>} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Parcels' })).toBeInTheDocument();
    expect(screen.getByText('All parcels')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /breadcrumb/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    expect(screen.getByText('Parcels', { selector: '[aria-current="page"]' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });
});

describe('Card', () => {
  it('renders title and children', () => {
    render(<Card title="Summary" actions={<span>act</span>}>body</Card>);
    expect(screen.getByText('Summary')).toBeInTheDocument();
    expect(screen.getByText('body')).toBeInTheDocument();
    expect(screen.getByText('act')).toBeInTheDocument();
  });
});

describe('StatusBadge', () => {
  it.each(['success', 'warning', 'danger', 'info', 'neutral'] as const)('variant %s', (v) => {
    render(<StatusBadge variant={v}>Label</StatusBadge>);
    expect(screen.getByText('Label')).toHaveClass('badge', `badge--${v}`);
  });
  it('defaults to neutral', () => {
    render(<StatusBadge>x</StatusBadge>);
    expect(screen.getByText('x')).toHaveClass('badge--neutral');
  });
});

describe('EmptyState', () => {
  it('shows title, description, action', () => {
    render(<EmptyState title="Nothing" description="Add one" action={<button>New</button>} />);
    expect(screen.getByText('Nothing')).toBeInTheDocument();
    expect(screen.getByText('Add one')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New' })).toBeInTheDocument();
  });
});

describe('Spinner', () => {
  it('has status role and label', () => {
    render(<Spinner label="Fetching" />);
    expect(screen.getByRole('status', { name: 'Fetching' })).toBeInTheDocument();
  });
  it('defaults label to Loading', () => {
    render(<Spinner />);
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });
});
