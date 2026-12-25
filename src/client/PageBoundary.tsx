import { Component, type ReactNode } from 'react';
import { messageFor } from './auth/messages.ts';

type Props = { children: ReactNode };

/** For a page that cannot be loaded or shown, for example after the connection dropped. */
export class PageBoundary extends Component<Props, { isBroken: boolean }> {
  override state = { isBroken: false };

  static getDerivedStateFromError() {
    return { isBroken: true };
  }

  override render() {
    if (!this.state.isBroken) return this.props.children;
    return (
      <main className="box">
        <h1>Oops</h1>
        <p role="alert">{messageFor('server')}</p>
        <button type="button" className="main" onClick={() => window.location.reload()}>
          Try again
        </button>
      </main>
    );
  }
}
