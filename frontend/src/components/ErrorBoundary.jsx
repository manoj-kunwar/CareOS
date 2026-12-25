import { Component } from "react";

/**
 * Catches render errors anywhere below it so a broken page shows a helpful
 * recovery screen instead of a blank white page.
 */
class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Keep a trail for debugging without crashing the app.
    if (import.meta.env.DEV) {
      console.error("Unhandled UI error", error, info);
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-6 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">CareOS</p>
        <h1 className="mt-3 text-2xl font-bold text-ink sm:text-3xl">Something went wrong</h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted">
          This page hit an unexpected error. Reloading usually fixes it. If the problem
          continues, please let us know through the contact page.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
            Reload page
          </button>
          <a className="btn-secondary" href="/">
            Back to home
          </a>
        </div>
      </main>
    );
  }
}

export default ErrorBoundary;
