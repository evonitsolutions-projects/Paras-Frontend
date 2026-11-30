import { Component, type ErrorInfo, type ReactNode } from 'react';
import './error-boundary.css';

interface Props {
  children: ReactNode;
  /** When this value changes the boundary clears its error (e.g. pass the pathname). */
  resetKey?: string;
  onReload?: () => void;
}
interface State { failed: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI error', error, info.componentStack);
  }

  componentDidUpdate(prev: Props): void {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  private reload = () => (this.props.onReload ?? (() => window.location.reload()))();

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="error-boundary card" role="alert">
        <div className="card__body">
          <h1 className="error-boundary__title">Something went wrong</h1>
          <p>An unexpected error occurred while showing this page. Reloading usually fixes it.</p>
          <button type="button" className="btn btn--primary" onClick={this.reload}>Reload page</button>
        </div>
      </div>
    );
  }
}
