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
      <main className="surface-grid flex min-h-[70vh] flex-col items-center justify-center bg-canvas px-6 py-20 text-center">
        <div className="card max-w-lg px-8 py-10">
          <span className="icon-tile mx-auto h-14 w-14 rounded-2xl" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
              <path d="M10.3 3.9 2.4 17.3A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.7L13.7 3.9a2 2 0 0 0-3.4 0Z" />
            </svg>
          </span>
          <p className="eyebrow mt-5 justify-center">CareOS</p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">Something went wrong</h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            This page hit an unexpected error. Reloading usually fixes it. If the problem
            continues, please let us know through the contact page.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
              Reload page
            </button>
            <a className="btn-secondary" href="/">
              Back to home
            </a>
          </div>
        </div>
      </main>
    );
  }
}

export default ErrorBoundary;
