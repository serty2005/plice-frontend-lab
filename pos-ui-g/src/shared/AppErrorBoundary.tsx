import React from 'react';
import { describeUnknown, frontendLogger, safeErrorStack } from './frontendLogger';

type AppErrorBoundaryProps = {
  children: React.ReactNode;
};

type AppErrorBoundaryState = {
  hasError: boolean;
};

/**
 * Application-level ErrorBoundary. Logs through the Host diagnostics bridge and
 * shows a controlled fallback without exposing raw stacks to the cashier.
 */
export class AppErrorBoundary extends React.Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    frontendLogger.error(
      'react.component_error',
      describeUnknown(error),
      'AppErrorBoundary',
      {
        errorStack: safeErrorStack(error),
        componentStack: info.componentStack
          ? info.componentStack.slice(0, 1024)
          : undefined,
      },
    );
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#101114',
            color: '#F5F1E8',
            fontFamily: 'system-ui, sans-serif',
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: 24, fontWeight: 600, marginBottom: 12 }}>Something went wrong</div>
            <div style={{ color: '#AAA69E', fontSize: 15 }}>
              The POS interface hit an unexpected error. Restart Plice or contact support.
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
