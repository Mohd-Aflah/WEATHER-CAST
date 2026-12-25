import { Component, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface Props { children: ReactNode }
interface State { failed: boolean }

/** Shows a recoverable message instead of a blank screen if a page crashes or its code can't be loaded. */
export class PageErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="min-h-[70vh] flex flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-semibold">This page couldn't be shown</h1>
        <p className="text-sm text-muted-foreground max-w-sm">
          {navigator.onLine ? 'Something went wrong. Reloading usually fixes it.' : "You're offline and this page hasn't been saved yet."}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors"
        >
          <RefreshCw size={16} /> Reload
        </button>
      </div>
    );
  }
}
